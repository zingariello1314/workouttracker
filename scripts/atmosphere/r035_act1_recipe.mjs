/**
 * R035-ACT.1 — recette isolée depuis l’entrée réelle Momentum.
 * Compte isolé uniquement. Aucune mutation du compte personnel.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R035_ACT1_ORIGIN || 'http://localhost:3001';
const PASSWORD = 'R035Act1!Lock';
const PIN4 = '2468';
const PIN6 = '246810';
const TEXT = 'MomentumOK';
const PERSONAL = '87d06f9f5405a80352af928b7414a1e6';
mkdirSync(PROOF, { recursive: true });

const report = {
  mission: 'R035-ACT.1',
  origin: ORIGIN,
  personalAccount: false,
  isolatedServerAccount: true,
  labUsed: false,
  checks: [],
  shots: [],
  modes: {},
  ok: false
};
const check = (id, ok, detail = {}) => {
  report.checks.push({ id, ok: Boolean(ok), ...detail });
  return Boolean(ok);
};

const userDataDir = mkdtempSync(join(tmpdir(), 'r035-act1-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  channel: 'chrome',
  headless: true,
  viewport: { width: 1440, height: 900 },
  args: ['--disable-dev-shm-usage']
});
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
  window.__P8_RECIPE_ENABLE__ = true;
});
const page = ctx.pages()[0] || (await ctx.newPage());
page.on('dialog', (dialog) => dialog.accept().catch(() => {}));

async function shot(name) {
  const path = join(PROOF, `r035_act1_${name}.png`);
  await page.screenshot({ path, fullPage: false });
  report.shots.push(path);
}

async function waitAuthBridge() {
  await page.waitForFunction(() => window.__P8_AUTH__ && !window.__P8_AUTH__.loading, null, {
    timeout: 45_000
  });
}

async function registerIsolated() {
  return page.evaluate(async (password) => {
    const username = `r035_act1_${Date.now().toString(36)}`;
    const email = `${username}@r035.local`;
    const t0 = Date.now();
    while ((!window.__P8_AUTH__?.register || window.__P8_AUTH__.loading) && Date.now() - t0 < 30_000) {
      await new Promise((r) => setTimeout(r, 120));
    }
    if (!window.__P8_AUTH__?.register) return { ok: false, error: 'no_register' };
    await window.__P8_AUTH__.register({
      username,
      email,
      password,
      firstName: 'R035',
      lastName: 'Act1',
      emailVerifiedAtSignup: true
    });
    if (!window.__P8_AUTH__?.isAuthenticated) {
      await window.__P8_AUTH__.login?.({ username, password });
    }
    return {
      ok: Boolean(window.__P8_AUTH__?.isAuthenticated),
      username,
      userId: window.__P8_AUTH__?.userId || null
    };
  }, PASSWORD);
}

async function prefsOf(userId) {
  return page.evaluate((id) => {
    const raw = JSON.parse(localStorage.getItem('momentum.atmosphere.lockScreen.v1') || 'null');
    return raw?.byUser?.[id] || null;
  }, userId);
}

async function packOf(userId) {
  return page.evaluate((id) => {
    const raw = localStorage.getItem(`momentum.atmosphere.scenes.v3.user.${id}`);
    try {
      return JSON.parse(raw || 'null');
    } catch {
      return null;
    }
  }, userId);
}

async function waitLockReady() {
  await page.waitForSelector('[data-testid="atmosphere-production-lock"]', { timeout: 60_000 });
  await page
    .waitForSelector(
      '[data-testid="atmosphere-lab-root"][data-production-surface="lock"], [data-testid="atm-production-fallback-pin"]',
      { timeout: 45_000 }
    )
    .catch(() => {});
  await page.waitForTimeout(400);
}

async function dismissWelcome() {
  if (await page.locator('[data-testid="atmosphere-production-lock"]').count()) return;
  const atmWelcome = page.locator('[data-testid="atmosphere-production-welcome"]');
  if (await atmWelcome.count()) {
    await page
      .waitForSelector(
        '[data-testid="atm-production-welcome-continue"], [data-testid="atmosphere-production-welcome"] [data-testid="atm-unlock-button"]',
        { timeout: 30_000 }
      )
      .catch(() => {});
    const cont = page.locator('[data-testid="atm-production-welcome-continue"]');
    const unlock = page.locator('[data-testid="atm-unlock-button"]').first();
    if (await cont.count()) await cont.click({ timeout: 8_000 }).catch(() => {});
    else if (await unlock.count()) await unlock.click({ force: true }).catch(() => {});
    await page.waitForTimeout(700);
    return;
  }
  const btn = page.getByRole('button', { name: /Déverrouillez l'app/i }).first();
  if (await btn.count()) {
    await btn.click({ timeout: 8_000 }).catch(() => {});
    await page.waitForTimeout(800);
  }
}

async function unlockWithoutCode() {
  await page
    .waitForSelector(
      '[data-testid="atm-production-unlock-without-code"], [data-testid="atm-unlock-button"]',
      { timeout: 20_000 }
    )
    .catch(() => {});
  const fallback = page.locator('[data-testid="atm-production-unlock-without-code"]');
  if (await fallback.count()) {
    await fallback.click({ timeout: 8_000 });
  } else {
    const unlock = page.locator('[data-testid="atm-unlock-button"]').first();
    if (await unlock.count()) await unlock.click({ force: true }).catch(() => {});
  }
  await page.waitForTimeout(700);
}

async function unlockWithPin(code) {
  const fallbackHost = page.locator('[data-testid="atm-production-fallback-pin"]');
  if (await fallbackHost.count()) {
    for (const digit of String(code)) await page.keyboard.press(digit);
    const unlockBtn = fallbackHost.getByRole('button', { name: 'Déverrouiller' });
    if (await unlockBtn.count()) await unlockBtn.click({ force: true }).catch(() => {});
  } else {
    for (const digit of String(code)) await page.keyboard.press(digit);
    const unlockBtn = page.getByRole('button', { name: 'Déverrouiller' });
    if (await unlockBtn.count()) await unlockBtn.first().click({ force: true }).catch(() => {});
  }
  await page.waitForTimeout(800);
}

async function unlockWithText(code) {
  await page.waitForSelector('#app-lock-alpha-panel, input[type="password"]', { timeout: 15_000 }).catch(() => {});
  const input = page.locator('#app-lock-alpha-panel, [data-testid="atmosphere-production-lock"] input[type="password"], [data-testid="atm-production-fallback-pin"] input[type="password"]').first();
  if (await input.count()) {
    await input.fill(code);
    const unlockBtn = page.getByRole('button', { name: 'Déverrouiller' });
    if (await unlockBtn.count()) await unlockBtn.first().click({ force: true }).catch(() => {});
  }
  await page.waitForTimeout(800);
}

async function unlockIfLocked(secret = null, kind = 'pin') {
  if (!(await page.locator('[data-testid="atmosphere-production-lock"]').count())) return;
  await waitLockReady();
  const badge = await page.locator('[data-testid="atm-unsecured-badge"]').count();
  if (badge) await unlockWithoutCode();
  else if (secret && kind === 'text') await unlockWithText(secret);
  else if (secret) await unlockWithPin(secret);
}

async function gotoSettingsLock(secret = null, kind = 'pin') {
  await unlockIfLocked(secret, kind);
  await dismissWelcome();
  await unlockIfLocked(secret, kind);
  const settingsTab = page.getByRole('button', { name: /paramètres/i });
  if (await settingsTab.count()) await settingsTab.first().click({ timeout: 15_000 });
  else {
    await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('button')];
      buttons.find((b) => /paramètres/i.test(b.textContent || ''))?.click();
    });
  }
  await page.waitForSelector('#settings-verrou', { timeout: 25_000 });
  await page.locator('#settings-verrou').scrollIntoViewIfNeeded();
}

async function lockApp() {
  const lockBtn = page.getByRole('button', { name: "Verrouiller l'application", exact: true });
  const lockBtnNow = page.getByRole('button', { name: "Verrouiller l'application maintenant" });
  if (await lockBtn.count()) await lockBtn.first().click();
  else if (await lockBtnNow.count()) await lockBtnNow.first().click();
  else await page.evaluate(() => window.dispatchEvent(new Event('momentum:app-lock-request')));
  await waitLockReady();
}

async function configurePin4() {
  await page.getByText('PIN — 4 chiffres').click();
  const inputs = page.locator('#settings-verrou input[type="password"]');
  await inputs.nth(0).fill(PIN4);
  await inputs.nth(1).fill(PIN4);
  await page.getByRole('button', { name: 'Enregistrer le code' }).click();
  await page.waitForTimeout(900);
}

async function configurePin6() {
  await page.getByText('PIN — 6 chiffres').click();
  const inputs = page.locator('#settings-verrou input[type="password"]');
  await inputs.nth(0).fill(PIN6);
  await inputs.nth(1).fill(PIN6);
  await page.getByRole('button', { name: 'Enregistrer le code' }).click();
  await page.waitForTimeout(900);
}

async function configureText() {
  await page.getByText('Code texte (clavier physique ou visuel, 4 à 64 caractères)').click();
  const inputs = page.locator('#settings-verrou input[type="password"]');
  await inputs.nth(0).fill(TEXT);
  await inputs.nth(1).fill(TEXT);
  await page.getByRole('button', { name: 'Enregistrer le code' }).click();
  await page.waitForTimeout(900);
}

try {
  await page.goto(`${ORIGIN}/`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  check('ACT1-35-no-lab', !page.url().includes('atmosphereLab=1'), { url: page.url() });
  await waitAuthBridge();
  const ident = await registerIsolated();
  check('isolated_account', ident.ok && ident.userId && ident.userId !== PERSONAL, ident);
  if (!ident.ok) throw new Error('auth_failed');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitAuthBridge();
  await page.waitForTimeout(800);
  await dismissWelcome();
  await gotoSettingsLock();
  await shot('01_settings');

  const pinFormOnSelect = await page.locator('[data-testid="atm-lock-optional-pin"]').count();
  await page.locator('[data-testid="atm-lock-choice-atmosphere"]').click();
  await page.waitForTimeout(400);
  let prefs = await prefsOf(ident.userId);
  check('MODE-01', prefs?.screen === 'atmosphere' && pinFormOnSelect > 0, { prefs, pinFormOnSelect });
  check('ACT1-03', prefs?.screen === 'atmosphere');

  await page.locator('[data-testid="atm-loading-choice-atmosphere"]').click();
  await page.locator('[data-testid="atm-welcome-choice-atmosphere"]').click();
  await page.waitForTimeout(300);
  prefs = await prefsOf(ident.userId);
  check('MODE-10-select', prefs?.loading === 'atmosphere', { prefs });
  check('MODE-12-select', prefs?.welcome === 'atmosphere', { prefs });

  const packBefore = await packOf(ident.userId);
  await lockApp();
  const lockVisible = (await page.locator('[data-testid="atmosphere-production-lock"]').count()) > 0;
  const pinPanel = await page.locator('[data-testid="atmosphere-production-lock"] input[type="password"]').count();
  check('MODE-02', lockVisible, { lockVisible });
  check('MODE-04', (await page.locator('[data-testid="atm-unsecured-badge"]').count()) > 0);
  check('no-pin-form-without-code', pinPanel === 0, { pinPanel });
  const modeAttr = await page.evaluate(() => document.documentElement.dataset.atmMode || null);
  check('runtime-unsecured', modeAttr === 'immersive-unsecured', { modeAttr });
  await shot('02_immersive_unsecured');
  await unlockWithoutCode();
  await page.waitForSelector('[data-testid="atmosphere-production-lock"]', { state: 'detached', timeout: 12_000 }).catch(() => {});
  check('MODE-03', (await page.locator('[data-testid="atmosphere-production-lock"]').count()) === 0);
  await dismissWelcome();

  await page.evaluate(() => sessionStorage.removeItem('momentum.atmosphere.productionLoadingShown'));
  const loadingWait = page
    .waitForSelector(
      '[data-testid="atmosphere-production-loading"], [data-testid="atmosphere-production-loading-boot"]',
      { timeout: 20_000 }
    )
    .then(() => true)
    .catch(() => false);
  await Promise.all([loadingWait, page.reload({ waitUntil: 'domcontentloaded' })]);
  const loadingSeen =
    (await loadingWait) ||
    (await page.evaluate(() => Boolean(sessionStorage.getItem('momentum.atmosphere.productionLoadingShown'))));
  check('MODE-10', loadingSeen, { loadingSeen });
  check('ACT1-18', loadingSeen);
  await waitAuthBridge();
  await page.waitForTimeout(600);
  await page
    .waitForSelector('[data-testid="atmosphere-production-welcome"]', { timeout: 20_000 })
    .catch(() => {});
  const welcomeSeen = (await page.locator('[data-testid="atmosphere-production-welcome"]').count()) > 0;
  check('MODE-12', welcomeSeen, { welcomeSeen });
  check('ACT1-20', welcomeSeen);
  await page
    .waitForSelector(
      '[data-testid="atmosphere-production-welcome"] [data-testid="atmosphere-lab-root"], [data-testid="atm-production-welcome-continue"]',
      { timeout: 30_000 }
    )
    .catch(() => {});
  await shot('03_welcome');
  await dismissWelcome();
  if (await page.locator('[data-testid="atmosphere-production-lock"]').count()) {
    await unlockWithoutCode();
  }

  prefs = await prefsOf(ident.userId);
  check('MODE-16', prefs?.screen === 'atmosphere' && prefs?.loading === 'atmosphere' && prefs?.welcome === 'atmosphere', {
    prefs
  });

  await gotoSettingsLock();
  await configurePin4();
  await page.locator('[data-testid="atm-lock-choice-atmosphere"]').click();
  await lockApp();
  check('MODE-05', (await page.locator('[data-testid="atmosphere-production-lock"]').count()) > 0);
  const modeSecure = await page.evaluate(() => document.documentElement.dataset.atmMode || null);
  check('runtime-secure', modeSecure === 'secure-lock', { modeSecure });
  await unlockWithPin('0000');
  check('ACT1-15', (await page.locator('[data-testid="atmosphere-production-lock"]').count()) > 0);
  await unlockWithoutCode();
  check('MODE-08', (await page.locator('[data-testid="atmosphere-production-lock"]').count()) > 0);
  await shot('04_secure_lock');
  const overlayCovers = await page.evaluate(() => {
    const lock = document.querySelector('[data-testid="atmosphere-production-lock"]');
    if (!lock) return false;
    const top = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
    return Boolean(top && (lock === top || lock.contains(top)));
  });
  check('MODE-19', overlayCovers, { overlayCovers });
  await unlockWithPin(PIN4);
  await page.waitForSelector('[data-testid="atmosphere-production-lock"]', { state: 'detached', timeout: 12_000 }).catch(() => {});
  check('MODE-05-unlock', (await page.locator('[data-testid="atmosphere-production-lock"]').count()) === 0);
  await dismissWelcome();
  await lockApp();
  await unlockWithPin('0000');

  const loadingPinWait = page
    .waitForSelector(
      '[data-testid="atmosphere-production-loading"], [data-testid="atmosphere-production-loading-boot"]',
      { timeout: 20_000 }
    )
    .then(() => true)
    .catch(() => false);
  await page.evaluate(() => sessionStorage.removeItem('momentum.atmosphere.productionLoadingShown'));
  await Promise.all([loadingPinWait, page.reload({ waitUntil: 'domcontentloaded' })]);
  const loadingWithPin =
    (await loadingPinWait) ||
    (await page.evaluate(() => Boolean(sessionStorage.getItem('momentum.atmosphere.productionLoadingShown'))));
  check('MODE-11', loadingWithPin, { loadingWithPin });
  await waitAuthBridge();
  await waitLockReady().catch(() => {});
  check('ACT1-21-lock-after-reload', (await page.locator('[data-testid="atmosphere-production-lock"]').count()) > 0);
  await unlockWithPin(PIN4);
  await page
    .waitForSelector('[data-testid="atmosphere-production-welcome"]', { timeout: 15_000 })
    .catch(() => {});
  const welcomeWithPin = (await page.locator('[data-testid="atmosphere-production-welcome"]').count()) > 0;
  check('MODE-13', welcomeWithPin, { welcomeWithPin });
  await dismissWelcome();

  await gotoSettingsLock(PIN4);
  await configurePin6();
  await lockApp();
  check('MODE-06', (await page.locator('[data-testid="atmosphere-production-lock"]').count()) > 0);
  await unlockWithPin(PIN6);
  await page.waitForTimeout(600);
  check('MODE-06-unlock', (await page.locator('[data-testid="atmosphere-production-lock"]').count()) === 0);
  await dismissWelcome();

  await gotoSettingsLock(PIN6);
  await configureText();
  await lockApp();
  check('MODE-07', (await page.locator('[data-testid="atmosphere-production-lock"]').count()) > 0);
  await unlockWithText(TEXT);
  await page.waitForSelector('[data-testid="atmosphere-production-lock"]', { state: 'detached', timeout: 12_000 }).catch(() => {});
  check('MODE-07-unlock', (await page.locator('[data-testid="atmosphere-production-lock"]').count()) === 0);
  await dismissWelcome();

  await gotoSettingsLock(TEXT, 'text');
  await page.getByRole('button', { name: 'Tout désactiver (supprimer le code)' }).click();
  await page.waitForTimeout(800);
  prefs = await prefsOf(ident.userId);
  check('MODE-09', prefs?.screen === 'atmosphere', { prefs });
  await lockApp();
  check('MODE-09-unsecured-again', (await page.locator('[data-testid="atm-unsecured-badge"]').count()) > 0);
  await unlockWithoutCode();
  await dismissWelcome();

  await gotoSettingsLock();
  const scenes = (await packOf(ident.userId))?.scenes || [];
  check('MODE-14', scenes.length >= 1, { sceneCount: scenes.length, active: packBefore?.activeSceneId });
  await page.locator('[data-testid="atm-scene-policy-distinct"]').click();
  await page.waitForTimeout(300);
  prefs = await prefsOf(ident.userId);
  check('MODE-15', prefs?.scenePolicy === 'distinct', { prefs });
  await page.locator('[data-testid="atm-scene-policy-shared"]').click();

  await page.locator('[data-testid="atm-lock-choice-historical"]').click();
  await page.locator('[data-testid="atm-loading-choice-historical"]').click();
  await page.locator('[data-testid="atm-welcome-choice-historical"]').click();
  await page.waitForTimeout(400);
  prefs = await prefsOf(ident.userId);
  const uiHistorical = await page.evaluate(() => ({
    lock: document.querySelector('[data-testid="atm-lock-choice-historical"]')?.getAttribute('aria-pressed'),
    loading: document.querySelector('[data-testid="atm-loading-choice-historical"]')?.getAttribute('aria-pressed'),
    welcome: document.querySelector('[data-testid="atm-welcome-choice-historical"]')?.getAttribute('aria-pressed')
  }));
  check('MODE-17', prefs?.screen === 'historical' && prefs?.loading === 'historical' && prefs?.welcome === 'historical', {
    prefs
  });
  check('MODE-17-ui', uiHistorical.lock === 'true' && uiHistorical.loading === 'true' && uiHistorical.welcome === 'true', {
    uiHistorical
  });
  check('ACT1-28', prefs?.screen === 'historical');

  const packAfter = await packOf(ident.userId);
  const sameIds =
    JSON.stringify((packBefore?.scenes || []).map((s) => s.id)) ===
    JSON.stringify((packAfter?.scenes || []).map((s) => s.id));
  check('MODE-18', sameIds && ident.userId !== PERSONAL, {
    before: packBefore?.activeSceneId,
    after: packAfter?.activeSceneId
  });
  check('ACT1-36', ident.userId !== PERSONAL);

  const fallbackMode = await page.evaluate(() => window.__ATM_RUNTIME__ || null);
  check('MODE-20', fallbackMode == null || fallbackMode.canBypassActiveLock === false, { fallbackMode });
  check('ACT1-35', !page.url().includes('atmosphereLab=1'), { url: page.url() });
  await shot('05_historical');

  report.ok = report.checks.every((c) => c.ok);
} catch (e) {
  report.ok = false;
  report.error = String(e?.stack || e);
} finally {
  writeFileSync(join(PROOF, 'r035_act1_recipe.json'), JSON.stringify(report, null, 2));
  await ctx.close();
  if (!report.ok) process.exitCode = 1;
}
