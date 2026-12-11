/**
 * AF3 — validation finale persistance (post-correctif).
 * - Pas de wipe global IndexedDB
 * - Compte synthétique figv_* via seed auth (contexte Playwright isolé)
 * - S1–S4 + persistOnly + dumps IDB synthétiques
 *
 * Usage: node diagnostics/mafe-af3-1/run-browser-o-post.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, 'browser', 'post-correctif');
mkdirSync(OUT, { recursive: true });

const BASE = process.env.MAFE_BASE_URL || 'http://127.0.0.1:3001/index.html';
const API = process.env.MAFE_API || 'http://127.0.0.1:8000';

const evidence = {
  generatedAt: new Date().toISOString(),
  revision: 'AF3.1-post-forcePersist-persistOnly',
  base: BASE,
  isolation: 'playwright_fresh_context_no_wipe_synth_seed',
  steps: [],
  idb: {},
  verdict: {}
};

function log(step, data = {}) {
  const entry = { at: new Date().toISOString(), step, ...data };
  evidence.steps.push(entry);
  console.log(JSON.stringify(entry));
}

function loadCreds() {
  const p = join(__dirname, '../ma3-fig-final-verify/evidence/SYNTH-CREDENTIALS.local.json');
  if (!existsSync(p)) return null;
  return JSON.parse(readFileSync(p, 'utf8'));
}

async function refreshTokens(creds) {
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: creds.username, password: creds.password })
  });
  const json = await res.json();
  if (!res.ok || !json.accessToken) {
    throw new Error(`login_failed ${res.status} ${JSON.stringify(json).slice(0, 200)}`);
  }
  return {
    ...creds,
    userId: json.user?.id || creds.userId,
    accessToken: json.accessToken,
    refreshToken: json.refreshToken
  };
}

async function dumpMemory(page, label) {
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
        return { error: 'no_workouts_store', rows: [] };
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
            memory: mem
              ? {
                  preferenceKeys: Object.keys(mem.preferences || {}),
                  preferences: mem.preferences || {},
                  eventCount: (mem.events || []).length,
                  events: (mem.events || [])
                    .filter(
                      (e) =>
                        e.questionId === 'effort_demand_reason' ||
                        e.type === 'preference' ||
                        e.type === 'utility_vote'
                    )
                    .map((e) => ({
                      type: e.type,
                      q: e.questionId,
                      vote: e.payload?.vote,
                      cleared: e.payload?.cleared,
                      kind: e.payload?.kind,
                      logicalKey: e.payload?.logicalKey || e.opportunityKey,
                      proof: e.payload?.proof,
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
                        contextStats: effort.contextStats,
                        lastUtilityVote: effort.lastUtilityVote
                      }
                    : null
                }
              : null
          };
        })
      };
    } catch (e) {
      return { error: String(e?.message || e), rows: [] };
    }
  });
  evidence.idb[label] = snap;
  log('idb_dump', {
    label,
    rowIds: (snap.rows || []).map((r) => r.id),
    err: snap.error || null
  });
  writeFileSync(join(OUT, `idb-${label}.json`), JSON.stringify(snap, null, 2));
  return snap;
}

async function seedSynthAuth(page, cred) {
  const seeded = await page.evaluate(
    async ({ accessToken, refreshToken, userId, username, email }) => {
      if (accessToken) localStorage.setItem('momentum:serverAccessToken', accessToken);
      if (refreshToken) localStorage.setItem('momentum:serverRefreshToken', refreshToken);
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
            if (!db.objectStoreNames.contains('userAvatars'))
              db.createObjectStore('userAvatars', { keyPath: 'userId' });
          };
          r.onsuccess = () => res(r.result);
          r.onerror = () => rej(r.error);
        });

      const db = await open('WorkoutTrackerAuthDB', 1);
      const stores = [...db.objectStoreNames];
      await new Promise((res, rej) => {
        const needs = ['users'];
        if (stores.includes('authState')) needs.push('authState');
        const tx = db.transaction(needs, 'readwrite');
        tx.objectStore('users').put({
          id: userId,
          username,
          email,
          role: 'user',
          serverManaged: true,
          emailVerified: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        if (stores.includes('authState')) {
          tx.objectStore('authState').put({
            id: 'current',
            userId,
            rememberMe: true,
            expiresAt: Date.now() + 7 * 86400000,
            updatedAt: new Date().toISOString()
          });
        }
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
      db.close();
      return {
        stores,
        userId,
        hasRefresh: Boolean(localStorage.getItem('momentum:serverRefreshToken'))
      };
    },
    {
      accessToken: cred.accessToken || null,
      refreshToken: cred.refreshToken || null,
      userId: cred.userId,
      username: cred.username,
      email: `${cred.username}@example.local`
    }
  );
  log('seed_synth_auth', seeded);
  // Capture tokens avant reload (localStorage Playwright survit ; on ne réécrit pas d’anciens jetons)
  const tokensBefore = await page.evaluate(() => ({
    accessToken: localStorage.getItem('momentum:serverAccessToken'),
    refreshToken: localStorage.getItem('momentum:serverRefreshToken'),
    userId: localStorage.getItem('momentum:rememberedUserId')
  }));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  await page.evaluate(({ accessToken, refreshToken, userId }) => {
    // Restaure seulement si le boot a purgé (échec refresh) — sinon conserve rotation
    if (refreshToken && !localStorage.getItem('momentum:serverRefreshToken')) {
      localStorage.setItem('momentum:serverAccessToken', accessToken || '');
      localStorage.setItem('momentum:serverRefreshToken', refreshToken);
    }
    if (userId) {
      localStorage.setItem('momentum:rememberedUserId', userId);
      localStorage.setItem('momentum:rememberedUserExpiresAt', String(Date.now() + 7 * 86400000));
    }
  }, tokensBefore);
}

async function dismissBlockingErrors(page) {
  const retry = page.getByRole('button', { name: /Réessayer|Retry/i });
  if (await retry.isVisible().catch(() => false)) {
    await retry.click({ force: true }).catch(() => {});
    await page.waitForTimeout(1000);
    log('dismissed_retry');
  }
}

async function unlock(page) {
  for (let i = 0; i < 60; i++) {
    const unlockBtn = page.getByRole('button', { name: /Unlock the app|Déverrouille/i });
    if (await unlockBtn.isVisible().catch(() => false)) {
      if (await unlockBtn.isEnabled().catch(() => false)) {
        await unlockBtn.click({ force: true });
        await page.waitForTimeout(2500);
        log('unlock_clicked', { i });
        break;
      }
    } else {
      const sportReady = page.getByRole('tab', { name: /Sport/i });
      if (await sportReady.first().isVisible().catch(() => false)) {
        log('unlock_already_open');
        break;
      }
    }
    await page.waitForTimeout(400);
  }
  await dismissBlockingErrors(page);
  const start = page.getByRole('button', {
    name: /COMMENCER L.?ENTRAÎNEMENT|COMMENCER L.?ENTRA|Start training/i
  });
  if (await start.isVisible().catch(() => false)) {
    await start.click({ force: true });
    await page.waitForTimeout(2000);
    log('clicked_commencer');
  }
}

async function goToday(page) {
  await dismissBlockingErrors(page);
  const sportTab = page.getByRole('tab', { name: /Sport/i }).first();
  if (await sportTab.isVisible().catch(() => false)) {
    await sportTab.click({ force: true });
  } else {
    await page.getByRole('button', { name: /Sport/i }).first().click({ force: true });
  }
  await page.waitForTimeout(2000);
  await dismissBlockingErrors(page);
  const todayTab = page.getByRole('tab', { name: /Aujourd.?hui|Today/i }).first();
  if (await todayTab.isVisible().catch(() => false)) {
    await todayTab.click({ force: true });
    await page.waitForTimeout(1200);
  }
  const fb = page.getByRole('button', {
    name: /Session feedback|Feedback de s[eé]ance|Feedback de session/i
  });
  log('nav_today', {
    url: page.url(),
    feedbackVisible: await fb.first().isVisible().catch(() => false),
    tabs: (await page.locator('[role=tab]').allTextContents().catch(() => [])).slice(0, 25)
  });
}

async function openFeedback(page) {
  const todayTab = page.getByRole('tab', { name: /Aujourd|Today/i }).first();
  if (await todayTab.isVisible().catch(() => false)) {
    await todayTab.click({ force: true });
    await page.waitForTimeout(700);
  }
  for (let i = 0; i < 16; i++) {
    await page.mouse.wheel(0, 1000);
    await page.waitForTimeout(120);
  }
  const candidates = [
    page.getByRole('button', { name: /Feedback de session/i }),
    page.getByRole('button', { name: /Feedback de s[eé]ance/i }),
    page.getByRole('button', { name: /Session feedback/i }),
    page.locator('button').filter({ hasText: /feedback de session/i }),
    page.locator('button').filter({ hasText: /session feedback/i })
  ];
  let clicked = false;
  for (const c of candidates) {
    if (await c.first().isVisible().catch(() => false)) {
      await c.first().scrollIntoViewIfNeeded();
      await c.first().click({ force: true });
      clicked = true;
      break;
    }
  }
  if (!clicked) {
    const found = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((el) =>
        /session feedback|feedback de s[eé]ance|feedback de session/i.test(
          (el.textContent || '').trim()
        )
      );
      if (!b) {
        return {
          found: null,
          sample: [...document.querySelectorAll('button')]
            .map((el) => (el.textContent || '').trim())
            .filter(Boolean)
            .slice(0, 40)
        };
      }
      b.scrollIntoView({ block: 'center' });
      b.click();
      return { found: (b.textContent || '').trim() };
    });
    log('feedback_dom_click', found);
    if (!found?.found) throw new Error('Session feedback button missing');
  }
  await page.waitForSelector('[role=dialog]', { timeout: 20000 });
  await page.waitForTimeout(700);
  log('feedback_open');
}

async function setEffort9(page) {
  const dialog = page.locator('[role=dialog]');
  const nines = dialog.getByRole('button', { name: '9', exact: true });
  const n = await nines.count();
  // Prefer effort scale — typically later 9s; try last then first
  if (n > 0) await nines.nth(Math.min(2, n - 1)).click();
  await page.waitForTimeout(900);
  log('effort_9', { nines: n });
}

async function hasContextual(page) {
  const t = await page.locator('[role=dialog]').innerText();
  return /Inutile ici/i.test(t);
}

async function voteCycle(page) {
  const dialog = page.locator('[role=dialog]');
  await dialog.getByRole('button', { name: /Inutile ici/i }).first().click();
  await page.waitForTimeout(300);
  await dialog.getByRole('button', { name: /^Utile$/i }).first().click();
  await page.waitForTimeout(300);
  await dialog.getByRole('button', { name: /Inutile ici/i }).first().click();
  await page.waitForTimeout(300);
  log('vote_cycle');
}

async function voteUseless(page) {
  await page.locator('[role=dialog]').getByRole('button', { name: /Inutile ici/i }).first().click();
  await page.waitForTimeout(350);
  log('vote_useless');
}

async function save(page) {
  await page.locator('[role=dialog]').getByRole('button', { name: /Enregistrer/i }).first().click();
  await page.waitForTimeout(2200);
  log('saved');
}

async function closeNoSave(page) {
  const dialog = page.locator('[role=dialog]');
  const close = dialog.getByRole('button', { name: /Fermer|Close/i }).first();
  if (await close.isVisible().catch(() => false)) await close.click();
  else await page.keyboard.press('Escape');
  await page.waitForTimeout(700);
  log('closed_no_save');
}

async function previousDay(page) {
  const btn = page.getByRole('button', { name: /Previous day|Jour précédent/i });
  if (await btn.isVisible().catch(() => false)) {
    await btn.click({ force: true });
    await page.waitForTimeout(1100);
    log('previous_day');
    return true;
  }
  // fallback aria
  const alt = page.locator('button[aria-label*="récedent"], button[aria-label*="revious"]').first();
  if (await alt.isVisible().catch(() => false)) {
    await alt.click({ force: true });
    await page.waitForTimeout(1100);
    log('previous_day_alt');
    return true;
  }
  log('previous_day_missing');
  return false;
}

function pickUserRow(snap) {
  const rows = snap?.rows || [];
  return (
    rows.find((r) => String(r.id || '').startsWith('user-')) ||
    rows.find((r) => r.memory) ||
    rows[0] ||
    null
  );
}

async function main() {
  let cred = loadCreds();
  if (!cred?.username || !cred?.password) {
    evidence.verdict.blocked = 'missing_synth_credentials';
    writeFileSync(join(OUT, 'evidence.json'), JSON.stringify(evidence, null, 2));
    process.exit(2);
  }
  cred = await refreshTokens(cred);
  evidence.verdict.synthUser = cred.username;
  evidence.verdict.synthUserId = cred.userId;

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: 'fr-FR'
  });

  // Contourne CORS browser 127.0.0.1:3001 → localhost:8000 (sinon refresh purge les jetons → guest)
  await context.route(/https?:\/\/(localhost|127\.0\.0\.1):8000\/auth\/.*/, async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') {
      await route.fulfill({
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type,Authorization'
        }
      });
      return;
    }
    try {
      const url = new URL(req.url());
      const upstream = `http://127.0.0.1:8000${url.pathname}${url.search}`;
      const res = await fetch(upstream, {
        method: req.method(),
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: ['POST', 'PUT', 'PATCH'].includes(req.method()) ? req.postData() : undefined
      });
      const body = await res.text();
      await route.fulfill({
        status: res.status,
        headers: {
          'Content-Type': res.headers.get('content-type') || 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body
      });
    } catch (e) {
      await route.fulfill({
        status: 502,
        headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: String(e?.message || e) })
      });
    }
  });

  // Ne pas réinjecter d’anciens refresh tokens (rotation serveur) — localStorage Playwright persiste.
  await context.addInitScript(({ userId }) => {
    if (!localStorage.getItem('momentum:rememberedUserId')) {
      localStorage.setItem('momentum:rememberedUserId', userId);
      localStorage.setItem('momentum:rememberedUserExpiresAt', String(Date.now() + 7 * 86400000));
    }
  }, { userId: cred.userId });
  const page = await context.newPage();

  async function ensureAuthTokens() {
    await page.evaluate(
      ({ accessToken, refreshToken, userId }) => {
        // Seulement si absents (évite d’écraser après rotation /auth/refresh)
        if (!localStorage.getItem('momentum:serverRefreshToken')) {
          localStorage.setItem('momentum:serverAccessToken', accessToken);
          localStorage.setItem('momentum:serverRefreshToken', refreshToken);
        }
        localStorage.setItem('momentum:rememberedUserId', userId);
        localStorage.setItem('momentum:rememberedUserExpiresAt', String(Date.now() + 7 * 86400000));
      },
      {
        accessToken: cred.accessToken,
        refreshToken: cred.refreshToken,
        userId: cred.userId
      }
    );
  }

  async function reauth({ forceReseedTokens = false } = {}) {
    if (forceReseedTokens) {
      // Nouveau login API → jetons frais (après révocation)
      cred = await refreshTokens(cred);
      await page.evaluate(
        ({ accessToken, refreshToken, userId }) => {
          localStorage.setItem('momentum:serverAccessToken', accessToken);
          localStorage.setItem('momentum:serverRefreshToken', refreshToken);
          localStorage.setItem('momentum:rememberedUserId', userId);
          localStorage.setItem('momentum:rememberedUserExpiresAt', String(Date.now() + 7 * 86400000));
        },
        {
          accessToken: cred.accessToken,
          refreshToken: cred.refreshToken,
          userId: cred.userId
        }
      );
    } else {
      await ensureAuthTokens();
    }
    await seedSynthAuth(page, {
      ...cred,
      // seedSynthAuth reload : ne pas écraser tokens déjà rotatés
      accessToken: undefined,
      refreshToken: undefined
    });
    // Repose les tokens lus depuis la page si seed les a perdus
    await ensureAuthTokens();
    await unlock(page);
    await page.waitForTimeout(1500);
    const who = await page.evaluate(() => ({
      remembered: localStorage.getItem('momentum:rememberedUserId'),
      access: Boolean(localStorage.getItem('momentum:serverAccessToken')),
      refresh: Boolean(localStorage.getItem('momentum:serverRefreshToken')),
      bodyHasUser: /figv_|SE DÉCONNECTER|Log out/i.test(document.body?.innerText || '')
    }));
    log('reauth_who', who);
    // bodyHasUser peut rester false sur l’écran home ; la clé IDB user-* est le critère.
    return who;
  }

  async function reauthFresh() {
    cred = await refreshTokens(cred);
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
        const stores = [...db.objectStoreNames];
        await new Promise((res, rej) => {
          const needs = ['users'];
          if (stores.includes('authState')) needs.push('authState');
          const tx = db.transaction(needs, 'readwrite');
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
          if (stores.includes('authState')) {
            tx.objectStore('authState').put({
              id: 'current',
              userId,
              rememberMe: true,
              expiresAt: Date.now() + 7 * 86400000,
              updatedAt: new Date().toISOString()
            });
          }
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
    await unlock(page);
    await page.waitForTimeout(1500);
    const who = await page.evaluate(() => ({
      bodyHasUser: /figv_|SE DÉCONNECTER/i.test(document.body?.innerText || ''),
      access: Boolean(localStorage.getItem('momentum:serverAccessToken'))
    }));
    log('reauth_fresh', who);
  }

  async function clearPrefIfAny(page) {
    await openFeedback(page);
    const dialog = page.locator('[role=dialog]');
    const btns = [
      dialog.getByRole('button', { name: /Réactiver les propositions/i }),
      dialog.getByRole('button', { name: /Retirer la préférence/i })
    ];
    for (const b of btns) {
      if (await b.first().isVisible().catch(() => false)) {
        await b.first().click();
        await page.waitForTimeout(1500);
        log('pref_cleared_via', { name: await b.first().innerText().catch(() => '') });
      }
    }
    await closeNoSave(page);
  }

  try {
    await page.goto(BASE.includes('index.html') ? BASE : BASE + '/index.html', {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });
    await page.waitForTimeout(1200);
    await dumpMemory(page, '00-before-auth');

    await reauth({ forceReseedTokens: true });
    await goToday(page);
    await dumpMemory(page, '01-after-auth');

    // Vérifier profil auth visible
    const authUi = await page.evaluate(() =>
      /figv_16440|SE DÉCONNECTER/i.test(document.body?.innerText || '')
    );
    evidence.verdict.authUiVisible = authUi;

    // --- S1 d'abord (sans hard_block) ---
    await openFeedback(page);
    await setEffort9(page);
    await page.waitForTimeout(1100);
    const s1ctx = await hasContextual(page);
    evidence.verdict.s1_contextual = s1ctx;
    await page.screenshot({ path: join(OUT, 's1-contextual.png') });
    if (s1ctx) {
      await voteCycle(page);
      await dumpMemory(page, '03-s1-before-save');
      await save(page);
      await dumpMemory(page, '04-s1-after-save');
    } else {
      await closeNoSave(page);
    }

    // reload + reauth
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    await reauth();
    await goToday(page);
    await dumpMemory(page, '05-s1-after-reload');

    // --- S2 ---
    const moved = await previousDay(page);
    evidence.verdict.s2_dayNav = moved;
    await openFeedback(page);
    await setEffort9(page);
    await page.waitForTimeout(1100);
    const s2ctx = await hasContextual(page);
    evidence.verdict.s2_contextual = s2ctx;
    await page.screenshot({ path: join(OUT, 's2.png') });
    if (s2ctx) {
      await voteUseless(page);
      await save(page);
      await dumpMemory(page, '06-s2-after-save');
    } else {
      await closeNoSave(page);
      await dumpMemory(page, '06-s2-no-contextual');
    }

    // --- S3 habitual today ---
    await page.goto(BASE.includes('index.html') ? BASE : BASE + '/index.html', {
      waitUntil: 'domcontentloaded'
    });
    await page.waitForTimeout(1500);
    await reauth();
    await goToday(page);
    await openFeedback(page);
    await setEffort9(page);
    await page.waitForTimeout(1100);
    const s3ctx = await hasContextual(page);
    const s3text = await page.locator('[role=dialog]').innerText();
    evidence.verdict.s3_contextualPresent = s3ctx;
    evidence.verdict.s3_snippet = s3text.slice(0, 500);
    await page.screenshot({ path: join(OUT, 's3-habitual.png') });
    await dumpMemory(page, '07-s3');
    await closeNoSave(page);

    // --- S4 new context attempt ---
    await openFeedback(page);
    await setEffort9(page);
    const det = page
      .locator('[role=dialog]')
      .getByRole('button', { name: /Détaillé|Detailed|Voir plus|Plus de détails/i });
    if (await det.first().isVisible().catch(() => false)) {
      await det.first().click();
      await page.waitForTimeout(800);
    }
    const eq = page
      .locator('[role=dialog]')
      .getByText(/équipement|equipment|nouvel exercice|new exercise/i);
    evidence.verdict.s4_hasEquipmentUi = (await eq.count()) > 0;
    const s4ctx = await hasContextual(page);
    evidence.verdict.s4_contextualPresent = s4ctx;
    await page.screenshot({ path: join(OUT, 's4.png') });
    await dumpMemory(page, '08-s4');
    await closeNoSave(page);

    // --- persistOnly en fin (après S1–S4) ---
    await clearPrefIfAny(page);
    await openFeedback(page);
    await setEffort9(page);
    await page.waitForTimeout(1000);
    const ctx0 = await hasContextual(page);
    evidence.verdict.persistOnly_hadContextual = ctx0;
    if (ctx0) {
      const dialog = page.locator('[role=dialog]');
      const sevens = dialog.getByRole('button', { name: '7', exact: true });
      if ((await sevens.count()) > 0) await sevens.first().click();
      await page.waitForTimeout(300);
      const dis = dialog.getByRole('button', { name: /Ne plus proposer automatiquement/i });
      if (await dis.isVisible().catch(() => false)) {
        await dis.click();
        await page.waitForTimeout(1800);
        log('persistOnly_pref_disabled');
      }
      await page.screenshot({ path: join(OUT, 'persistOnly-before-close.png') });
      await closeNoSave(page);
      await dumpMemory(page, '02-after-persistOnly-close');

      await openFeedback(page);
      const react = page.locator('[role=dialog]').getByRole('button', {
        name: /Réactiver les propositions|Retirer la préférence/i
      });
      if (await react.first().isVisible().catch(() => false)) {
        await react.first().click();
        await page.waitForTimeout(1500);
        log('pref_reactivated');
      }
      await closeNoSave(page);
      await dumpMemory(page, '02b-after-pref-reactivate');
    } else {
      await closeNoSave(page);
      log('persistOnly_skipped_no_contextual');
    }

    // synthesis
    const afterS1 = pickUserRow(evidence.idb['05-s1-after-reload']);
    const afterS2 = pickUserRow(evidence.idb['06-s2-after-save'] || evidence.idb['06-s2-no-contextual']);
    const afterPersist = pickUserRow(evidence.idb['02-after-persistOnly-close']);
    const afterS3 = pickUserRow(evidence.idb['07-s3']);

    evidence.verdict.storageRowId = afterS1?.id || afterS2?.id || null;
    evidence.verdict.s1_votesUseless = afterS1?.memory?.effort?.votesUseless ?? null;
    evidence.verdict.s1_adaptive = afterS1?.memory?.effort?.adaptiveState ?? null;
    evidence.verdict.s1_singleLogical =
      (afterS1?.memory?.effort?.votesUseless ?? 0) === 1 &&
      (afterS1?.memory?.effort?.votesUseful ?? 0) === 0;
    evidence.verdict.s2_votesUseless = afterS2?.memory?.effort?.votesUseless ?? null;
    evidence.verdict.s2_adaptive = afterS2?.memory?.effort?.adaptiveState ?? null;
    evidence.verdict.s3_adaptive = afterS3?.memory?.effort?.adaptiveState ?? null;
    evidence.verdict.persistOnly = {
      preferenceKeys: afterPersist?.memory?.preferenceKeys || [],
      emptyFeedbackDates: Object.entries(afterPersist?.feedbackCompletions || {})
        .filter(([, v]) => v.completionState === 'empty')
        .map(([d]) => d),
      draftExperienceSaved: Object.values(afterPersist?.feedbackCompletions || {}).some(
        (v) => v.experience === 7
      )
    };

    evidence.verdict.anonymousContamination = (() => {
      const s2 = evidence.idb['06-s2-after-save'] || evidence.idb['04-s1-after-save'];
      const anon = (s2?.rows || []).find((r) => r.id === 'anonymous');
      return Boolean(anon?.memory?.effort?.votesUseless);
    })();

    evidence.verdict.goAf3 =
      Boolean(evidence.verdict.storageRowId?.startsWith?.('user-')) &&
      evidence.verdict.authUiVisible === true &&
      evidence.verdict.s1_singleLogical === true &&
      (evidence.verdict.s2_votesUseless ?? 0) >= 2 &&
      evidence.verdict.anonymousContamination !== true &&
      (evidence.verdict.s2_adaptive === 'dormant' ||
        evidence.verdict.s3_contextualPresent === false) &&
      Array.isArray(evidence.verdict.persistOnly?.preferenceKeys) &&
      evidence.verdict.persistOnly.draftExperienceSaved === false;

    writeFileSync(join(OUT, 'evidence.json'), JSON.stringify(evidence, null, 2));
    log('done', { goAf3: evidence.verdict.goAf3 });
  } catch (err) {
    evidence.verdict.error = String(err?.message || err);
    log('ERROR', { message: evidence.verdict.error });
    try {
      await page.screenshot({ path: join(OUT, 'error.png'), fullPage: true });
    } catch {
      /* ignore */
    }
    writeFileSync(join(OUT, 'evidence.json'), JSON.stringify(evidence, null, 2));
  } finally {
    await browser.close();
    console.log('WROTE', join(OUT, 'evidence.json'));
  }
}

main();
