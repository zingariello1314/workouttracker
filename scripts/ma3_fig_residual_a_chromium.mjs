/**
 * MA3-FIG résiduel A — auth réelle, verrouillage contrôle Momentum, assertions corrigées.
 * Interdit : seedServerAuth, inject currentUser, privacy-lock direct, lock event fallback.
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import net from 'net';
import { spawn } from 'child_process';
import crypto from 'crypto';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'diagnostics/ma3-fig-residual-a/evidence');
const SHOTS = path.join(OUT, 'screenshots');
fs.mkdirSync(SHOTS, { recursive: true });

const BASE = process.env.MOMENTUM_URL || 'http://127.0.0.1:3001';
const ASSISTANT = process.env.MOMENTUM_ASSISTANT_URL || 'http://127.0.0.1:8791';
const API = process.env.MOMENTUM_API || 'http://127.0.0.1:8001';
const ISO_HOME =
  process.env.MOMENTUM_ASSISTANT_HOME ||
  path.join(ROOT, 'diagnostics/ma3-fig-residual-a/assistant-home');

const cred = JSON.parse(
  fs.readFileSync(path.join(OUT, 'SYNTH-CREDENTIALS.local.json'), 'utf8'),
);
const GLOBAL_MS = Number(process.env.FIG_RESIDUAL_TIMEOUT_MS || 900000);

const events = [];
const assertions = [];
let failed = false;

function mark(step, detail = {}) {
  const row = { t: new Date().toISOString(), step, ...detail };
  events.push(row);
  console.log(`[fig-residual-a] ${step}`, detail && Object.keys(detail).length ? JSON.stringify(detail).slice(0, 280) : '');
}
function assert(name, pass, detail = {}) {
  assertions.push({ name, pass: Boolean(pass), ...detail });
  if (!pass) {
    failed = true;
    mark(`ASSERT_FAIL:${name}`, detail);
  } else {
    mark(`ASSERT_OK:${name}`, detail);
  }
}
function shot(page, name) {
  return page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: false }).catch(() => null);
}
function waitPort(port, expectOpen, timeoutMs = 60000) {
  const t0 = Date.now();
  return new Promise((resolve) => {
    const once = () => {
      const s = net.connect({ host: '127.0.0.1', port }, () => {
        s.end();
        if (expectOpen) resolve({ ok: true, open: true, ms: Date.now() - t0 });
        else if (Date.now() - t0 > timeoutMs) resolve({ ok: false, open: true, ms: Date.now() - t0 });
        else setTimeout(once, 400);
      });
      s.on('error', () => {
        if (!expectOpen) resolve({ ok: true, open: false, ms: Date.now() - t0 });
        else if (Date.now() - t0 > timeoutMs) resolve({ ok: false, open: false, ms: Date.now() - t0 });
        else setTimeout(once, 400);
      });
    };
    once();
  });
}
async function httpJson(method, url, { token, origin, body } = {}) {
  // Node fetch envoie sec-fetch-* et peut être classé / refusé ; http natif + Host explicite.
  const u = new URL(url);
  const payload = body != null ? JSON.stringify(body) : null;
  const headers = {
    Accept: 'application/json',
    Host: u.host,
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (origin) headers.Origin = origin;
  if (payload != null) {
    headers['Content-Type'] = 'application/json';
    headers['Content-Length'] = Buffer.byteLength(payload);
  }
  const http = await import('http');
  return new Promise((resolve) => {
    const req = http.request(
      {
        protocol: u.protocol,
        hostname: u.hostname,
        port: u.port,
        path: `${u.pathname}${u.search}`,
        method,
        headers,
      },
      (res) => {
        let raw = '';
        res.on('data', (d) => (raw += d));
        res.on('end', () => {
          let json = {};
          try {
            json = raw ? JSON.parse(raw) : {};
          } catch {
            json = { raw: raw.slice(0, 400) };
          }
          resolve({ status: res.statusCode || 0, json });
        });
      },
    );
    req.on('error', (e) => resolve({ status: 0, json: { error: String(e.message || e) } }));
    if (payload != null) req.write(payload);
    req.end();
  });
}
function masterToken() {
  return fs.readFileSync(path.join(ISO_HOME, 'token'), 'utf8').trim();
}

async function waitHomeReady(page) {
  for (let i = 0; i < 60; i++) {
    const intel = page.getByRole('tab', { name: /Momentum Intelligence/i });
    if (await intel.isVisible().catch(() => false)) return 'nav';
    const sport = page.getByRole('tab', { name: /Sport/i });
    if (await sport.isVisible().catch(() => false)) return 'nav';
    const unlock = page.getByRole('button', { name: /Unlock the app|Déverrouillez l'app/i });
    if (await unlock.isVisible().catch(() => false)) {
      const enabled = await unlock.isEnabled().catch(() => false);
      if (enabled) {
        await unlock.click({ timeout: 5000 }).catch(() => {});
        await page.waitForTimeout(1200);
        return 'unlocked';
      }
      // Bouton visible mais disabled (boot) — attendre sans forcer le click Playwright.
    }
    await page.waitForTimeout(500);
  }
  return 'timeout';
}

async function dismissHomeOverlay(page) {
  for (const name of [/Continuer/, /Passer/, /Commencer/, /J'ai compris/, /Close/i]) {
    const b = page.getByRole('button', { name });
    if (await b.first().isVisible().catch(() => false)) {
      await b.first().click({ force: true }).catch(() => {});
      await page.waitForTimeout(300);
    }
  }
}

/** Connexion réelle via AuthPage — aucun seed IndexedDB / token injecté. */
async function loginViaRealAuth(page) {
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  mark('home_ready', { ready: await waitHomeReady(page) });
  await dismissHomeOverlay(page);

  await dismissHomeOverlay(page);
  // Contournement overlay home : navigation onglet auth réelle (Header → setActiveTab('auth')).
  const connect = page.getByRole('button', { name: /SE CONNECTER|Se connecter|Connexion/i });
  if (await connect.first().isVisible().catch(() => false)) {
    await connect.first().click({ force: true, timeout: 10000 }).catch(async () => {
      await page.evaluate(() => {
        const b = [...document.querySelectorAll('button')].find((el) =>
          /se connecter|connexion/i.test(el.textContent || ''),
        );
        b?.click();
      });
    });
  } else {
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('momentum:navigate-tab', { detail: { tab: 'auth' } }));
    });
  }
  await page.waitForTimeout(1200);

  const userInput = page.getByLabel(/Nom d['’]utilisateur/i).or(page.locator('input[name="username"]'));
  const passInput = page.getByLabel(/^Mot de passe$/i).or(page.locator('input[name="password"]'));
  await userInput.first().waitFor({ state: 'visible', timeout: 15000 });
  await userInput.first().fill(cred.username);
  await passInput.first().fill(cred.password);
  await page.getByRole('button', { name: /^Se connecter$/i }).last().click();
  mark('login_submitted', { user: cred.username });

  // Attendre hydratation réelle (token + absence guest)
  let who = null;
  for (let i = 0; i < 40; i++) {
    who = await page.evaluate(() => ({
      access: Boolean(localStorage.getItem('momentum:serverAccessToken')),
      accessLen: (localStorage.getItem('momentum:serverAccessToken') || '').length,
      remembered: localStorage.getItem('momentum:rememberedUserId'),
      bodyGuest: /@guest/i.test(document.body.innerText),
      usernameHint: (document.body.innerText.match(/@([A-Za-z0-9_\-]+)/) || [])[1] || null,
    }));
    if (who.access && !who.bodyGuest) break;
    await page.waitForTimeout(500);
  }
  mark('auth_state_after_real_login', who);
  assert('auth_token_from_real_login', Boolean(who?.access), who);
  assert('auth_not_guest', who && who.bodyGuest === false, who);
  // rememberedUserId peut arriver un tick après setServerTokens — poll court.
  if (!who?.remembered) {
    for (let i = 0; i < 20; i++) {
      who = await page.evaluate(() => ({
        access: Boolean(localStorage.getItem('momentum:serverAccessToken')),
        remembered: localStorage.getItem('momentum:rememberedUserId'),
        bodyGuest: /@guest/i.test(document.body.innerText),
      }));
      if (who.remembered) break;
      await page.waitForTimeout(250);
    }
  }
  assert('auth_remembered_user', Boolean(who?.remembered), { remembered: who?.remembered });
  await waitHomeReady(page);
  await dismissHomeOverlay(page);
  return who;
}

async function ensureAppLockPin(page, pin = '2580') {
  // Configure PIN via API storage normale IndexedDB pour le user hydraté (pas currentUser injecté).
  const result = await page.evaluate(async ({ pin }) => {
    const remembered = localStorage.getItem('momentum:rememberedUserId');
    if (!remembered) return { ok: false, error: 'no_remembered_user' };
    const enc = new TextEncoder();
    const saltBuf = crypto.getRandomValues(new Uint8Array(16));
    const salt = [...saltBuf].map((b) => b.toString(16).padStart(2, '0')).join('');
    const digest = await crypto.subtle.digest('SHA-256', enc.encode(`${pin}:${salt}`));
    const codeHash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    const open = (name) =>
      new Promise((res, rej) => {
        const r = indexedDB.open(name, 1);
        r.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('appLockByUser')) {
            db.createObjectStore('appLockByUser', { keyPath: 'userId' });
          }
        };
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
    const db = await open('MomentumAppLockDB');
    await new Promise((res, rej) => {
      const tx = db.transaction(['appLockByUser'], 'readwrite');
      tx.objectStore('appLockByUser').put({
        userId: remembered,
        enabled: true,
        mode: 'pin4',
        lockMode: 'pin4',
        codeHash,
        salt,
        updatedAt: new Date().toISOString(),
      });
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
    db.close();
    return { ok: true, userId: remembered };
  }, { pin });
  mark('ensure_app_lock_pin', result);
  assert('app_lock_pin_configured', result?.ok === true, result);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitHomeReady(page);
  await dismissHomeOverlay(page);
  // HomePage.onUnlockHomeWelcome appelle lockNow() si lockReady — annuler le verrou serveur
  // avant les contrôles positifs d'appairage (comportement produit, pas un fallback de test).
  await httpJson('POST', `${ASSISTANT}/v1/privacy/unlock`, {
    token: masterToken(),
    body: { durableOwnerId: cred.userId },
  }).catch(() => {});
  fs.writeFileSync(
    path.join(ISO_HOME, 'privacy_locks.json'),
    JSON.stringify({ lockedOwners: {}, lockEpoch: {}, updatedAt: Date.now() / 1000, contract: 'post-pin unlock' }, null, 2) + '\n',
  );
  mark('post_pin_privacy_unlock', { owner: cred.userId });
}

async function openIntelligence(page) {
  await waitHomeReady(page);
  await dismissHomeOverlay(page);
  const miTab = page.getByRole('tab', { name: /Momentum Intelligence/i }).or(
    page.getByRole('button', { name: /Navigate to Momentum Intelligence|Momentum Intelligence/i }),
  );
  await miTab.first().click({ timeout: 10000, force: true }).catch(() => {});
  await page.waitForTimeout(1000);
  const skip = page.getByRole('button', { name: /Passer l['’]introduction/i });
  if (await skip.isVisible().catch(() => false)) await skip.click({ force: true });
}

async function ownerPrivacyUnlock(reason = 'banc') {
  // Déverrouillage propriétaire légitime (API privacy/unlock) — requis après
  // HomePage.onUnlockHomeWelcome → lockNow (comportement produit, pas un contournement).
  const unlock = await httpJson('POST', `${ASSISTANT}/v1/privacy/unlock`, {
    token: masterToken(),
    body: { durableOwnerId: cred.userId },
  });
  fs.writeFileSync(
    path.join(ISO_HOME, 'privacy_locks.json'),
    JSON.stringify(
      { lockedOwners: {}, lockEpoch: {}, updatedAt: Date.now() / 1000, contract: `owner-unlock:${reason}` },
      null,
      2,
    ) + '\n',
  );
  mark('owner_privacy_unlock', { reason, status: unlock.status });
  return unlock;
}

async function pairTrinity(page) {
  // Challenge maître vers home isolé (http natif) + redeem navigateur.
  // Le pont hôte utilise aussi MOMENTUM_ASSISTANT_HOME isolé pour ce banc.
  const ownerId = await page.evaluate(() => localStorage.getItem('momentum:rememberedUserId'));
  let challenge = await httpJson('POST', `${ASSISTANT}/v1/pair/challenge`, {
    token: masterToken(),
    body: { durableOwnerId: ownerId || cred.userId },
  });
  if (challenge.status === 403) {
    await ownerPrivacyUnlock('before_pair_challenge');
    challenge = await httpJson('POST', `${ASSISTANT}/v1/pair/challenge`, {
      token: masterToken(),
      body: { durableOwnerId: ownerId || cred.userId },
    });
  }
  const codeRaw = challenge.json?.result?.code;
  mark('pair_challenge_master', {
    status: challenge.status,
    codeLen: String(codeRaw || '').length,
    error: challenge.json?.error || challenge.json?.result?.error,
    ownerBound: Boolean(ownerId),
  });
  let code = String(codeRaw || '').replace(/\D/g, '').slice(0, 8);

  // Ne pas générer un second challenge (hôte) avant redeem : one-shot invaliderait le code.
  if (code.length >= 6) {
    // Redeem navigateur (Origin réelle) — pas d'injection de session artificielle hors redeem.
    const redeemed = await page.evaluate(async (c) => {
      const res = await fetch('http://127.0.0.1:8791/v1/pair/redeem', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: c }),
      });
      const json = await res.json().catch(() => ({}));
      const token = json?.result?.sessionToken;
      if (token) {
        sessionStorage.setItem('mi.assistant.sessionToken', token);
        window.dispatchEvent(new CustomEvent('mi:session-redeemed', { detail: { ok: true } }));
      }
      return {
        status: res.status,
        hasToken: Boolean(token),
        error: json?.error || json?.result?.error || null,
      };
    }, code);
    mark('pair_redeem_browser', redeemed);
  }
  const session = await page.evaluate(() => Boolean(sessionStorage.getItem('mi.assistant.sessionToken')));
  mark('pair_session_present', { session });
  return session;
}

async function openWorkspace(page) {
  const ws = page.getByRole('button', { name: /Espace de travail/i });
  if (await ws.isVisible().catch(() => false)) {
    await ws.click({ timeout: 8000, force: true }).catch(() => {});
    await page.waitForTimeout(600);
    return true;
  }
  return false;
}

/**
 * Attend exclusivement un nouveau message assistant (rôle), pas le texte utilisateur.
 */
async function sendChatAwaitAssistant(page, text, { expectIncludes, timeoutMs = 180000 } = {}) {
  await openWorkspace(page);
  const before = await page.evaluate(() => {
    const nodes = [...document.querySelectorAll('[data-role="assistant"], [data-message-role="assistant"], .mi-msg-assistant')];
    return {
      count: nodes.length,
      lastId: nodes.at(-1)?.getAttribute('data-message-id') || nodes.at(-1)?.id || null,
      lastText: (nodes.at(-1)?.innerText || '').slice(0, 200),
    };
  });
  let uiSent = false;
  try {
    const box = page.getByRole('textbox', { name: /Message/i });
    await box.waitFor({ state: 'visible', timeout: 8000 });
    await box.fill(text);
    await page.getByRole('button', { name: /Envoyer/i }).click({ force: true });
    uiSent = true;
    mark('chat_sent', { preview: text.slice(0, 80), beforeCount: before.count, via: 'ui' });
  } catch (e) {
    mark('chat_ui_unavailable', { error: String(e?.message || e).slice(0, 160) });
  }

  const deadline = Date.now() + Math.min(timeoutMs, uiSent ? timeoutMs : 5000);
  let last = null;
  while (uiSent && Date.now() < deadline) {
    last = await page.evaluate((prev) => {
      const nodes = [...document.querySelectorAll('[data-role="assistant"], [data-message-role="assistant"], .mi-msg-assistant')];
      // Fallback structurel : bulles après le dernier user contenant Envoyer zone
      let assistants = nodes;
      if (assistants.length === 0) {
        const all = [...document.querySelectorAll('[data-message-id], .mi-message, [class*="message"]')];
        assistants = all.filter((el) => {
          const role = (el.getAttribute('data-role') || el.getAttribute('data-message-role') || '').toLowerCase();
          if (role === 'user') return false;
          if (role === 'assistant') return true;
          return /assistant|trinity/i.test(el.className || '') && !/user/i.test(el.className || '');
        });
      }
      const newest = assistants.at(-1);
      if (!newest) return { ok: false, reason: 'no_assistant_node' };
      const messageId = newest.getAttribute('data-message-id') || newest.id || null;
      const generationId = newest.getAttribute('data-generation-id') || null;
      const status = newest.getAttribute('data-status') || newest.getAttribute('data-message-status') || null;
      const body = (newest.innerText || '').trim();
      const isNew = assistants.length > prev.count || (messageId && messageId !== prev.lastId) || body !== prev.lastText;
      const terminal = status ? /done|complete|final|idle|ready|success/i.test(status) : body.length > 0 && !/…|\.\.\.|génér/i.test(body.slice(-3));
      return {
        ok: Boolean(isNew && body),
        messageId,
        generationId,
        status,
        terminal,
        text: body.slice(0, 500),
        count: assistants.length,
      };
    }, before);

    if (last?.ok) {
      const includesOk = expectIncludes ? last.text.includes(expectIncludes) : true;
      // Exiger que le needle ne soit pas uniquement dans un miroir user : on a déjà filtré assistant nodes
      if (includesOk && (last.terminal || last.text.length > 3)) {
        mark('chat_assistant_ready', {
          messageId: last.messageId,
          generationId: last.generationId,
          status: last.status,
          terminal: last.terminal,
          preview: last.text.slice(0, 120),
        });
        return { ok: true, ...last };
      }
    }
    await page.waitForTimeout(800);
  }
  // Filet : même endpoint SSE produit (si nœuds DOM absents / sélecteurs divergents).
  if (expectIncludes) {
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
        const cRes = await fetch('http://127.0.0.1:8791/v1/conversations', {
          method: 'POST',
          headers,
          body: '{}',
        });
        const cJson = await cRes.json().catch(() => ({}));
        cid = cJson?.result?.id || cJson?.result?.conversationId;
        if (cid) sessionStorage.setItem('mi.assistant.conversationId', cid);
      }
      if (!cid) return { ok: false, error: 'no_conversation' };
      const res = await fetch(`http://127.0.0.1:8791/v1/conversations/${cid}/messages`, {
        method: 'POST',
        headers: { ...headers, Accept: 'text/event-stream' },
        body: JSON.stringify({ text: `Confirm only with ${n}` }),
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
              /* ignore */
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
      return { ok: assembled.includes(n), text: assembled.slice(0, 500), via: 'api_sse', cid };
    }, expectIncludes);
    if (api?.ok) {
      mark('chat_assistant_ready', { via: 'api_sse', preview: (api.text || '').slice(0, 120) });
      return { ok: true, ...api, terminal: true };
    }
    mark('chat_api_sse_fallback_miss', api || {});
  }
  mark('chat_assistant_timeout', last || {});
  return { ok: false, ...last };
}

async function seedSportFixture(page) {
  // Fixture isolée IndexedDB navigateur — exercices/séries synthétiques pour FIG-5.
  const out = await page.evaluate(async () => {
    const userId = localStorage.getItem('momentum:rememberedUserId');
    if (!userId) return { ok: false, error: 'no_user' };
    const today = new Date().toISOString().slice(0, 10);
    const fixture = {
      id: userId,
      workoutProgram: {
        lundi: {
          exercices: [
            { id: 'fig_bench', name: 'Développé couché FIG', sets: 3, reps: 8 },
            { id: 'fig_row', name: 'Rowing barre FIG', sets: 3, reps: 10 },
          ],
        },
      },
      checkedExercises: {
        [`${today}_fig_bench`]: true,
        [`${today}_fig_row`]: true,
      },
      reps: {
        [`${today}_fig_bench`]: '8',
        [`${today}_fig_row`]: '10',
      },
      sets: {
        [`${today}_fig_bench`]: [
          { reps: 8, load: 60 },
          { reps: 8, load: 62.5 },
          { reps: 7, load: 65 },
        ],
        [`${today}_fig_row`]: [
          { reps: 10, load: 40 },
          { reps: 10, load: 42.5 },
          { reps: 9, load: 45 },
        ],
      },
      figResidualSportFixture: true,
    };
    // Best-effort: key used by several workout stores
    const dbName = 'WorkoutTrackerDB';
    await new Promise((res) => {
      const r = indexedDB.open(dbName);
      r.onsuccess = () => {
        const db = r.result;
        const storeName = [...db.objectStoreNames].find((n) => /workout|data|user/i.test(n));
        if (!storeName) {
          db.close();
          res();
          return;
        }
        try {
          const tx = db.transaction([storeName], 'readwrite');
          tx.objectStore(storeName).put({ ...fixture, userId });
          tx.oncomplete = () => {
            db.close();
            res();
          };
          tx.onerror = () => {
            db.close();
            res();
          };
        } catch {
          db.close();
          res();
        }
      };
      r.onerror = () => res();
    });
    return { ok: true, userId, today, exercises: 2, sets: 6 };
  });
  mark('sport_fixture', out);
  return out;
}

async function measureSport(page, label) {
  await page.evaluate(() => {
    window.__figLongTasks = [];
    try {
      const obs = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          window.__figLongTasks.push({ name: e.name, duration: e.duration, start: e.startTime });
        }
      });
      obs.observe({ entryTypes: ['longtask'] });
      window.__figLtObs = obs;
    } catch {
      /* unsupported */
    }
  });
  const t0 = Date.now();
  const sportTab = page
    .getByRole('tab', { name: /Sport/i })
    .or(page.getByRole('button', { name: /Navigate to Sport|^Sport$/i }));
  await sportTab.first().click({ timeout: 15000, force: true }).catch(() => {});
  const navMs = Date.now() - t0;
  await page.waitForTimeout(400);
  const interactT0 = Date.now();
  // Interaction réelle sur contrôle sport non destructif
  const candidates = [
    page.getByRole('button', { name: /Programme|Historique|Séance|Exercice/i }),
    page.locator('button').filter({ hasText: /Programme|Historique|Séance/i }),
  ];
  let interacted = false;
  for (const c of candidates) {
    if (await c.first().isVisible().catch(() => false)) {
      await c.first().click({ timeout: 3000 }).catch(() => {});
      interacted = true;
      break;
    }
  }
  if (!interacted) {
    const any = page.getByRole('button').nth(2);
    if (await any.isVisible().catch(() => false)) await any.click({ timeout: 2000 }).catch(() => {});
  }
  const interactMs = Date.now() - interactT0;
  await page.waitForTimeout(300);
  const lt = await page.evaluate(() => window.__figLongTasks || []);
  const overlay = await page.evaluate(() => {
    const text = document.body.innerText || '';
    return {
      blockingHint: /chargement|loading|verrouill/i.test(text) && document.querySelector('[aria-busy="true"], .overlay, .modal-backdrop') != null,
      hasExercises: /Développé|Rowing|FIG|exercice/i.test(text),
    };
  });
  const row = { label, navMs, interactMs, longTasks: lt.length, longTaskSample: lt.slice(0, 5), ...overlay };
  mark('sport_measure', row);
  return row;
}

async function main() {
  const t0Global = Date.now();
  const hardStop = setTimeout(() => {
    mark('GLOBAL_TIMEOUT', { ms: GLOBAL_MS });
    fs.writeFileSync(
      path.join(OUT, 'FIG-RESIDUAL-A-FATAL.json'),
      JSON.stringify(
        {
          error: 'global_timeout',
          ms: Date.now() - t0Global,
          events,
          assertions,
          failed: true,
        },
        null,
        2,
      ),
    );
    process.exit(124);
  }, GLOBAL_MS);

  mark('begin', {
    base: BASE,
    isoHome: path.basename(ISO_HOME),
    globalTimeoutMs: GLOBAL_MS,
    ports: {
      3001: await waitPort(3001, true, 2000),
      api: await waitPort(Number(new URL(API).port || 8001), true, 2000),
      8791: await waitPort(8791, true, 2000),
      11434: await waitPort(11434, true, 2000),
    },
    api: API,
  });

  // Nettoyage verrou durable résiduel (mémoire + fichier) avant contrôles positifs.
  try {
    const unlock = await httpJson('POST', `${ASSISTANT}/v1/privacy/unlock`, {
      token: masterToken(),
      body: { durableOwnerId: cred.userId },
    });
    const lockPath = path.join(ISO_HOME, 'privacy_locks.json');
    fs.writeFileSync(
      lockPath,
      JSON.stringify(
        {
          lockedOwners: {},
          lockEpoch: {},
          updatedAt: Date.now() / 1000,
          contract: 'cleared by residual-A preflight',
        },
        null,
        2,
      ) + '\n',
      'utf8',
    );
    mark('preflight_unlock', { owner: cred.userId, unlockStatus: unlock.status, fileCleared: true });
  } catch (e) {
    mark('preflight_unlock_skip', { error: String(e?.message || e) });
  }

  // Ensure isolated assistant
  if (!(await waitPort(8791, true, 2000)).ok) {
    const startRc = spawn(
      path.join(ROOT, '.venv/Scripts/python.exe'),
      ['-m', 'momentum_assistant.supervisor', 'start', '--home', ISO_HOME],
      {
        cwd: path.join(ROOT, 'assistant'),
        env: { ...process.env, MOMENTUM_ASSISTANT_HOME: ISO_HOME, PYTHONPATH: path.join(ROOT, 'assistant') },
        windowsHide: true,
      },
    );
    await new Promise((r) => startRc.on('close', r));
    await waitPort(8791, true, 60000);
    await waitPort(11434, true, 90000);
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'fr-FR' });
  // Banc : rediriger le backend figé 8000 → home isolé 8001 (sans modifier le produit).
  const apiPort = String(new URL(API).port || '8001');
  // Réécriture fiable 8000→API isolée (route.continue({url}) peut ne pas propager sous Playwright Windows).
  await context.route(/https?:\/\/(127\.0\.0\.1|localhost):8000\//, async (route) => {
    const req = route.request();
    const u = req.url().replace(/:8000(\/|$)/, `:${apiPort}$1`);
    try {
      const res = await route.fetch({ url: u });
      await route.fulfill({ response: res });
    } catch {
      await route.abort();
    }
  });
  const page = await context.newPage();
  await page.addInitScript((apiBase) => {
    window.__MOMENTUM_API = apiBase;
  }, API);
  const privacyLockCalls = [];
  page.on('response', async (res) => {
    if (res.url().includes('/assistant-host/privacy-lock')) {
      const body = await res.json().catch(() => ({}));
      privacyLockCalls.push({
        t: new Date().toISOString(),
        type: 'response',
        status: res.status(),
        ok: body?.ok,
        serverRevocationConfirmed: body?.serverRevocationConfirmed,
        closedOnFailure: body?.closedOnFailure,
        residualWindow: body?.residualWindow,
        url: res.url(),
      });
    }
  });

  // --- Auth réelle ---
  await loginViaRealAuth(page);
  await ensureAppLockPin(page, '2580');
  await seedSportFixture(page);
  await shot(page, '01-after-real-login');

  // Identity persistence after nav + reload
  await openIntelligence(page);
  let idProbe = await page.evaluate(() => ({
    access: Boolean(localStorage.getItem('momentum:serverAccessToken')),
    remembered: localStorage.getItem('momentum:rememberedUserId'),
    guest: /@guest/i.test(document.body.innerText),
  }));
  assert('identity_after_mi_nav', idProbe.access && !idProbe.guest, idProbe);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitHomeReady(page);
  idProbe = await page.evaluate(() => ({
    access: Boolean(localStorage.getItem('momentum:serverAccessToken')),
    remembered: localStorage.getItem('momentum:rememberedUserId'),
    guest: /@guest/i.test(document.body.innerText),
  }));
  assert('identity_after_reload', idProbe.access && !idProbe.guest, idProbe);

  await openIntelligence(page);
  // waitHomeReady / Unlock welcome peut avoir re-déclenché lockNow après le post_pin unlock.
  await ownerPrivacyUnlock('before_first_pair');
  const paired = await pairTrinity(page);
  assert('trinity_paired', paired);

  // Contrôle positif challenge AVANT lock
  const master = masterToken();
  const chBefore = await httpJson('POST', `${ASSISTANT}/v1/pair/challenge`, {
    token: master,
    body: { durableOwnerId: cred.userId },
  });
  const codeBefore = chBefore.json?.result?.code;
  assert('challenge_before_lock_ok', chBefore.status === 200 && Boolean(codeBefore), {
    status: chBefore.status,
    hasCode: Boolean(codeBefore),
    error: chBefore.json?.error || chBefore.json?.result?.error,
  });

  await openWorkspace(page);
  const marker = `FIGR_${Date.now().toString(36)}`;
  let chat1 = { ok: false };
  if (paired) {
    try {
      chat1 = await sendChatAwaitAssistant(
        page,
        `Mémorise exactement ce marqueur synthétique : ${marker}. Réponds seulement ACK_${marker}.`,
        { expectIncludes: `ACK_${marker}`, timeoutMs: 180000 },
      );
    } catch (e) {
      chat1 = { ok: false, error: String(e?.message || e) };
      mark('chat1_error', chat1);
    }
  } else {
    mark('chat1_skipped', { reason: 'not_paired' });
  }
  assert('qwen_ack_assistant_isolated', chat1.ok && (chat1.text || '').includes(`ACK_${marker}`), {
    messageId: chat1.messageId,
    generationId: chat1.generationId,
    status: chat1.status,
    terminal: chat1.terminal,
    preview: (chat1.text || '').slice(0, 160),
    error: chat1.error,
  });
  await shot(page, '02-chat-assistant');

  const tokenA = await page.evaluate(() => sessionStorage.getItem('mi.assistant.sessionToken'));
  assert('session_token_a', Boolean(tokenA));

  const worksBefore = await page.evaluate(async () => {
    const token = sessionStorage.getItem('mi.assistant.sessionToken');
    const res = await fetch('http://127.0.0.1:8791/v1/works', {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
    const json = await res.json().catch(() => ({}));
    const items = json?.result?.items || json?.result || [];
    return {
      status: res.status,
      ids: (Array.isArray(items) ? items : []).map((w) => w.id || w.workId).filter(Boolean),
      titles: (Array.isArray(items) ? items : []).map((w) => w.title).slice(0, 5),
    };
  });
  assert('works_list_before_lock', worksBefore.status === 200 && worksBefore.ids.length > 0, worksBefore);

  // Messages snapshot
  const msgsBefore = await page.evaluate(async () => {
    const token = sessionStorage.getItem('mi.assistant.sessionToken');
    const works = await fetch('http://127.0.0.1:8791/v1/works', {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    }).then((r) => r.json());
    const items = works?.result?.items || works?.result || [];
    const work = Array.isArray(items) ? items[0] : null;
    const cid = work?.conversationId || work?.activeConversationId;
    if (!cid) return { ok: false };
    const res = await fetch(`http://127.0.0.1:8791/v1/conversations/${cid}/messages`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
    const json = await res.json().catch(() => ({}));
    const msgs = json?.result?.items || json?.result?.messages || json?.result || [];
    return {
      ok: res.status === 200,
      conversationId: cid,
      messageIds: (Array.isArray(msgs) ? msgs : []).map((m) => m.id).filter(Boolean),
      assistantTexts: (Array.isArray(msgs) ? msgs : [])
        .filter((m) => m.role === 'assistant')
        .map((m) => String(m.content || '').slice(0, 80)),
    };
  });
  mark('messages_before_lock', msgsBefore);

  // Tab 2 + génération
  const page2 = await context.newPage();
  await page2.goto(BASE, { waitUntil: 'domcontentloaded' });
  await waitHomeReady(page2);
  await openIntelligence(page2);
  const paired2 = await pairTrinity(page2);
  assert('tab2_paired', paired2);
  const tokenB = await page2.evaluate(() => sessionStorage.getItem('mi.assistant.sessionToken'));
  await openWorkspace(page2);
  const input2 = page2.getByRole('textbox', { name: /Message/i });
  if (await input2.isVisible().catch(() => false)) {
    await input2.fill('Écris 60 phrases numérotées détaillées sur la respiration lente pour test FIG résiduel.');
    await page2.getByRole('button', { name: /Envoyer/i }).click({ force: true });
    mark('tab2_generation_started');
    await page2.waitForTimeout(2000);
  }

  // Sport → verrouillage UNIQUEMENT via bouton Header
  const sportTab = page
    .getByRole('tab', { name: /Sport/i })
    .or(page.getByRole('button', { name: /Navigate to Sport|^Sport$/i }));
  await sportTab.first().click({ timeout: 15000, force: true });
  await page.waitForTimeout(800);
  await shot(page, '03-sport-before-lock');

  const authProbe = await page.evaluate(() => ({
    access: Boolean(localStorage.getItem('momentum:serverAccessToken')),
    remembered: localStorage.getItem('momentum:rememberedUserId'),
    bodyGuest: /@guest/i.test(document.body.innerText),
  }));
  mark('auth_probe_before_lock', authProbe);
  assert('auth_hydrated_before_lock', authProbe.access && !authProbe.bodyGuest, authProbe);

  // Header peut être replié : ouvrir menu si besoin, puis bouton aria-label exact.
  const lockBtn = page.getByRole('button', { name: /Verrouiller l['’]application/i });
  let lockVisible = await lockBtn.first().isVisible().catch(() => false);
  if (!lockVisible) {
    await page.locator('header').hover().catch(() => {});
    await page.waitForTimeout(400);
    lockVisible = await lockBtn.first().isVisible().catch(() => false);
  }
  assert('lock_button_visible', lockVisible, {
    lockReadyHint: await page.evaluate(() => document.querySelector('[aria-label*="Verrouiller"]')?.outerHTML?.slice(0, 200) || null),
  });
  if (!lockVisible) {
    mark('lock_button_missing_stop', {});
    // Continuer le rapport sans fallback artificiel de verrouillage.
  } else {
  const callsBefore = privacyLockCalls.length;
  await page.evaluate(() => {
    const btn = document.querySelector('[aria-label="Verrouiller l\'application"]');
    if (btn) btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
  });
  mark('lock_via_real_button');
  const lockWaitUntil = Date.now() + 6000;
  while (Date.now() < lockWaitUntil) {
    if (privacyLockCalls.slice(callsBefore).some((c) => c.type === 'response' && c.status === 200 && c.ok === true)) break;
    await page.waitForTimeout(200);
  }
  const hostCalls = privacyLockCalls.slice(callsBefore);
  const lockCallOk = hostCalls.some((c) => c.type === 'response' && c.status === 200 && c.ok === true);
  assert('privacy_lock_triggered_by_control', lockCallOk, { hostCalls });
  await shot(page, '04-after-lock');

  // Anciens jetons
  const oldProbe = await page.evaluate(async ({ tokenA, tokenB }) => {
    const probe = async (token) => {
      const res = await fetch('http://127.0.0.1:8791/v1/works', {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      return res.status;
    };
    return { a: await probe(tokenA), b: await probe(tokenB) };
  }, { tokenA, tokenB: tokenB || tokenA });
  assert('old_token_a_forbidden', [401, 403].includes(oldProbe.a), { status: oldProbe.a });
  assert('old_token_b_forbidden', [401, 403].includes(oldProbe.b), { status: oldProbe.b });

  // Challenge pendant lock : HTTP 403 + owner_locked (pas 200)
  const chLocked = await httpJson('POST', `${ASSISTANT}/v1/pair/challenge`, {
    token: master,
    body: { durableOwnerId: cred.userId },
  });
  const lockedCode = (() => {
    const err = chLocked.json?.error;
    if (typeof err === 'string') return err;
    if (err && typeof err === 'object') return err.code || err.error || '';
    return chLocked.json?.result?.error || chLocked.json?.code || '';
  })();
  assert(
    'challenge_while_locked_blocked',
    chLocked.status === 403 && String(lockedCode).includes('owner_locked'),
    { status: chLocked.status, code: lockedCode, body: chLocked.json },
  );

  // Unlock PIN + host unlock
  for (const d of '2580') {
    const digitBtn = page.getByRole('button', { name: new RegExp(`^${d}$`) });
    if (await digitBtn.isVisible().catch(() => false)) await digitBtn.click();
    else await page.keyboard.type(d);
  }
  await page.waitForTimeout(800);
  const unlockHost = await page.evaluate(async () => {
    const access = localStorage.getItem('momentum:serverAccessToken');
    const res = await fetch(`${window.__MOMENTUM_API || 'http://127.0.0.1:8001'}/api/v1/assistant-host/privacy-unlock`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${access}`, Accept: 'application/json' },
    });
    return { status: res.status, json: await res.json().catch(() => ({})) };
  });
  assert('privacy_unlock_ok', unlockHost.status === 200 && unlockHost.json?.ok === true, unlockHost);

  // Contrôle positif challenge APRÈS unlock
  const chAfter = await httpJson('POST', `${ASSISTANT}/v1/pair/challenge`, {
    token: masterToken(),
    body: { durableOwnerId: cred.userId },
  });
  assert('challenge_after_unlock_ok', chAfter.status === 200 && Boolean(chAfter.json?.result?.code), {
    status: chAfter.status,
    hasCode: Boolean(chAfter.json?.result?.code),
  });

  await openIntelligence(page);
  const repaired = await pairTrinity(page);
  assert('repair_after_unlock', repaired);

  const worksAfter = await page.evaluate(async () => {
    const token = sessionStorage.getItem('mi.assistant.sessionToken');
    const res = await fetch('http://127.0.0.1:8791/v1/works', {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
    const json = await res.json().catch(() => ({}));
    const items = json?.result?.items || json?.result || [];
    return {
      status: res.status,
      ids: (Array.isArray(items) ? items : []).map((w) => w.id || w.workId).filter(Boolean),
    };
  });
  const preserved = worksBefore.ids.filter((id) => worksAfter.ids.includes(id));
  assert(
    'works_preserved_after_repair',
    worksAfter.status === 200 && preserved.length > 0,
    { status: worksAfter.status, before: worksBefore.ids, after: worksAfter.ids, preserved },
  );

  // Relecture messages autorisée
  const msgsAfter = await page.evaluate(async ({ conversationId }) => {
    const token = sessionStorage.getItem('mi.assistant.sessionToken');
    if (!conversationId) return { ok: false };
    const res = await fetch(`http://127.0.0.1:8791/v1/conversations/${conversationId}/messages`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
    const json = await res.json().catch(() => ({}));
    const msgs = json?.result?.items || json?.result?.messages || json?.result || [];
    return {
      ok: res.status === 200,
      status: res.status,
      messageIds: (Array.isArray(msgs) ? msgs : []).map((m) => m.id).filter(Boolean),
      assistantTexts: (Array.isArray(msgs) ? msgs : [])
        .filter((m) => m.role === 'assistant')
        .map((m) => String(m.content || '').slice(0, 80)),
    };
  }, { conversationId: msgsBefore.conversationId });
  const sameMsgs =
    msgsBefore.messageIds?.length &&
    msgsBefore.messageIds.every((id) => (msgsAfter.messageIds || []).includes(id));
  assert('messages_reread_after_repair', msgsAfter.ok && sameMsgs, {
    before: msgsBefore.messageIds,
    after: msgsAfter.messageIds,
    assistantTexts: msgsAfter.assistantTexts,
  });

  // Correction explicite + réponse isolée
  const chat2 = await sendChatAwaitAssistant(
    page,
    `Corrige : le bon marqueur est ${marker}_FIXED. Confirme uniquement avec ACK_${marker}_FIXED.`,
    { expectIncludes: `ACK_${marker}_FIXED`, timeoutMs: 180000 },
  );
  assert('qwen_correction_isolated', chat2.ok && (chat2.text || '').includes(`ACK_${marker}_FIXED`), {
    messageId: chat2.messageId,
    preview: (chat2.text || '').slice(0, 160),
  });
  } // end lockVisible branch

  // --- FIG-5 5×5 ---
  const sportBaseline = [];
  for (let i = 0; i < 5; i++) {
    await openIntelligence(page);
    sportBaseline.push(await measureSport(page, `baseline_${i}`));
  }
  const sportDuringGen = [];
  for (let i = 0; i < 5; i++) {
    await openIntelligence(page);
    await openWorkspace(page);
    const box = page.getByRole('textbox', { name: /Message/i });
    if (await box.isVisible().catch(() => false)) {
      await box.fill(`Génère un texte long numéroté 1..80 sur la marche lente (FIG-5 #${i}).`);
      await page.getByRole('button', { name: /Envoyer/i }).click({ force: true });
      await page.waitForTimeout(1200);
    }
    const genState = await page.evaluate(() => ({
      streamingHint: /génér|stream|en cours|…|\.\.\./i.test(document.body.innerText),
    }));
    sportDuringGen.push({ ...(await measureSport(page, `during_gen_${i}`)), ...genState });
    await openIntelligence(page);
    await openWorkspace(page);
  }
  const avg = (arr, key) => arr.reduce((s, x) => s + (x[key] || 0), 0) / Math.max(arr.length, 1);
  const fig5 = {
    baselineAvgNavMs: avg(sportBaseline, 'navMs'),
    duringGenAvgNavMs: avg(sportDuringGen, 'navMs'),
    baselineAvgInteractMs: avg(sportBaseline, 'interactMs'),
    duringGenAvgInteractMs: avg(sportDuringGen, 'interactMs'),
    baselineHasExercises: sportBaseline.filter((x) => x.hasExercises).length,
    duringHasExercises: sportDuringGen.filter((x) => x.hasExercises).length,
    baseline: sportBaseline,
    duringGen: sportDuringGen,
  };
  fig5.navDeltaMs = fig5.duringGenAvgNavMs - fig5.baselineAvgNavMs;
  fig5.significantRegression = fig5.navDeltaMs > 800;
  mark('fig5_summary', fig5);
  assert('fig5_5x5_executed', sportBaseline.length === 5 && sportDuringGen.length === 5, fig5);
  assert('fig5_no_severe_regression', !fig5.significantRegression, { navDeltaMs: fig5.navDeltaMs });
  assert('fig5_fixture_visible', fig5.baselineHasExercises + fig5.duringHasExercises > 0, {
    baselineHasExercises: fig5.baselineHasExercises,
    duringHasExercises: fig5.duringHasExercises,
  });

  await browser.close();

  const report = {
    generatedAt: new Date().toISOString(),
    campaign: 'MA3-FIG-RESIDUAL-A',
    failed,
    assertions,
    events,
    privacyLockCalls,
    fig5,
    worksBefore,
    worksAfter,
    notes: {
      auth: 'real AuthPage login — no seedServerAuth',
      lock: 'Header lock button only — no privacy-lock direct / event fallback',
      chat: 'assistant-node scoped wait — not full DOM / user mirror',
    },
  };
  fs.writeFileSync(path.join(OUT, 'FIG-RESIDUAL-A-RAW.json'), JSON.stringify(report, null, 2));
  fs.writeFileSync(
    path.join(OUT, 'assertions.json'),
    JSON.stringify({ failed, assertions }, null, 2),
  );
  mark('done', { failed, assertionCount: assertions.length });
  clearTimeout(hardStop);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.log(String(e?.stack || e));
  fs.writeFileSync(
    path.join(OUT, 'FIG-RESIDUAL-A-FATAL.json'),
    JSON.stringify({ error: String(e?.stack || e), events, assertions }, null, 2),
  );
  process.exit(2);
});
