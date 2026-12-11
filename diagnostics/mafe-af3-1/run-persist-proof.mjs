/**
 * Preuve AF3 ciblée — auth synth + forcePersist + reload IDB + persistOnly.
 * Évite les boucles reauthFresh (trop lentes / destructives).
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, 'browser', 'post-correctif');
mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:3001/index.html';
const API = 'http://127.0.0.1:8000';

const evidence = {
  generatedAt: new Date().toISOString(),
  revision: 'AF3.1-post-forcePersist-persistOnly',
  steps: [],
  idb: {},
  verdict: {}
};
const log = (step, data = {}) => {
  const e = { at: new Date().toISOString(), step, ...data };
  evidence.steps.push(e);
  console.log(JSON.stringify(e));
};

let cred = JSON.parse(
  readFileSync(join(__dirname, '../ma3-fig-final-verify/evidence/SYNTH-CREDENTIALS.local.json'), 'utf8')
);
const login = await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: cred.username, password: cred.password })
}).then((r) => r.json());
cred = {
  ...cred,
  userId: login.user.id,
  accessToken: login.accessToken,
  refreshToken: login.refreshToken
};
evidence.verdict.synthUser = cred.username;
evidence.verdict.synthUserId = cred.userId;

async function dump(page, label) {
  const snap = await page.evaluate(async () => {
    const open = (name) =>
      new Promise((res, rej) => {
        const r = indexedDB.open(name);
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
    try {
      const db = await open('WorkoutTrackerDB');
      if (![...db.objectStoreNames].includes('workouts')) {
        db.close();
        return { err: 'no_store', rows: [] };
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
          const mem = row?.sessionFeedbackMemory || null;
          const effort = mem?.projections?.effort_demand_reason || null;
          return {
            id: row?.id,
            lastSaved: row?.lastSaved || null,
            feedbackDates: Object.keys(row?.sessionFeedbacks || {}),
            feedbackCompletions: Object.fromEntries(
              Object.entries(row?.sessionFeedbacks || {}).map(([d, e]) => [
                d,
                {
                  completionState: e?.completionState,
                  effort: e?.answers?.effort?.value ?? null,
                  experience: e?.answers?.experience?.value ?? null,
                  answeredKeys: Object.keys(e?.answers || {}).filter(
                    (k) => e.answers[k]?.state === 'answered'
                  )
                }
              ])
            ),
            preferenceKeys: Object.keys(mem?.preferences || {}),
            preferences: mem?.preferences || {},
            eventCount: mem?.events?.length ?? 0,
            events: (mem?.events || [])
              .filter((e) => e.questionId === 'effort_demand_reason' || e.type === 'preference')
              .map((e) => ({
                type: e.type,
                vote: e.payload?.vote,
                kind: e.payload?.kind,
                logicalKey: e.payload?.logicalKey || e.opportunityKey,
                sessionDate: e.sessionDate,
                at: e.at
              })),
            effort: effort
              ? {
                  exposures: effort.exposures,
                  votesUseless: effort.votesUseless,
                  votesUseful: effort.votesUseful,
                  adaptiveState: effort.adaptiveState,
                  adaptiveStateByContext: effort.adaptiveStateByContext,
                  contextStats: effort.contextStats
                }
              : null
          };
        })
      };
    } catch (e) {
      return { err: String(e?.message || e), rows: [] };
    }
  });
  evidence.idb[label] = snap;
  writeFileSync(join(OUT, `proof-${label}.json`), JSON.stringify(snap, null, 2));
  log('dump', {
    label,
    ids: (snap.rows || []).map((r) => r.id),
    votes: (snap.rows || []).map((r) => r.effort?.votesUseless),
    err: snap.err || null
  });
  return snap;
}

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
  try {
    const url = new URL(req.url());
    const res = await fetch(`http://127.0.0.1:8000${url.pathname}${url.search}`, {
      method: req.method(),
      headers: { 'Content-Type': 'application/json' },
      body: ['POST', 'PUT', 'PATCH'].includes(req.method()) ? req.postData() : undefined
    });
    await route.fulfill({
      status: res.status,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: await res.text()
    });
  } catch (e) {
    await route.fulfill({
      status: 502,
      headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: String(e?.message || e) })
    });
  }
});

const page = await context.newPage();

try {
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
      log('unlock');
      break;
    }
    await page.waitForTimeout(400);
  }
  await page.waitForTimeout(2000);

  const sportBtn = page.getByRole('tab', { name: /Sport/i }).first();
  if (await sportBtn.isVisible().catch(() => false)) await sportBtn.click({ force: true });
  else await page.getByRole('button', { name: /^Sport$/ }).first().click({ force: true });
  await page.waitForTimeout(2000);
  const todayBtn = page.getByRole('tab', { name: /Aujourd|Today/i }).first();
  if (await todayBtn.isVisible().catch(() => false)) await todayBtn.click({ force: true });
  else await page.getByRole('button', { name: /Aujourd|Today/i }).first().click({ force: true });
  await page.waitForTimeout(1200);
  await dump(page, '01-ready');

  async function openFb() {
    for (let i = 0; i < 14; i++) {
      await page.mouse.wheel(0, 1000);
      await page.waitForTimeout(80);
    }
    await page
      .getByRole('button', { name: /Feedback de session|Session feedback|Feedback de s[eé]ance/i })
      .first()
      .click({ force: true });
    await page.waitForSelector('[role=dialog]', { timeout: 20000 });
    await page.waitForTimeout(500);
  }

  // S1
  await openFb();
  const nines = page.locator('[role=dialog]').getByRole('button', { name: '9', exact: true });
  await nines.nth(Math.min(2, (await nines.count()) - 1)).click();
  await page.waitForTimeout(900);
  const s1ctx = /Inutile ici/i.test(await page.locator('[role=dialog]').innerText());
  evidence.verdict.s1_contextual = s1ctx;
  if (s1ctx) {
    const d = page.locator('[role=dialog]');
    await d.getByRole('button', { name: /Inutile ici/i }).first().click();
    await page.waitForTimeout(300);
    await d.getByRole('button', { name: /^Utile$/i }).first().click();
    await page.waitForTimeout(300);
    await d.getByRole('button', { name: /Inutile ici/i }).first().click();
    await page.waitForTimeout(300);
    await dump(page, '03-s1-before-save');
    await d.getByRole('button', { name: /Enregistrer/i }).first().click();
    await page.waitForTimeout(2500);
    await dump(page, '04-s1-after-save');
  } else {
    await page.locator('[role=dialog]').getByRole('button', { name: /Fermer|Close/i }).first().click();
  }

  // Reload simple — tokens Playwright localStorage persistent
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  await dump(page, '05-after-reload-raw');

  for (let i = 0; i < 50; i++) {
    const u = page.getByRole('button', { name: /Unlock the app|Déverrouille/i });
    if ((await u.isVisible().catch(() => false)) && (await u.isEnabled().catch(() => false))) {
      await u.click({ force: true });
      break;
    }
    if (await page.getByRole('tab', { name: /Sport/i }).first().isVisible().catch(() => false)) break;
    await page.waitForTimeout(400);
  }
  await page.waitForTimeout(2000);
  if (await page.getByRole('tab', { name: /Sport/i }).first().isVisible().catch(() => false)) {
    await page.getByRole('tab', { name: /Sport/i }).first().click({ force: true });
  } else {
    await page.getByRole('button', { name: /^Sport$/ }).first().click({ force: true });
  }
  await page.waitForTimeout(1500);
  if (await page.getByRole('tab', { name: /Aujourd|Today/i }).first().isVisible().catch(() => false)) {
    await page.getByRole('tab', { name: /Aujourd|Today/i }).first().click({ force: true });
  }
  await page.waitForTimeout(1000);
  await dump(page, '05b-after-reload-nav');

  // S2 previous day
  const prev = page.getByRole('button', { name: /Previous day|Jour précédent/i });
  if (await prev.isVisible().catch(() => false)) {
    await prev.click({ force: true });
    await page.waitForTimeout(1000);
    evidence.verdict.s2_dayNav = true;
  }
  await openFb();
  const nines2 = page.locator('[role=dialog]').getByRole('button', { name: '9', exact: true });
  await nines2.nth(Math.min(2, (await nines2.count()) - 1)).click();
  await page.waitForTimeout(900);
  const s2ctx = /Inutile ici/i.test(await page.locator('[role=dialog]').innerText());
  evidence.verdict.s2_contextual = s2ctx;
  if (s2ctx) {
    await page.locator('[role=dialog]').getByRole('button', { name: /Inutile ici/i }).first().click();
    await page.waitForTimeout(300);
    await page.locator('[role=dialog]').getByRole('button', { name: /Enregistrer/i }).first().click();
    await page.waitForTimeout(2500);
    await dump(page, '06-s2-after-save');
  } else {
    await page.locator('[role=dialog]').getByRole('button', { name: /Fermer|Close/i }).first().click();
    await dump(page, '06-s2-no-ctx');
  }

  // S3 today
  await page.getByRole('tab', { name: /Aujourd|Today/i }).first().click({ force: true });
  await page.waitForTimeout(800);
  await openFb();
  const nines3 = page.locator('[role=dialog]').getByRole('button', { name: '9', exact: true });
  await nines3.nth(Math.min(2, (await nines3.count()) - 1)).click();
  await page.waitForTimeout(900);
  const s3text = await page.locator('[role=dialog]').innerText();
  evidence.verdict.s3_contextualPresent = /Inutile ici/i.test(s3text);
  evidence.verdict.s3_snippet = s3text.slice(0, 400);
  await dump(page, '07-s3');
  await page.locator('[role=dialog]').getByRole('button', { name: /Fermer|Close/i }).first().click();

  // persistOnly
  await openFb();
  const nines4 = page.locator('[role=dialog]').getByRole('button', { name: '9', exact: true });
  await nines4.nth(Math.min(2, (await nines4.count()) - 1)).click();
  await page.waitForTimeout(900);
  if (/Inutile ici/i.test(await page.locator('[role=dialog]').innerText())) {
    const sevens = page.locator('[role=dialog]').getByRole('button', { name: '7', exact: true });
    if ((await sevens.count()) > 0) await sevens.first().click();
    const dis = page
      .locator('[role=dialog]')
      .getByRole('button', { name: /Ne plus proposer automatiquement/i });
    if (await dis.isVisible().catch(() => false)) {
      await dis.click();
      await page.waitForTimeout(1800);
      log('persistOnly_disabled');
    }
    await page.locator('[role=dialog]').getByRole('button', { name: /Fermer|Close/i }).first().click();
    await page.waitForTimeout(800);
    await dump(page, '02-persistOnly');
  }

  const user = (label) =>
    (evidence.idb[label]?.rows || []).find((r) => String(r.id).startsWith('user-')) || null;
  const afterS1 = user('04-s1-after-save');
  const afterReload = user('05-after-reload-raw') || user('05b-after-reload-nav');
  const afterS2 = user('06-s2-after-save') || user('06-s2-no-ctx');
  const afterPref = user('02-persistOnly');

  evidence.verdict.s1_votesUseless = afterS1?.effort?.votesUseless ?? null;
  evidence.verdict.s1_singleLogical = afterS1?.effort?.votesUseless === 1 && afterS1?.effort?.votesUseful === 0;
  evidence.verdict.reloadPreserved =
    (afterReload?.effort?.votesUseless ?? 0) >= 1 && (afterReload?.eventCount ?? 0) >= 1;
  evidence.verdict.s2_votesUseless = afterS2?.effort?.votesUseless ?? null;
  evidence.verdict.s2_adaptive = afterS2?.effort?.adaptiveState ?? null;
  evidence.verdict.s3_adaptive = user('07-s3')?.effort?.adaptiveState ?? null;
  evidence.verdict.persistOnly = {
    preferenceKeys: afterPref?.preferenceKeys || [],
    emptyFeedbackDates: Object.entries(afterPref?.feedbackCompletions || {})
      .filter(([, v]) => v.completionState === 'empty')
      .map(([d]) => d),
    draftExperienceSaved: Object.values(afterPref?.feedbackCompletions || {}).some(
      (v) => v.experience === 7
    )
  };
  evidence.verdict.storageRowId = afterS1?.id || afterS2?.id || null;
  evidence.verdict.goAf3 =
    evidence.verdict.s1_singleLogical === true &&
    evidence.verdict.reloadPreserved === true &&
    (evidence.verdict.s2_votesUseless ?? 0) >= 2 &&
    (evidence.verdict.s2_adaptive === 'dormant' ||
      evidence.verdict.s3_contextualPresent === false);

  log('done', { goAf3: evidence.verdict.goAf3, verdict: evidence.verdict });
} catch (err) {
  evidence.verdict.error = String(err?.message || err);
  log('ERROR', { message: evidence.verdict.error });
  await page.screenshot({ path: join(OUT, 'proof-error.png') }).catch(() => {});
} finally {
  writeFileSync(join(OUT, 'proof-evidence.json'), JSON.stringify(evidence, null, 2));
  await browser.close();
  console.log('WROTE', join(OUT, 'proof-evidence.json'));
}
