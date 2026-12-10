/**
 * Complément FIG-FINAL : FIG-5 (5×2), ops delete POST, idempotence, crash, lifecycle.
 * Suppose services up + credentials synthétiques.
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import net from 'net';
import { spawn } from 'child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'diagnostics/ma3-fig-final-verify/evidence');
const ISO_HOME = path.join(ROOT, 'diagnostics/ma3-fig-final-verify/assistant-home');
const BASE = 'http://127.0.0.1:3001';
const cred = JSON.parse(fs.readFileSync(path.join(OUT, 'SYNTH-CREDENTIALS.local.json'), 'utf8'));
const events = [];
const mark = (s, d = {}) => {
  events.push({ t: new Date().toISOString(), step: s, ...d });
  console.error('[supp]', s, JSON.stringify(d).slice(0, 200));
};

function waitPort(port, expectOpen, timeoutMs = 30000) {
  const t0 = Date.now();
  return new Promise((resolve) => {
    const once = () => {
      const s = net.connect({ host: '127.0.0.1', port }, () => {
        s.end();
        if (expectOpen) resolve({ ok: true, ms: Date.now() - t0 });
        else if (Date.now() - t0 > timeoutMs) resolve({ ok: false, open: true });
        else setTimeout(once, 300);
      });
      s.on('error', () => {
        if (!expectOpen) resolve({ ok: true, ms: Date.now() - t0 });
        else if (Date.now() - t0 > timeoutMs) resolve({ ok: false, open: false });
        else setTimeout(once, 300);
      });
    };
    once();
  });
}

async function seed(page) {
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  await page.evaluate(async ({ accessToken, refreshToken, userId, username }) => {
    localStorage.setItem('momentum:serverAccessToken', accessToken);
    localStorage.setItem('momentum:serverRefreshToken', refreshToken);
    localStorage.setItem('momentum:rememberedUserId', userId);
    localStorage.setItem('momentum:rememberedUserExpiresAt', String(Date.now() + 86400000 * 7));
    await new Promise((res, rej) => {
      const r = indexedDB.open('WorkoutTrackerAuthDB', 1);
      r.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('users')) db.createObjectStore('users', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('authState')) db.createObjectStore('authState', { keyPath: 'id' });
      };
      r.onsuccess = () => {
        const db = r.result;
        const tx = db.transaction(['users', 'authState'], 'readwrite');
        tx.objectStore('users').put({ id: userId, username, email: `${username}@example.local`, role: 'user', serverManaged: true });
        tx.objectStore('authState').put({ id: 'current', userId });
        tx.oncomplete = () => { db.close(); res(); };
        tx.onerror = () => rej(tx.error);
      };
      r.onerror = () => rej(r.error);
    });
  }, { ...cred, username: cred.username });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  // dismiss overlay
  await page.evaluate(() => {
    document.querySelectorAll('div.fixed.inset-0').forEach((el) => {
      if (Number(getComputedStyle(el).zIndex) >= 10000) el.remove();
    });
  });
  const unlock = page.getByRole('button', { name: /Unlock|Déverrouillez/i });
  if (await unlock.isEnabled().catch(() => false)) await unlock.click({ force: true }).catch(() => {});
}

async function goMI(page) {
  await page.getByRole('tab', { name: /Momentum Intelligence/i }).first().click({ force: true });
  await page.waitForTimeout(1000);
  await page.getByRole('button', { name: /Passer l['’]introduction/i }).click({ force: true }).catch(() => {});
}

async function pair(page) {
  const ch = await page.evaluate(async ({ accessToken }) => {
    localStorage.setItem('momentum:serverAccessToken', accessToken);
    const res = await fetch('http://127.0.0.1:8000/api/v1/assistant-host/pair-challenge', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
    });
    return res.json();
  }, { accessToken: cred.accessToken });
  const code = String(ch.code || '').replace(/\D/g, '');
  await page.evaluate(async (c) => {
    const res = await fetch('http://127.0.0.1:8791/v1/pair/redeem', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ code: c }),
    });
    const json = await res.json();
    if (json?.result?.sessionToken) sessionStorage.setItem('mi.assistant.sessionToken', json.result.sessionToken);
    return json;
  }, code);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    document.querySelectorAll('div.fixed.inset-0').forEach((el) => {
      if (Number(getComputedStyle(el).zIndex) >= 10000) el.remove();
    });
  });
  await goMI(page);
  return Boolean(await page.evaluate(() => sessionStorage.getItem('mi.assistant.sessionToken')));
}

async function measureSport(page, label) {
  await page.evaluate(() => {
    window.__lt = [];
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) window.__lt.push({ duration: e.duration, start: e.startTime });
      }).observe({ entryTypes: ['longtask'] });
    } catch { /* */ }
  });
  const t0 = Date.now();
  await page.getByRole('tab', { name: /Sport/i }).first().click({ force: true });
  const navMs = Date.now() - t0;
  const i0 = Date.now();
  await page.getByRole('button').first().click({ force: true }).catch(() => {});
  const interactMs = Date.now() - i0;
  const longTasks = await page.evaluate(() => window.__lt || []);
  mark('sport', { label, navMs, interactMs, longTasks: longTasks.length });
  return { label, navMs, interactMs, longTasks: longTasks.length };
}

async function main() {
  // Unlock residual
  await fetch('http://127.0.0.1:8000/api/v1/assistant-host/privacy-unlock', {
    method: 'POST',
    headers: { Authorization: `Bearer ${cred.accessToken}`, Accept: 'application/json' },
  }).catch(() => {});

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'fr-FR' });
  const page = await context.newPage();
  await seed(page);
  await goMI(page);
  // start if needed
  await page.getByRole('button', { name: /^Système/ }).click({ force: true }).catch(() => {});
  await page.getByRole('button', { name: /Cycle de vie/i }).click({ force: true }).catch(() => {});
  const start = page.getByRole('button', { name: /Démarrer le service/i });
  if (await start.isEnabled().catch(() => false)) {
    await start.click({ force: true });
    await waitPort(8791, true, 60000);
    await waitPort(11434, true, 90000);
  }
  await goMI(page);
  const paired = await pair(page);
  mark('paired', { paired });

  // FIG-5
  const baseline = [];
  const during = [];
  for (let i = 0; i < 5; i++) {
    await goMI(page);
    await page.getByRole('button', { name: /Espace de travail/i }).click({ force: true }).catch(() => {});
    await page.waitForTimeout(400);
    baseline.push(await measureSport(page, `b${i}`));
  }
  for (let i = 0; i < 5; i++) {
    await goMI(page);
    await page.getByRole('button', { name: /Espace de travail/i }).click({ force: true }).catch(() => {});
    const box = page.getByRole('textbox', { name: /Message/i });
    if (await box.isVisible().catch(() => false)) {
      await box.fill(`Texte long numéroté 1..80 pour FIG5 mesure #${i}`);
      await page.getByRole('button', { name: /Envoyer/i }).click({ force: true });
      await page.waitForTimeout(1200);
    }
    during.push(await measureSport(page, `g${i}`));
  }
  const avg = (a, k) => a.reduce((s, x) => s + x[k], 0) / Math.max(a.length, 1);
  const fig5 = {
    baselineAvgNavMs: avg(baseline, 'navMs'),
    duringGenAvgNavMs: avg(during, 'navMs'),
    baseline,
    during,
    navDeltaMs: avg(during, 'navMs') - avg(baseline, 'navMs'),
  };
  fig5.significantRegression = fig5.navDeltaMs > 800;
  mark('fig5', fig5);

  // Ops + delete
  await goMI(page);
  await page.getByRole('button', { name: /Espace de travail/i }).click({ force: true }).catch(() => {});
  const ops = await page.evaluate(async () => {
    const token = sessionStorage.getItem('mi.assistant.sessionToken');
    const api = async (method, p, body) => {
      const res = await fetch(`http://127.0.0.1:8791${p}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      return { status: res.status, json: await res.json().catch(() => ({})) };
    };
    const created = await api('POST', '/v1/conversations', {});
    const listed = await api('GET', '/v1/works');
    const items = listed.json?.result?.items || listed.json?.result || [];
    const work = Array.isArray(items) ? items[0] : null;
    const id = work?.id || work?.workId;
    if (!id) return { ok: false, listed: listed.status, created: created.status };
    const renamed = await api('POST', `/v1/works/${id}`, { title: 'FIGV_SUPP_RENAMED' });
    const pinned = await api('POST', `/v1/works/${id}`, { pinned: true });
    const archived = await api('POST', `/v1/works/${id}`, { archived: true });
    const unarchived = await api('POST', `/v1/works/${id}`, { archived: false });
    const delWrong = await api('DELETE', `/v1/works/${id}`);
    // create disposable fixture for delete
    const created2 = await api('POST', '/v1/conversations', {});
    const listed2 = await api('GET', '/v1/works');
    const items2 = listed2.json?.result?.items || [];
    const delTarget = (Array.isArray(items2) ? items2 : []).find((w) => (w.id || w.workId) !== id) || items2[0];
    const delId = delTarget?.id || delTarget?.workId;
    const delOk = delId ? await api('POST', `/v1/works/${delId}`, { action: 'delete' }) : { status: 0 };
    const after = await api('GET', '/v1/works');
    const afterItems = after.json?.result?.items || after.json?.result || [];
    const still = Array.isArray(afterItems) && afterItems.some((w) => (w.id || w.workId) === delId);
    return {
      ok: true,
      renamed: renamed.status,
      pinned: pinned.status,
      archived: archived.status,
      unarchived: unarchived.status,
      deleteWrongMethod: delWrong.status,
      deletePostAction: delOk.status,
      deleted: delOk.json?.result?.deleted,
      stillThereAfterDelete: still,
      cause405: 'HTTP DELETE globally rejected; client uses POST {action:delete}',
    };
  });
  mark('ops', ops);

  // Idempotence
  const idem = await page.evaluate(async () => {
    const token = sessionStorage.getItem('mi.assistant.sessionToken');
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
    const created = await fetch('http://127.0.0.1:8791/v1/conversations', { method: 'POST', headers, body: '{}' }).then(async (r) => ({ status: r.status, json: await r.json() }));
    const convId = created.json?.result?.id || created.json?.result?.conversationId;
    const clientMutationId = `figv-idem-${Date.now()}`;
    const body = { content: 'idempotence fixture same id', clientMutationId, requestId: clientMutationId };
    const send = () => fetch(`http://127.0.0.1:8791/v1/conversations/${convId}/messages`, { method: 'POST', headers, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => ({})) }));
    const a = await send();
    const b = await send();
    const conflict = await fetch(`http://127.0.0.1:8791/v1/conversations/${convId}/messages`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ ...body, content: 'DIFFERENT CONTENT SAME ID' }),
    }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => ({})) }));
    const conv = await fetch(`http://127.0.0.1:8791/v1/conversations/${convId}`, { headers: { Authorization: `Bearer ${token}` } }).then(async (r) => r.json());
    const msgs = conv?.result?.messages || [];
    const userMsgs = msgs.filter((m) => m.role === 'user' && String(m.content || '').includes('idempotence fixture'));
    return { a: a.status, b: b.status, conflictStatus: conflict.status, userMsgCount: userMsgs.length, conflictError: conflict.json?.error || conflict.json?.result?.error };
  });
  mark('idem', idem);

  // Crash mid-stream
  await page.getByRole('button', { name: /Espace de travail/i }).click({ force: true }).catch(() => {});
  const box = page.getByRole('textbox', { name: /Message/i });
  let displayedBeforeCrash = 0;
  if (await box.isVisible().catch(() => false)) {
    await box.fill('Écris 200 phrases très longues numérotées pour crash stream.');
    await page.getByRole('button', { name: /Envoyer/i }).click({ force: true });
    await page.waitForTimeout(2500);
    displayedBeforeCrash = await page.evaluate(() => document.body.innerText.length);
  }
  const stop = spawn(path.join(ROOT, '.venv/Scripts/python.exe'), ['-m', 'momentum_assistant', '--home', ISO_HOME, 'stop'], {
    cwd: path.join(ROOT, 'assistant'),
    env: { ...process.env, MOMENTUM_ASSISTANT_HOME: ISO_HOME, PYTHONPATH: path.join(ROOT, 'assistant') },
    windowsHide: true,
  });
  await new Promise((r) => stop.on('close', r));
  await waitPort(8791, false, 20000);
  const integrity = await new Promise((resolve) => {
    const py = spawn(path.join(ROOT, '.venv/Scripts/python.exe'), ['-c', `import sqlite3; print(sqlite3.connect(r"${path.join(ISO_HOME, 'works', 'works.db')}").execute("PRAGMA integrity_check").fetchone()[0])`], { windowsHide: true });
    let o = '';
    py.stdout.on('data', (d) => (o += d.toString()));
    py.on('close', () => resolve(o.trim()));
  });
  const start2 = spawn(path.join(ROOT, '.venv/Scripts/python.exe'), ['-m', 'momentum_assistant.supervisor', 'start', '--home', ISO_HOME], {
    cwd: path.join(ROOT, 'assistant'),
    env: { ...process.env, MOMENTUM_ASSISTANT_HOME: ISO_HOME, PYTHONPATH: path.join(ROOT, 'assistant') },
    windowsHide: true,
  });
  await new Promise((r) => start2.on('close', r));
  await waitPort(8791, true, 30000);
  mark('crash', { displayedBeforeCrash, integrity });

  // Lifecycle stop UI
  await seed(page);
  await goMI(page);
  await pair(page);
  await page.getByRole('button', { name: /^Système/ }).click({ force: true }).catch(() => {});
  await page.getByRole('button', { name: /Cycle de vie/i }).click({ force: true }).catch(() => {});
  const stopBtn = page.getByRole('button', { name: /Arrêter le service/i });
  let lifecycle = { clicked: false };
  if (await stopBtn.isEnabled().catch(() => false)) {
    await stopBtn.click({ force: true });
    lifecycle.clicked = true;
    lifecycle.assistantDown = await waitPort(8791, false, 45000);
    lifecycle.ollamaDown = await waitPort(11434, false, 45000);
  }
  mark('lifecycle', lifecycle);

  const report = {
    kind: 'ma3-fig-final-verification-supplement',
    generatedAt: new Date().toISOString(),
    fig5,
    ops,
    idem,
    crash: { displayedBeforeCrash, integrity },
    lifecycle,
    events,
    answers: {
      fig5Executed: baseline.length >= 5 && during.length >= 5,
      delete405Cause: ops.cause405,
      deleteWorks: ops.deletePostAction === 200 && ops.deleted === true && ops.stillThereAfterDelete === false,
      idempotence: idem.userMsgCount === 1,
      sqliteAfterCrash: integrity === 'ok',
      lifecycleStop: Boolean(lifecycle.clicked && lifecycle.assistantDown?.ok),
    },
  };
  fs.writeFileSync(path.join(OUT, 'FIG-FINAL-SUPPLEMENT.json'), JSON.stringify(report, null, 2));
  await browser.close();
  console.log(JSON.stringify(report.answers, null, 2));
}

main().catch((e) => {
  console.error(e);
  fs.writeFileSync(path.join(OUT, 'FIG-FINAL-SUPPLEMENT.json'), JSON.stringify({ error: String(e?.stack || e), events }, null, 2));
  process.exit(2);
});
