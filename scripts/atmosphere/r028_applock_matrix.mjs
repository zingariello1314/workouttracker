/**
 * R025 — matrice App Lock (identité de test via __P8_AUTH__.register+login uniquement).
 * Cas : sans code, PIN4, PIN6, alphanum, erreur, lockout, récupération, secours,
 * confidentialité, auto-lock, ancien écran.
 * Usage : R028_ORIGIN=http://127.0.0.1:3001 node scripts/atmosphere/r028_applock_matrix.mjs
 * Preuve : diagnostics/momentum-atmosphere/proof/r028_applock_matrix.json
 * R028 : exclusivement :3001 + atmosphereOrigin=keep (pas :3012). rejeu matrice serveur.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF_DIR = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const PROOF = join(PROOF_DIR, 'r028_applock.json');
const PROOF_ALIAS = join(PROOF_DIR, 'r028_applock_matrix.json');
async function probeOrigin() {
  if (process.env.R028_ORIGIN || process.env.R025_ORIGIN) return process.env.R028_ORIGIN || process.env.R025_ORIGIN;
  const candidates = ['http://127.0.0.1:3001', 'http://localhost:3001'];
  for (const origin of candidates) {
    try {
      const res = await fetch(origin, { signal: AbortSignal.timeout(5000) });
      if (res.status < 500) return origin;
    } catch {
      /* suivant */
    }
  }
  return candidates[0];
}
const ORIGIN = await probeOrigin();
if (!/:(3001)(\/|$)/.test(ORIGIN)) {
  console.error('[r025-lock] REFUS origin hors :3001 →', ORIGIN);
  process.exit(2);
}
console.log('[r025-lock] origin', ORIGIN);
const PASSWORD = 'R025Lock!99';
const CODES = { pin4: '1357', pin6: '135790', alphanumeric: 'R025ab' };
const CLICK_MS = 60_000;

const q = (extra = '') =>
  `${ORIGIN}/?atmosphereOrigin=keep${extra ? `&${extra.replace(/^&/, '')}` : ''}`;

const cases = [];
const note = (id, verdict, observed, extra = {}) => {
  const row = { id, verdict, observed, ...extra };
  cases.push(row);
  console.log('[r025-lock]', verdict, id, JSON.stringify(observed).slice(0, 220));
};

mkdirSync(dirname(PROOF), { recursive: true });
const userDataDir = mkdtempSync(join(tmpdir(), 'r028-lock-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1280, height: 800 },
  args: ['--disable-dev-shm-usage']
});
ctx.setDefaultTimeout(CLICK_MS);
const page = ctx.pages()[0] || (await ctx.newPage());
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
  window.__P8_RECIPE_ENABLE__ = true;
});

async function readLock() {
  return page.evaluate(() => {
    const el = document.querySelector('[data-testid="atmosphere-lab-root"]') || document.body;
    const key = Object.keys(el).find((k) => k.startsWith('__reactFiber') || k.startsWith('__reactContainer'));
    let f = el[key];
    const seen = new Set();
    while (f && !seen.has(f)) {
      seen.add(f);
      const v = f.memoizedProps?.value;
      if (v && typeof v.unlockWithCode === 'function') {
        return {
          found: true,
          isLocked: !!v.isLocked,
          mode: v.record?.mode || null,
          lockReady: !!(v.record?.codeHash && v.record?.salt && v.record?.mode && v.record.mode !== 'disabled'),
          lockoutRemainingMs: v.lockoutRemainingMs || 0,
          failedAttempts: v.record?.failedAttempts || 0,
          idleMinutes: v.record?.idleMinutes ?? null
        };
      }
      f = f.return || f.child;
    }
    return { found: false };
  });
}

async function configureLock(spec) {
  return page.evaluate(async (spec) => {
    const { generateSalt, hashPassword } = await import('/src/utils/authCrypto.js');
    const { saveAppLockRecord } = await import('/src/services/appLock/appLockStorage.js');
    const userId = window.__P8_AUTH__?.userId;
    if (!userId) return { ok: false, error: 'no-test-user' };
    if (!spec.mode || spec.mode === 'disabled') {
      await saveAppLockRecord({
        userId,
        mode: 'disabled',
        salt: null,
        codeHash: null,
        failedAttempts: 0,
        lockoutUntil: null,
        idleMinutes: null,
        lockOnBackground: false
      });
      return { ok: true, userId, mode: 'disabled' };
    }
    const salt = generateSalt(16);
    const codeHash = await hashPassword(spec.code, salt);
    await saveAppLockRecord({
      userId,
      mode: spec.mode,
      salt,
      codeHash,
      failedAttempts: 0,
      lockoutUntil: null,
      idleMinutes: spec.idleMinutes ?? null,
      lockOnBackground: !!spec.lockOnBackground
    });
    return { ok: true, userId, mode: spec.mode };
  }, spec);
}

async function gotoLab(extra = '') {
  const url = q(`atmosphereLab=1&atmosphereExperimentalLock=1${extra}`);
  console.log('[r025-lock] goto', url.slice(0, 120));
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 45_000 });
  await page.waitForFunction(() => window.__P8_AUTH__ && !window.__P8_AUTH__.loading, null, {
    timeout: 60_000
  });
}

async function openPin() {
  const btn = page.locator('[data-testid="atm-unlock-button"]').first();
  await btn.waitFor({ state: 'visible', timeout: 20_000 });
  await btn.click({ timeout: CLICK_MS });
  await page.locator('.atm-unlock-pin-input').waitFor({ state: 'visible', timeout: 12_000 });
}

async function waitReady(mode) {
  const t0 = Date.now();
  let state = null;
  while (Date.now() - t0 < 10_000) {
    state = await readLock();
    if (state.lockReady && state.mode === mode) return state;
    await page.waitForTimeout(250);
  }
  return state;
}

async function submitCode(code) {
  const input = page.locator('.atm-unlock-pin-input');
  if (await input.isDisabled().catch(() => false)) {
    const err = await page.locator('.atm-unlock-error').allTextContents().catch(() => []);
    return { errorText: err.join(' | '), dialog: true, disabled: true };
  }
  const meta = await input.evaluate((el) => ({
    maxLength: el.maxLength,
    valueLen: el.value.length
  }));
  await input.click();
  await input.fill('');
  await input.pressSequentially(code, { delay: 20 });
  const after = await input.evaluate((el) => el.value.length);
  await page.locator('.atm-unlock-pin-actions button', { hasText: 'Valider' }).click();
  await page.waitForTimeout(500);
  const err = await page.locator('.atm-unlock-error').allTextContents().catch(() => []);
  return {
    errorText: err.join(' | '),
    dialog: await page.locator('.atm-unlock-pin').isVisible().catch(() => false),
    meta,
    typedLen: after
  };
}

function leftLab(url) {
  return !String(url || '').includes('atmosphereLab=1');
}

try {
  await gotoLab();
  // register+login uniquement — pas de createUser IndexedDB direct
  const ident = await page.evaluate(async (password) => {
    const username = `r025_lk_${Date.now().toString(36)}`;
    const email = `${username}@r025.local`;
    const t0 = Date.now();
    while ((!window.__P8_AUTH__?.register || window.__P8_AUTH__.loading) && Date.now() - t0 < 30_000) {
      await new Promise((r) => setTimeout(r, 100));
    }
    if (!window.__P8_AUTH__?.register) {
      return { ok: false, error: 'no __P8_AUTH__.register', username };
    }
    const reg = await window.__P8_AUTH__.register({
      username,
      email,
      password,
      firstName: 'R025',
      lastName: 'Lock',
      emailVerifiedAtSignup: true
    });
    if (!reg?.success && !window.__P8_AUTH__?.isAuthenticated) {
      return { ok: false, error: reg?.error || 'register', username, via: 'register+login' };
    }
    const login = await window.__P8_AUTH__.login({ username, password, rememberMe: true });
    const auth = await import('/src/utils/serverAuthApi.js');
    return {
      ok: Boolean(login?.success || window.__P8_AUTH__?.isAuthenticated),
      error: login?.error || null,
      username,
      authMode: auth.getAuthMode(),
      via: 'register+login',
      createUserUsed: false
    };
  }, PASSWORD);
  note(ident.ok ? 'identity' : 'identity', ident.ok ? 'PASS' : 'FAIL', {
    username: ident.username || null,
    error: ident.error || null,
    authMode: ident.authMode || null,
    via: ident.via || null,
    createUserUsed: false
  }, ident.ok ? {} : { firstDivergence: ident.error || 'INVALID_CREDENTIALS / register+login' });
  if (!ident.ok) throw new Error(ident.error || 'login');

  await page.evaluate(() => {
    localStorage.setItem(
      'momentum.atmosphere.unlockAppearance.v1',
      JSON.stringify({ modelId: 'U02', pinPresentation: 'glass', legacyFidelity: false })
    );
    const K = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(K) || 'null');
    if (!pack?.scenes?.length) return;
    const sc = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    if (!sc.items.some((i) => i.type === 'unlockButton')) {
      sc.items.push({
        id: 'unlock-r025',
        type: 'unlockButton',
        variant: 'U02',
        visible: true,
        locked: false,
        zIndex: 60,
        anchor: { x: 'center', y: 'center' },
        x: 0.5,
        y: 0.85,
        w: 0.22,
        h: 0.08,
        minW: 0.08,
        minH: 0.06,
        maxW: 0.95,
        maxH: 0.9,
        rotation: 0,
        props: { modelId: 'U02', pinPresentation: 'glass' }
      });
    }
    localStorage.setItem(K, JSON.stringify(pack));
  });

  // no-code
  await configureLock({ mode: 'disabled' });
  await gotoLab();
  await page.locator('[data-testid="atm-unlock-button"]').first().click({ timeout: CLICK_MS });
  await page.waitForTimeout(2000);
  const afterNo = page.url();
  note('no-code', leftLab(afterNo) ? 'PASS' : 'FAIL', { after: afterNo, leftLab: leftLab(afterNo) });

  async function ensureAuth() {
    const t0 = Date.now();
    while (Date.now() - t0 < 60_000) {
      const st = await page.evaluate(async ({ username, password }) => {
        const t = Date.now();
        while ((!window.__P8_AUTH__?.login || window.__P8_AUTH__.loading) && Date.now() - t < 20_000) {
          await new Promise((r) => setTimeout(r, 100));
        }
        if (window.__P8_AUTH__?.userId && window.__P8_AUTH__?.isAuthenticated) {
          return { ok: true, reused: true, userId: window.__P8_AUTH__.userId };
        }
        if (!window.__P8_AUTH__?.login) return { ok: false, error: 'no-login' };
        const login = await window.__P8_AUTH__.login({ username, password, rememberMe: true });
        return {
          ok: Boolean(login?.success || window.__P8_AUTH__?.isAuthenticated),
          userId: window.__P8_AUTH__?.userId || null,
          error: login?.error || null
        };
      }, { username: ident.username, password: PASSWORD });
      if (st?.ok && st.userId) return st;
      await page.waitForTimeout(400);
    }
    return { ok: false, error: 'ensureAuth timeout' };
  }

  async function pinCase(mode) {
    await gotoLab();
    const authed = await ensureAuth();
    if (!authed?.ok) {
      note(mode, 'FAIL', authed, { firstDivergence: 'session perdue après sortie Lab — re-login isolé échoué' });
      return;
    }
    await page.waitForFunction(() => window.__P8_AUTH__?.userId, null, { timeout: 60_000 });
    const cfg = await configureLock({ mode, code: CODES[mode] });
    await gotoLab();
    const state = await waitReady(mode);
    if (!cfg.ok || !state.lockReady || state.mode !== mode) {
      note(mode, 'FAIL', { cfg, state }, { firstDivergence: 'code non hydraté après reload' });
      return;
    }
    await openPin();
    const expectedLen = mode === 'pin6' ? 6 : mode === 'pin4' ? 4 : null;
    const inputMeta = await page.locator('.atm-unlock-pin-input').evaluate((el) => ({
      maxLength: el.maxLength,
      modeAttr: el.closest('.atm-unlock-pin')?.getAttribute('data-mode')
    }));
    if (expectedLen && inputMeta.maxLength !== expectedLen) {
      note(mode, 'FAIL', { inputMeta, state }, {
        firstDivergence: `maxLength panneau=${inputMeta.maxLength}, attendu ${expectedLen} (mode UI ≠ record)`
      });
      return;
    }
    const bad = await submitCode(mode === 'pin6' ? '000000' : mode === 'alphanumeric' ? 'nope' : '0000');
    const badOk = /incorrect|invalide/i.test(bad.errorText);
    await page.waitForTimeout(300);
    const good = await submitCode(CODES[mode]);
    await page.waitForTimeout(3500);
    const url = page.url();
    const unlocked = leftLab(url);
    note(
      mode,
      badOk && unlocked ? 'PASS' : 'FAIL',
      {
        mode: state.mode,
        badError: bad.errorText,
        goodError: good.errorText,
        typedLen: good.typedLen,
        unlocked,
        url
      },
      badOk && unlocked
        ? {}
        : {
            firstDivergence: !badOk
              ? 'erreur de code absente'
              : 'bon code ne quitte pas l’écran de verrouillage'
          }
    );
  }

  await pinCase('pin4');
  await pinCase('pin6');
  await pinCase('alphanumeric');

  // error
  await gotoLab();
  await configureLock({ mode: 'pin4', code: CODES.pin4 });
  await gotoLab();
  await openPin();
  const err = await submitCode('9999');
  note('error', /incorrect/i.test(err.errorText) && err.dialog ? 'PASS' : 'FAIL', err);

  // lockout
  await configureLock({ mode: 'pin4', code: CODES.pin4 });
  await gotoLab();
  await waitReady('pin4');
  await openPin();
  let lockoutText = '';
  for (let i = 0; i < 5; i++) {
    const r = await submitCode('1111');
    lockoutText = r.errorText;
    if (r.disabled) break;
  }
  const st = await readLock();
  note(
    'lockout',
    /trop de tentatives|réessayez dans/i.test(lockoutText) || (st.lockoutRemainingMs || 0) > 0
      ? 'PASS'
      : 'FAIL',
    { errorText: lockoutText, lockoutRemainingMs: st.lockoutRemainingMs || 0 }
  );

  // recovery locale (mot de passe compte) — email = OPEN si proxy :8000
  await configureLock({ mode: 'pin4', code: CODES.pin4 });
  await gotoLab();
  await waitReady('pin4');
  await page.locator('[data-testid="atm-unlock-button"]').first().click({ timeout: CLICK_MS }).catch(() => {});
  await page.waitForTimeout(800);
  const forgot = page.locator('button', { hasText: 'Code oublié' });
  if (!(await forgot.isVisible().catch(() => false))) {
    note('recovery', 'FAIL', {
      error: 'bouton Code oublié absent',
      emailChannel: 'OPEN — proxy /api/app-lock → backend :8000 (non exécuté)'
    }, { firstDivergence: 'bouton Code oublié absent' });
  } else {
    await forgot.click();
    await page.locator('input[placeholder="Mot de passe de connexion"]').fill('mauvais-mot-de-passe');
    await page.locator('input[placeholder="••••"]').first().fill('2468');
    await page.locator('input[placeholder="Retaper le même PIN"]').fill('2468');
    await page.locator('button', { hasText: 'Réinitialiser et déverrouiller' }).click();
    await page.waitForTimeout(1500);
    const readRecErr = async () =>
      (await page.locator('p.text-red-300, .atm-unlock-error, [role="alert"]').allTextContents().catch(() => [])).join(' | ');
    const err1 = await readRecErr();
    const badPwd = /mot de passe du compte incorrect/i.test(err1)
      || (await page.locator('text=Mot de passe du compte incorrect').isVisible().catch(() => false));
    const noLocalPwd = /pas de mot de passe enregistré/i.test(err1);
    await page.locator('input[placeholder="Mot de passe de connexion"]').fill(PASSWORD);
    await page.locator('button', { hasText: 'Réinitialiser et déverrouiller' }).click();
    await page.waitForTimeout(2000);
    const err2 = await readRecErr();
    const afterRec = await readLock();
    const dialogGone = !(await page.locator('#lock-forgot-title').isVisible().catch(() => false));
    const emailChannel = 'OPEN — proxy /api/app-lock → backend :8000 (non exécuté, pas de PASS inventé)';
    const pass = badPwd && dialogGone && afterRec.mode === 'pin4' && !afterRec.isLocked;
    note(
      'recovery',
      pass ? 'PASS' : 'FAIL',
      {
        badPasswordRejected: badPwd,
        noLocalAccountPassword: noLocalPwd || /pas de mot de passe enregistré/i.test(err2),
        errAfterBad: err1.slice(0, 240),
        errAfterGood: err2.slice(0, 240),
        dialogGone,
        mode: afterRec.mode,
        isLocked: afterRec.isLocked,
        emailChannel
      },
      pass
        ? {}
        : {
            firstDivergence: noLocalPwd || /pas de mot de passe enregistré/i.test(err2)
              ? 'NO_ACCOUNT_PASSWORD — compte server sans passwordSalt/Hash locaux'
              : !badPwd
                ? 'rejet mauvais MDP non observé'
                : !dialogGone
                  ? 'dialog recovery toujours ouverte'
                  : 'état post-recovery inattendu'
          }
    );
  }

  // emergency avec code
  await gotoLab();
  await configureLock({ mode: 'pin4', code: CODES.pin4 });
  await gotoLab();
  await waitReady('pin4');
  const urlBeforeEm = page.url();
  await page.evaluate(() => document.querySelector('[data-testid="atm-unlock-emergency"]')?.click());
  await page.waitForTimeout(700);
  const pinVisible = await page.locator('.atm-unlock-pin').isVisible().catch(() => false);
  const stayed = page.url() === urlBeforeEm || page.url().includes('atmosphereLab=1');
  note('emergency-with-code', pinVisible && stayed ? 'PASS' : 'FAIL', { pinVisible, url: page.url() });

  // emergency sans code
  await gotoLab();
  await configureLock({ mode: 'disabled' });
  await gotoLab();
  await page.waitForTimeout(800);
  await page.evaluate(() => document.querySelector('[data-testid="atm-unlock-emergency"]')?.click());
  await page.waitForTimeout(1600);
  note('emergency-no-code', leftLab(page.url()) ? 'PASS' : 'FAIL', { url: page.url() });

  // privacy
  await gotoLab();
  await configureLock({ mode: 'pin4', code: CODES.pin4 });
  await gotoLab();
  const readyPrivacy = await waitReady('pin4');
  if (!readyPrivacy?.lockReady) {
    note('privacy', 'FAIL', { readyPrivacy }, { firstDivergence: 'code non hydraté avant lockNow' });
  } else {
    const privacy = await page.evaluate(async () => {
      sessionStorage.setItem('mi.assistant.sessionToken', 'r025-probe-not-a-secret');
      let lockedEvent = false;
      window.addEventListener('momentum:app-locked', () => {
        lockedEvent = true;
      });
      window.dispatchEvent(new CustomEvent('momentum:app-lock-request'));
      await new Promise((r) => setTimeout(r, 700));
      return {
        tokenCleared: !sessionStorage.getItem('mi.assistant.sessionToken'),
        epochSet: !!localStorage.getItem('mi.assistant.privacyEpoch'),
        lockedEvent
      };
    });
    const lockState = await readLock();
    note(
      'privacy',
      privacy.tokenCleared && privacy.epochSet && privacy.lockedEvent && lockState.isLocked
        ? 'PASS'
        : 'FAIL',
      { ...privacy, isLocked: lockState.isLocked, mode: lockState.mode }
    );
  }

  // auto-lock / expiry
  await configureLock({ mode: 'pin4', code: CODES.pin4, idleMinutes: 0.05 });
  await gotoLab();
  await page.waitForTimeout(9000);
  const expired = await readLock();
  note('auto-lock', expired.isLocked ? 'PASS' : 'FAIL', {
    isLocked: expired.isLocked,
    idleMinutes: expired.idleMinutes,
    note: 'idleMinutes 0.05 ≈ 3 s, contrôle périodique, sans pointeur'
  });

  // retour ancien écran (transversal) — bouton masqué sur home/auth/pricing
  await configureLock({ mode: 'disabled' });
  await page.goto(q('atmosphereTransversal=1'), { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForFunction(() => window.__P8_AUTH__ && !window.__P8_AUTH__.loading, null, {
    timeout: 30_000
  }).catch(() => {});
  await page.waitForTimeout(1500);
  await page.evaluate(async () => {
    localStorage.setItem('momentum.atmosphere.transversal', '1');
    window.dispatchEvent(new CustomEvent('momentum:atmosphere-flags'));
    const nav = await import('/src/context/NavigationContext.jsx');
    // home masque l’entry — forcer today (comme R024)
    for (let i = 0; i < 8; i++) {
      nav.setActiveTab('today');
      await new Promise((r) => setTimeout(r, 250));
      if (document.querySelector('[data-testid="atm-transversal-entry"]')) break;
    }
  });
  const entry = await page
    .waitForFunction(() => !!document.querySelector('[data-testid="atm-transversal-entry"]'), null, {
      timeout: CLICK_MS
    })
    .then(() => true)
    .catch(() => false);
  if (!entry) {
    const probe = await page.evaluate(() => ({
      url: location.href,
      hasButton: !!document.querySelector('[data-testid="atm-transversal-entry"]'),
      transversalLs: localStorage.getItem('momentum.atmosphere.transversal'),
      auth: window.__P8_AUTH__
        ? { isAuthenticated: window.__P8_AUTH__.isAuthenticated, loading: window.__P8_AUTH__.loading }
        : null
    }));
    note('return-previous-screen', 'FAIL', probe, {
      firstDivergence: 'bouton transversal absent après setActiveTab(today)'
    });
  } else {
    await page.evaluate(() => {
      const pad = document.createElement('div');
      pad.style.height = '1400px';
      document.body.appendChild(pad);
      window.scrollTo(0, 320);
    });
    const entryBtn = page.locator('[data-testid="atm-transversal-entry"]');
    try {
      await entryBtn.click({ timeout: 8000 });
    } catch {
      await entryBtn.click({ force: true, timeout: 5000 });
    }
    const labOpened = await page
      .waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: CLICK_MS })
      .then(() => true)
      .catch(() => false);
    if (!labOpened) {
      note('return-previous-screen', 'FAIL', { url: page.url() }, {
        firstDivergence: 'clic transversal sans Atmosphere Lab'
      });
    } else {
      await page.locator('[data-testid="atm-unlock-button"]').first().click({ timeout: CLICK_MS });
      await page.waitForTimeout(2200);
      const returned = await page.evaluate(() => ({
        url: location.href,
        applied: window.__ATM_RETURN_CONTEXT_APPLIED__ || window.__ATM_OVERLAY_PROOF__ || null,
        scrollY: window.scrollY
      }));
      const left = leftLab(returned.url);
      const restored =
        !!(returned.applied &&
          (Math.abs((returned.applied.scrollY || returned.applied?.closed?.scrollY || 0) - 320) < 80 ||
            Math.abs((returned.scrollY || 0) - 320) < 80));
      note(
        'return-previous-screen',
        left && restored ? 'PASS' : 'FAIL',
        returned,
        restored
          ? {}
          : {
              firstDivergence: left
                ? 'contexte (onglet / scroll) non restauré au retour'
                : 'pas de sortie du Lab'
            }
      );
    }
  }
} catch (e) {
  note('runner', 'FAIL', { error: String(e?.message || e).slice(0, 400) }, {
    firstDivergence: String(e?.message || e).slice(0, 240)
  });
} finally {
  await ctx.close().catch(() => {});
}

const passed = cases.filter((c) => c.verdict === 'PASS').length;
const failed = cases.filter((c) => c.verdict === 'FAIL').length;
const firstDivergence = cases.find((c) => c.verdict === 'FAIL') || null;
const payload = {
  mission: 'R028-APPLOCK',
  capturedAt: new Date().toISOString(),
  origin: ORIGIN,
  profile: 'chromium éphémère — identité via __P8_AUTH__.register+login uniquement',
  personalAccount: false,
  emailRecovery: 'OPEN — proxy /api/app-lock → backend :8000 (non exécuté, pas de PASS inventé)',
  passed,
  failed,
  firstDivergence: firstDivergence
    ? {
        id: firstDivergence.id,
        observed: firstDivergence.observed,
        firstDivergence: firstDivergence.firstDivergence || null
      }
    : null,
  cases
};
const body = JSON.stringify(payload, null, 2) + '\n';
writeFileSync(PROOF, body, 'utf8');
writeFileSync(PROOF_ALIAS, body, 'utf8');
console.log(JSON.stringify({ wrote: PROOF, alias: PROOF_ALIAS, passed, failed }));
