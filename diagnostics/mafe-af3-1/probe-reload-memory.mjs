/**
 * Preuve minimale : save S1 → dump → reload simple (sans re-seed) → dump.
 * Mesure si le wipe vient du cloud/boot ou du protocole reauth.
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, 'browser', 'post-correctif');
mkdirSync(OUT, { recursive: true });
const API = 'http://127.0.0.1:8000';
const BASE = 'http://127.0.0.1:3001/index.html';

let cred = JSON.parse(
  readFileSync(join(__dirname, '../ma3-fig-final-verify/evidence/SYNTH-CREDENTIALS.local.json'), 'utf8')
);
const login = await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: cred.username, password: cred.password })
}).then((r) => r.json());
cred = { ...cred, ...login, userId: login.user.id, accessToken: login.accessToken, refreshToken: login.refreshToken };

const evidence = { steps: [], idb: {} };
const log = (step, data = {}) => {
  const e = { at: new Date().toISOString(), step, ...data };
  evidence.steps.push(e);
  console.log(JSON.stringify(e));
};

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'fr-FR' });
await context.route(/https?:\/\/(localhost|127\.0\.0\.1):8000\/auth\/.*/, async (route) => {
  const req = route.request();
  if (req.method() === 'OPTIONS') {
    return route.fulfill({
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type,Authorization'
      }
    });
  }
  const url = new URL(req.url());
  const res = await fetch(`http://127.0.0.1:8000${url.pathname}${url.search}`, {
    method: req.method(),
    headers: { 'Content-Type': 'application/json' },
    body: ['POST', 'PUT', 'PATCH'].includes(req.method()) ? req.postData() : undefined
  });
  route.fulfill({
    status: res.status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: await res.text()
  });
});

const page = await context.newPage();

async function dump(label) {
  const snap = await page.evaluate(async () => {
    const open = (name) =>
      new Promise((res, rej) => {
        const r = indexedDB.open(name);
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
    const db = await open('WorkoutTrackerDB');
    if (![...db.objectStoreNames].includes('workouts')) {
      db.close();
      return { rows: [], err: 'no_store' };
    }
    const rows = await new Promise((res, rej) => {
      const tx = db.transaction('workouts', 'readonly');
      const q = tx.objectStore('workouts').getAll();
      q.onsuccess = () => res(q.result || []);
      q.onerror = () => rej(q.error);
    });
    db.close();
    return {
      rows: rows.map((row) => {
        const d = row?.data && typeof row.data === 'object' ? { ...row, ...row.data } : row;
        const mem = d?.sessionFeedbackMemory || null;
        return {
          id: row?.id,
          topKeys: Object.keys(row || {}).slice(0, 20),
          feedbackDates: Object.keys(d?.sessionFeedbacks || {}),
          votesUseless: mem?.projections?.effort_demand_reason?.votesUseless ?? null,
          adaptive: mem?.projections?.effort_demand_reason?.adaptiveState ?? null,
          eventCount: mem?.events?.length ?? 0,
          memoryNull: mem == null
        };
      })
    };
  });
  evidence.idb[label] = snap;
  writeFileSync(join(OUT, `reload-probe-${label}.json`), JSON.stringify(snap, null, 2));
  log('dump', { label, rows: snap.rows });
  return snap;
}

await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.evaluate(
  async ({ accessToken, refreshToken, userId, username }) => {
    localStorage.setItem('momentum:serverAccessToken', accessToken);
    localStorage.setItem('momentum:serverRefreshToken', refreshToken);
    localStorage.setItem('momentum:rememberedUserId', userId);
    localStorage.setItem('momentum:rememberedUserExpiresAt', String(Date.now() + 7 * 86400000));
    const open = (name, version) =>
      new Promise((res, rej) => {
        const r = indexedDB.open(name, version);
        r.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('users')) db.createObjectStore('users', { keyPath: 'id' });
          if (!db.objectStoreNames.contains('authState'))
            db.createObjectStore('authState', { keyPath: 'id' });
        };
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
    const db = await open('WorkoutTrackerAuthDB', 1);
    await new Promise((res, rej) => {
      const tx = db.transaction(['users', 'authState'], 'readwrite');
      tx.objectStore('users').put({
        id: userId,
        username,
        email: `${username}@example.local`,
        role: 'user',
        serverManaged: true,
        emailVerified: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      tx.objectStore('authState').put({
        id: 'current',
        userId,
        rememberMe: true,
        expiresAt: Date.now() + 7 * 86400000,
        updatedAt: new Date().toISOString()
      });
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
    db.close();
  },
  {
    accessToken: cred.accessToken,
    refreshToken: cred.refreshToken,
    userId: cred.userId,
    username: cred.username
  }
);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2500);
for (let i = 0; i < 50; i++) {
  const u = page.getByRole('button', { name: /Unlock the app|Déverrouille/i });
  if ((await u.isVisible().catch(() => false)) && (await u.isEnabled().catch(() => false))) {
    await u.click({ force: true });
    break;
  }
  await page.waitForTimeout(400);
}
await page.waitForTimeout(2000);
await page.getByRole('tab', { name: /Sport/i }).first().click({ force: true });
await page.waitForTimeout(1500);
await page.getByRole('tab', { name: /Aujourd|Today/i }).first().click({ force: true });
await page.waitForTimeout(1000);

for (let i = 0; i < 14; i++) {
  await page.mouse.wheel(0, 1000);
  await page.waitForTimeout(100);
}
await page.getByRole('button', { name: /Feedback de session|Session feedback/i }).first().click({ force: true });
await page.waitForSelector('[role=dialog]', { timeout: 20000 });
const nines = page.locator('[role=dialog]').getByRole('button', { name: '9', exact: true });
await nines.nth(Math.min(2, (await nines.count()) - 1)).click();
await page.waitForTimeout(900);
await page.locator('[role=dialog]').getByRole('button', { name: /Inutile ici/i }).first().click();
await page.waitForTimeout(400);
await page.locator('[role=dialog]').getByRole('button', { name: /Enregistrer/i }).first().click();
await page.waitForTimeout(2500);
log('saved');
await dump('A-after-save');

// Reload simple — pas de re-seed
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForTimeout(4000);
await dump('B-after-reload-immediate');

for (let i = 0; i < 50; i++) {
  const u = page.getByRole('button', { name: /Unlock the app|Déverrouille/i });
  if ((await u.isVisible().catch(() => false)) && (await u.isEnabled().catch(() => false))) {
    await u.click({ force: true });
    break;
  }
  const sport = page.getByRole('tab', { name: /Sport/i });
  if (await sport.first().isVisible().catch(() => false)) break;
  await page.waitForTimeout(400);
}
await page.waitForTimeout(2000);
await dump('C-after-unlock');

writeFileSync(join(OUT, 'reload-probe-evidence.json'), JSON.stringify(evidence, null, 2));
console.log('WROTE reload-probe-evidence.json');
await browser.close();
