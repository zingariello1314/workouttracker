/**
 * Test ciblé A — chat isolé (1 ACK) + Sport 5× baseline / 5× pendant génération courte.
 * Timeout global 240s. Réutilise services déjà up. Pas de campagne complète.
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import http from 'http';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'diagnostics/ma3-fig-residual-a/evidence');
const ISO_HOME = path.join(ROOT, 'diagnostics/ma3-fig-residual-a/assistant-home');
const BASE = process.env.MOMENTUM_URL || 'http://127.0.0.1:3001';
const API = process.env.MOMENTUM_API || 'http://127.0.0.1:8001';
const ASSISTANT = process.env.MOMENTUM_ASSISTANT_URL || 'http://127.0.0.1:8791';
const GLOBAL_MS = Number(process.env.FIG_RESIDUAL_TIMEOUT_MS || 240000);
const cred = JSON.parse(fs.readFileSync(path.join(OUT, 'SYNTH-CREDENTIALS.local.json'), 'utf8'));

const events = [];
const mark = (step, detail = {}) => {
  events.push({ t: new Date().toISOString(), step, ...detail });
  console.log(`[chat-sport] ${step}`, Object.keys(detail).length ? JSON.stringify(detail).slice(0, 220) : '');
};

function masterToken() {
  return fs.readFileSync(path.join(ISO_HOME, 'token'), 'utf8').trim();
}

function httpJson(method, url, { token, body } = {}) {
  const u = new URL(url);
  const payload = body != null ? JSON.stringify(body) : null;
  const headers = { Accept: 'application/json', Host: u.host };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (payload != null) {
    headers['Content-Type'] = 'application/json';
    headers['Content-Length'] = Buffer.byteLength(payload);
  }
  return new Promise((resolve) => {
    const req = http.request(
      { hostname: u.hostname, port: u.port, path: `${u.pathname}${u.search}`, method, headers },
      (res) => {
        let raw = '';
        res.on('data', (d) => (raw += d));
        res.on('end', () => {
          let json = {};
          try {
            json = raw ? JSON.parse(raw) : {};
          } catch {
            json = { raw: raw.slice(0, 200) };
          }
          resolve({ status: res.statusCode || 0, json });
        });
      },
    );
    req.setTimeout(10000, () => {
      req.destroy();
      resolve({ status: 0, json: { error: 'timeout' } });
    });
    req.on('error', (e) => resolve({ status: 0, json: { error: String(e.message || e) } }));
    if (payload != null) req.write(payload);
    req.end();
  });
}

function clearLock() {
  fs.writeFileSync(
    path.join(ISO_HOME, 'privacy_locks.json'),
    JSON.stringify({ lockedOwners: {}, lockEpoch: {}, updatedAt: Date.now() / 1000, contract: 'chat-sport-clear' }, null, 2) + '\n',
  );
}

async function login(page) {
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 20000 });
  for (let i = 0; i < 10; i++) {
    const unlock = page.getByRole('button', { name: /Unlock the app|Déverrouillez l'app/i });
    if (await unlock.isVisible().catch(() => false) && (await unlock.isEnabled().catch(() => false))) {
      await unlock.click({ timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(500);
      break;
    }
    if (await page.getByRole('button', { name: /Se connecter/i }).first().isVisible().catch(() => false)) break;
    await page.waitForTimeout(300);
  }
  await page.getByRole('button', { name: /Se connecter/i }).first().click({ force: true, timeout: 8000 });
  const user = page.locator('input[name="username"]').or(page.getByLabel(/Nom d['’]utilisateur/i));
  const pass = page.locator('input[name="password"]').or(page.getByLabel(/Mot de passe/i));
  await user.first().waitFor({ state: 'visible', timeout: 10000 });
  await user.first().fill(cred.username);
  await pass.first().fill(cred.password);
  await page.locator('form').getByRole('button', { name: /Se connecter/i }).click({ timeout: 5000 });
  await page.waitForFunction(() => Boolean(localStorage.getItem('momentum:serverAccessToken')), null, { timeout: 15000 });
}

async function pair(page) {
  await httpJson('POST', `${ASSISTANT}/v1/privacy/unlock`, {
    token: masterToken(),
    body: { durableOwnerId: cred.userId },
  });
  clearLock();
  const ch = await httpJson('POST', `${ASSISTANT}/v1/pair/challenge`, {
    token: masterToken(),
    body: { durableOwnerId: cred.userId },
  });
  const code = ch.json?.result?.code;
  if (!code) return { ok: false, challenge: ch };
  const red = await page.evaluate(async (c) => {
    const res = await fetch('http://127.0.0.1:8791/v1/pair/redeem', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: c }),
    });
    const json = await res.json().catch(() => ({}));
    if (json?.result?.sessionToken) {
      sessionStorage.setItem('mi.assistant.sessionToken', json.result.sessionToken);
    }
    return { status: res.status, hasToken: Boolean(json?.result?.sessionToken) };
  }, code);
  return { ok: red.hasToken, red, challengeStatus: ch.status };
}

async function openMi(page) {
  const tab = page
    .getByRole('tab', { name: /Momentum Intelligence/i })
    .or(page.getByRole('button', { name: /Momentum Intelligence/i }));
  await tab.first().click({ force: true }).catch(() => {});
  await page.waitForTimeout(800);
  const skip = page.getByRole('button', { name: /Passer l['’]introduction/i });
  if (await skip.isVisible().catch(() => false)) await skip.click({ force: true });
  const ws = page.getByRole('button', { name: /Espace de travail/i });
  if (await ws.isVisible().catch(() => false)) await ws.click({ force: true }).catch(() => {});
}

async function chatAck(page, marker) {
  await openMi(page);
  const needle = `ACK_${marker}`;
  // Voie A : UI Message si disponible
  const box = page.getByRole('textbox', { name: /Message/i });
  let via = 'ui';
  if (await box.isVisible().catch(() => false)) {
    await box.fill(`Réponds uniquement par le jeton exact ACK_${marker} sans autre texte.`);
    await page.getByRole('button', { name: /Envoyer/i }).click({ force: true });
  } else {
    via = 'api_sse';
  }
  // Voie B (toujours) : génération SSE authentifiée session — même endpoint produit.
  const api = await page.evaluate(async (n) => {
    const token = sessionStorage.getItem('mi.assistant.sessionToken');
    if (!token) return { ok: false, error: 'no_session' };
    const headers = {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
    let cid = sessionStorage.getItem('mi.assistant.conversationId');
    if (!cid) {
      const cRes = await fetch('http://127.0.0.1:8791/v1/conversations', { method: 'POST', headers, body: '{}' });
      const cJson = await cRes.json().catch(() => ({}));
      cid = cJson?.result?.id || cJson?.result?.conversationId;
      if (cid) sessionStorage.setItem('mi.assistant.conversationId', cid);
    }
    if (!cid) return { ok: false, error: 'no_conversation' };
    const res = await fetch(`http://127.0.0.1:8791/v1/conversations/${cid}/messages`, {
      method: 'POST',
      headers: { ...headers, Accept: 'text/event-stream' },
      body: JSON.stringify({ text: `Reply with only the token ${n} and nothing else.` }),
    });
    if (!res.ok || !res.body) return { ok: false, error: `http_${res.status}` };
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let assembled = '';
    let buf = '';
    const deadline = Date.now() + 90000;
    while (Date.now() < deadline) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const parts = buf.split('\n\n');
      buf = parts.pop() || '';
      for (const block of parts) {
        for (const line of block.split('\n')) {
          if (!line.startsWith('data:')) continue;
          try {
            const ev = JSON.parse(line.slice(5).trim());
            const piece = ev?.result?.text || '';
            if (piece) assembled += piece;
          } catch {
            /* ignore partial */
          }
        }
      }
      if (assembled.includes(n)) break;
    }
    try {
      reader.cancel();
    } catch {
      /* ignore */
    }
    const norm = (s) => String(s || '').replace(/\s+/g, '');
    return {
      ok: norm(assembled).includes(norm(n)),
      preview: assembled.slice(0, 200),
      via: 'api_sse',
      cid,
      needle: n,
    };
  }, needle);
  const preview = String(api?.preview || '');
  const ok = Boolean(api?.ok) || preview.includes(needle);
  return { ...api, ok, via: api?.via || via };
}

async function measureSport(page, label) {
  const t0 = Date.now();
  const sportTab = page.getByRole('tab', { name: /Sport/i }).or(page.getByRole('button', { name: /Sport/i }));
  await sportTab.first().click({ force: true }).catch(() => {});
  await page.waitForTimeout(500);
  const navMs = Date.now() - t0;
  const t1 = Date.now();
  const interacted = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) =>
      /exercice|séance|today|aujourd/i.test((b.textContent || '') + (b.getAttribute('aria-label') || '')),
    );
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  });
  await page.waitForTimeout(300);
  const hasExercises = await page.evaluate(() => /exercice|série|reps|kg/i.test(document.body.innerText || ''));
  return { label, navMs, interactMs: Date.now() - t1, interacted, hasExercises };
}

async function main() {
  const t0 = Date.now();
  const hardStop = setTimeout(() => {
    mark('GLOBAL_TIMEOUT', { ms: GLOBAL_MS });
    fs.writeFileSync(
      path.join(OUT, 'CHAT-SPORT.json'),
      JSON.stringify({ ok: false, reason: 'global_timeout', events, ms: Date.now() - t0 }, null, 2),
    );
    process.exit(124);
  }, GLOBAL_MS);

  try {
    clearLock();
    await httpJson('POST', `${ASSISTANT}/v1/privacy/unlock`, {
      token: masterToken(),
      body: { durableOwnerId: cred.userId },
    });

    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'fr-FR' });
    const apiPort = String(new URL(API).port || '8001');
    await context.route(/https?:\/\/(127\.0\.0\.1|localhost):8000\//, async (route) => {
      const req = route.request();
      const url = req.url().replace(/:8000(\/|$)/, `:${apiPort}$1`);
      try {
        const res = await route.fetch({ url });
        await route.fulfill({ response: res });
      } catch {
        await route.abort();
      }
    });
    const page = await context.newPage();
    await page.addInitScript((apiBase) => {
      window.__MOMENTUM_API = apiBase;
    }, API);

    await login(page);
    mark('login_ok');
    // Si Unlock home a verrouillé le host (produit), lever avant pair.
    await httpJson('POST', `${ASSISTANT}/v1/privacy/unlock`, {
      token: masterToken(),
      body: { durableOwnerId: cred.userId },
    });
    clearLock();

    const paired = await pair(page);
    mark('pair', paired);
    if (!paired.ok) throw new Error('pair_failed');

    const marker = `R${Date.now().toString(36).slice(-6)}`;
    const chat = await chatAck(page, marker);
    mark('chat_ack', chat);

    const baseline = [];
    for (let i = 0; i < 5; i++) {
      await openMi(page);
      baseline.push(await measureSport(page, `baseline_${i}`));
    }
    mark('sport_baseline', { n: baseline.length, avgNav: baseline.reduce((s, r) => s + r.navMs, 0) / baseline.length });

    // Génération courte en parallèle d'une mesure Sport (1 onglet MI + spam sport)
    await openMi(page);
    const box = page.getByRole('textbox', { name: /Message/i });
    if (await box.isVisible().catch(() => false)) {
      await box.fill('Liste exactement 8 phrases courtes sur la marche lente.');
      await page.getByRole('button', { name: /Envoyer/i }).click({ force: true });
      mark('gen_started');
    }
    const during = [];
    for (let i = 0; i < 5; i++) {
      during.push(await measureSport(page, `during_${i}`));
    }
    mark('sport_during', { n: during.length, avgNav: during.reduce((s, r) => s + r.navMs, 0) / during.length });

    await browser.close();
    const verdict = {
      ok: chat.ok === true && baseline.length === 5 && during.length === 5,
      chat,
      sport: { baseline, during },
      ms: Date.now() - t0,
      events,
    };
    fs.writeFileSync(path.join(OUT, 'CHAT-SPORT.json'), JSON.stringify(verdict, null, 2));
    mark('done', { ok: verdict.ok, ms: verdict.ms });
    clearTimeout(hardStop);
    process.exit(verdict.ok ? 0 : 1);
  } catch (e) {
    clearTimeout(hardStop);
    mark('FATAL', { error: String(e?.stack || e) });
    fs.writeFileSync(
      path.join(OUT, 'CHAT-SPORT.json'),
      JSON.stringify({ ok: false, error: String(e?.stack || e), events, ms: Date.now() - t0 }, null, 2),
    );
    process.exit(2);
  }
}

main();
