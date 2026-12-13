/**
 * R024 — matrice App Lock sur identité de test (profil Chromium éphémère).
 * Aucun compte personnel. La récupération e-mail n'est pas appelée (proxy Vite → :8000).
 * Usage : node scripts/atmosphere/r024_applock_matrix.mjs
 * Prérequis : Vite dev sur :3001 (source courante).
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof/r024_applock_matrix.json');
const ORIGIN = process.env.R024_ORIGIN || 'http://127.0.0.1:3010';
const q = (extra = '') =>
  `${ORIGIN}/?atmosphereOrigin=keep${extra ? `&${extra.replace(/^&/, '')}` : ''}`;
const KEEP = 'atmosphereOrigin=keep';
const PASSWORD = 'R024Lock!99';
const CODES = { pin4: '1357', pin6: '135790', alphanumeric: 'R024ab' };

const cases = [];
const note = (id, verdict, observed, extra = {}) => {
  const row = { id, verdict, observed, ...extra };
  cases.push(row);
  console.log('[lock]', verdict, id, JSON.stringify(observed).slice(0, 220));
};

mkdirSync(dirname(PROOF), { recursive: true });
const userDataDir = mkdtempSync(join(tmpdir(), 'r024-lock-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1280, height: 800 },
  args: ['--disable-dev-shm-usage']
});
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
  await page.goto(q(`atmosphereLab=1&atmosphereExperimentalLock=1${extra}`), {
    waitUntil: 'domcontentloaded',
    timeout: 180000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90000 });
  await page.waitForFunction(() => window.__P8_AUTH__ && !window.__P8_AUTH__.loading, null, { timeout: 20000 });
}

async function openPin() {
  const btn = page.locator('[data-testid="atm-unlock-button"]').first();
  await btn.waitFor({ state: 'visible', timeout: 15000 });
  await btn.click();
  await page.locator('.atm-unlock-pin-input').waitFor({ state: 'visible', timeout: 8000 });
}

async function waitReady(mode) {
  const t0 = Date.now();
  let state = null;
  while (Date.now() - t0 < 8000) {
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
  await input.fill('');
  await input.fill(code);
  await page.locator('.atm-unlock-pin-actions button', { hasText: 'Valider' }).click();
  await page.waitForTimeout(450);
  const err = await page.locator('.atm-unlock-error').allTextContents().catch(() => []);
  return { errorText: err.join(' | '), dialog: await page.locator('.atm-unlock-pin').isVisible().catch(() => false) };
}

try {
  await gotoLab();
  const ident = await page.evaluate(async (password) => {
    const { generateSalt, hashPassword } = await import('/src/utils/authCrypto.js');
    const { createUser } = await import('/src/utils/authIndexedDB.js');
    const username = `r024_${Date.now().toString(36)}`;
    const salt = generateSalt(16);
    const passwordHash = await hashPassword(password, salt);
    const now = new Date().toISOString();
    const created = await createUser({
      id: crypto.randomUUID(),
      username,
      firstName: 'R024',
      lastName: 'Lock',
      email: `${username}@r024.local`,
      emailVerified: true,
      passwordSalt: salt,
      passwordHash,
      avatarId: null,
      createdAt: now,
      updatedAt: now
    });
    if (!created.success) return { ok: false, error: created.error };
    const t0 = Date.now();
    while (window.__P8_AUTH__.loading && Date.now() - t0 < 20000) await new Promise((r) => setTimeout(r, 100));
    const auth = await import('/src/utils/serverAuthApi.js');
    const res = await window.__P8_AUTH__.login({ username, password, rememberMe: true });
    return { ok: !!res?.success, error: res?.error, username, authMode: auth.getAuthMode() };
  }, PASSWORD);
  note('identity', ident.ok ? 'PASS' : 'FAIL', {
    username: ident.username || null,
    error: ident.error || null,
    authMode: ident.authMode || null
  });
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
        id: 'unlock-r024',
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
  const before = page.url();
  await page.locator('[data-testid="atm-unlock-button"]').first().click();
  await page.waitForTimeout(1800);
  const after = page.url();
  const leftLab = !after.includes('atmosphereLab=1');
  note('no-code', leftLab ? 'PASS' : 'FAIL', { before: before.includes('atmosphereLab'), after, leftLab });

  async function pinCase(mode) {
    await page.goto(q('atmosphereLab=1&atmosphereExperimentalLock=1'), { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 40000 });
    await page.waitForFunction(() => window.__P8_AUTH__?.userId, null, { timeout: 20000 });
    const cfg = await configureLock({ mode, code: CODES[mode] });
    await gotoLab();
    const state = await waitReady(mode);
    if (!cfg.ok || !state.lockReady || state.mode !== mode) {
      note(mode, 'FAIL', { cfg, state }, { firstDivergence: 'code non hydraté après reload' });
      return;
    }
    await openPin();
    const bad = await submitCode(mode === 'pin6' ? '000000' : mode === 'alphanumeric' ? 'nope' : '0000');
    const badOk = /incorrect|invalide/i.test(bad.errorText);
    await submitCode(CODES[mode]);
    await page.waitForTimeout(4000);
    const url = page.url();
    const unlocked = !url.includes('atmosphereExperimentalLock=1') || !url.includes('atmosphereLab=1');
    note(mode, badOk && unlocked ? 'PASS' : 'FAIL', {
      mode: state.mode,
      badError: bad.errorText,
      unlocked,
      url
    }, badOk ? {} : { firstDivergence: 'erreur de code absente' });
    if (!(badOk && unlocked) && badOk && !unlocked) {
      cases[cases.length - 1].firstDivergence = 'bon code ne quitte pas l’écran de verrouillage';
    }
  }

  await pinCase('pin4');
  await pinCase('pin6');
  await pinCase('alphanumeric');

  // error already covered inside pin cases; dedicated wrong-code while staying on dialog
  await page.goto(q('atmosphereLab=1&atmosphereExperimentalLock=1'), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]');
  await configureLock({ mode: 'pin4', code: CODES.pin4 });
  await gotoLab();
  await openPin();
  const err = await submitCode('9999');
  note('error', /incorrect/i.test(err.errorText) && err.dialog ? 'PASS' : 'FAIL', err);

  // lockout : 5 échecs sur un code fraîchement posé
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
  const lockedOut = /trop de tentatives|réessayez dans/i.test(lockoutText);
  const st = await readLock();
  note('lockout', lockedOut || (st.lockoutRemainingMs || 0) > 0 ? 'PASS' : 'FAIL', {
    errorText: lockoutText,
    lockoutRemainingMs: st.lockoutRemainingMs || 0
  });

  // recovery locale (mot de passe du compte de test) — pas d'e-mail
  const forgot = page.locator('button', { hasText: 'Code oublié' });
  if (await forgot.isVisible().catch(() => false)) await forgot.click();
  else note('recovery', 'FAIL', { error: 'bouton Code oublié absent' });
  if (cases.at(-1)?.id !== 'recovery') {
    await page.locator('input[placeholder="Mot de passe de connexion"]').fill('mauvais-mot-de-passe');
    await page.locator('input[placeholder="••••"]').first().fill('2468');
    await page.locator('input[placeholder="Retaper le même PIN"]').fill('2468');
    await page.locator('button', { hasText: 'Réinitialiser et déverrouiller' }).click();
    await page.waitForTimeout(500);
    const badPwd = await page.locator('text=Mot de passe du compte incorrect').isVisible().catch(() => false);
    await page.locator('input[placeholder="Mot de passe de connexion"]').fill(PASSWORD);
    await page.locator('button', { hasText: 'Réinitialiser et déverrouiller' }).click();
    await page.waitForTimeout(800);
    const afterRec = await readLock();
    const dialogGone = !(await page.locator('#lock-forgot-title').isVisible().catch(() => false));
    note('recovery', badPwd && dialogGone && afterRec.mode === 'pin4' && !afterRec.isLocked ? 'PASS' : 'FAIL', {
      badPasswordRejected: badPwd,
      dialogGone,
      mode: afterRec.mode,
      isLocked: afterRec.isLocked,
      emailChannel: 'non exécuté — /api/app-lock proxy vers le backend :8000'
    });
  }

  // emergency avec code : PIN, pas de contournement
  await gotoLab();
  await configureLock({ mode: 'pin4', code: CODES.pin4 });
  await gotoLab();
  await waitReady('pin4');
  const urlBeforeEm = page.url();
  await page.evaluate(() => document.querySelector('[data-testid="atm-unlock-emergency"]')?.click());
  await page.waitForTimeout(600);
  const pinVisible = await page.locator('.atm-unlock-pin').isVisible().catch(() => false);
  const stayed = page.url() === urlBeforeEm || page.url().includes('atmosphereLab=1');
  note('emergency-with-code', pinVisible && stayed ? 'PASS' : 'FAIL', { pinVisible, url: page.url() });

  // emergency sans code : quitte le lab
  await gotoLab();
  await configureLock({ mode: 'disabled' });
  await gotoLab();
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="atmosphere-lab-root"]');
    const key = el && Object.keys(el).find((k) => k.startsWith('__reactFiber'));
    let f = el && el[key];
    const seen = new Set();
    while (f && !seen.has(f)) {
      seen.add(f);
      const v = f.memoizedProps?.value;
      if (v && typeof v.unlockWithCode === 'function') return v.record?.mode === 'disabled' || !v.record?.codeHash;
      f = f.return;
    }
    return false;
  }, null, { timeout: 8000 }).catch(() => {});
  await page.evaluate(() => document.querySelector('[data-testid="atm-unlock-emergency"]')?.click());
  await page.waitForTimeout(1500);
  const emLeft = !page.url().includes('atmosphereLab=1');
  note('emergency-no-code', emLeft ? 'PASS' : 'FAIL', { url: page.url() });

  // privacy — le pont auth n'existe qu'une fois le Lab remonté
  await gotoLab();
  const cfgPrivacy = await configureLock({ mode: 'pin4', code: CODES.pin4 });
  await gotoLab();
  const readyPrivacy = await waitReady('pin4');
  if (!readyPrivacy?.lockReady) {
    note('privacy', 'FAIL', { cfgPrivacy, readyPrivacy }, {
      firstDivergence: 'code non hydraté avant lockNow'
    });
  } else {
  const privacy = await page.evaluate(async () => {
    sessionStorage.setItem('mi.assistant.sessionToken', 'r024-probe-not-a-secret');
    let lockedEvent = false;
    window.addEventListener('momentum:app-locked', () => {
      lockedEvent = true;
    });
    window.dispatchEvent(new CustomEvent('momentum:app-lock-request'));
    await new Promise((r) => setTimeout(r, 600));
    return {
      tokenCleared: !sessionStorage.getItem('mi.assistant.sessionToken'),
      epochSet: !!localStorage.getItem('mi.assistant.privacyEpoch'),
      lockedEvent
    };
  });
  const lockState = await readLock();
  note(
    'privacy',
    privacy.tokenCleared && privacy.epochSet && privacy.lockedEvent && lockState.isLocked ? 'PASS' : 'FAIL',
    { ...privacy, isLocked: lockState.isLocked, mode: lockState.mode }
  );
  }

  // expiry (idle) — idleMinutes fractionnaire, aucune interaction
  await configureLock({ mode: 'pin4', code: CODES.pin4, idleMinutes: 0.05 });
  await gotoLab();
  await page.waitForTimeout(9000);
  const expired = await readLock();
  note('expiry', expired.isLocked ? 'PASS' : 'FAIL', {
    isLocked: expired.isLocked,
    idleMinutes: expired.idleMinutes,
    note: 'idleMinutes 0.05 ≈ 3 s, contrôle toutes les 4 s, sans pointeur'
  });

  // retour : le bouton est masqué sur l'onglet home — ouvrir « today » d'abord
  await configureLock({ mode: 'disabled' });
  await page.goto(q('atmosphereTransversal=1'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(1500);
  await page.evaluate(async () => {
    const nav = await import('/src/context/NavigationContext.jsx');
    nav.setActiveTab('today');
  });
  const entry = await page
    .waitForFunction(() => !!document.querySelector('[data-testid="atm-transversal-entry"]'), null, { timeout: 20000 })
    .then(() => true)
    .catch(() => false);
  if (!entry) {
    const probe = await page.evaluate(() => ({
      url: location.href,
      hasButton: !!document.querySelector('[data-testid="atm-transversal-entry"]')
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
    await page.evaluate(() => document.querySelector('[data-testid="atm-transversal-entry"]')?.click());
    const labOpened = await page
      .waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90000 })
      .then(() => true)
      .catch(() => false);
    if (!labOpened) {
      note('return-previous-screen', 'FAIL', { url: page.url() }, {
        firstDivergence: 'clic transversal sans Atmosphere Lab'
      });
    } else {
    await page.locator('[data-testid="atm-unlock-button"]').first().click();
    await page.waitForTimeout(2000);
    const returned = await page.evaluate(() => ({
      url: location.href,
      applied: window.__ATM_RETURN_CONTEXT_APPLIED__ || null,
      scrollY: window.scrollY
    }));
    const leftLab = !returned.url.includes('atmosphereLab=1');
    const restored = !!(returned.applied && Math.abs((returned.applied.scrollY || 0) - 320) < 80);
    note('return-previous-screen', leftLab && restored ? 'PASS' : 'FAIL', returned, restored ? {} : {
      firstDivergence: leftLab
        ? 'contexte (onglet / scroll) non restauré au retour'
        : 'pas de sortie du Lab'
    });
    }
  }
} catch (e) {
  note('runner', 'FAIL', { error: String(e?.message || e).slice(0, 400) }, { firstDivergence: String(e?.message || e).slice(0, 240) });
} finally {
  await ctx.close().catch(() => {});
}

const passed = cases.filter((c) => c.verdict === 'PASS').length;
const failed = cases.filter((c) => c.verdict === 'FAIL').length;
const firstDivergence = cases.find((c) => c.verdict === 'FAIL') || null;
const payload = {
  mission: 'R024-APPLOCK',
  capturedAt: new Date().toISOString(),
  origin: ORIGIN,
  profile: 'chromium ephemeral temp — identité de test créée dans ce profil uniquement',
  personalAccount: false,
  emailRecovery: 'non exécuté (proxy /api/app-lock → backend personnel :8000)',
  passed,
  failed,
  firstDivergence: firstDivergence
    ? { id: firstDivergence.id, observed: firstDivergence.observed, firstDivergence: firstDivergence.firstDivergence || null }
    : null,
  cases
};
writeFileSync(PROOF, JSON.stringify(payload, null, 2), 'utf8');
console.log(JSON.stringify({ wrote: PROOF, passed, failed }));
