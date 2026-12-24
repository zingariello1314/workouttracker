/**
 * R035-ACT — recette d’activation App Lock depuis l’entrée réelle Momentum.
 * Compte isolé. Aucune mutation du compte personnel. Welcome/Loading restent HOLD.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R035_ACT_ORIGIN || 'http://localhost:3001';
const PASSWORD = 'R035Act!Lock';
const PIN = '2468';
mkdirSync(PROOF, { recursive: true });

const report = {
  mission: 'R035-ACT',
  origin: ORIGIN,
  personalAccount: false,
  isolatedServerAccount: true,
  labUsedForLockPath: false,
  welcomeLoadingActivated: false,
  checks: [],
  shots: [],
  ok: false
};
const check = (id, ok, detail = {}) => {
  report.checks.push({ id, ok: Boolean(ok), ...detail });
  return Boolean(ok);
};

const userDataDir = mkdtempSync(join(tmpdir(), 'r035-act-'));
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

async function shot(name) {
  const path = join(PROOF, `r035_act_${name}.png`);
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
    const username = `r035_act_${Date.now().toString(36)}`;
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
      lastName: 'Act',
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

async function dismissWelcome() {
  if (await page.locator('[data-testid="atmosphere-production-lock"]').count()) return;
  const btn = page.getByRole('button', { name: /Déverrouillez l'app/i }).first();
  if (await btn.count()) {
    await btn.click({ timeout: 8_000 }).catch(() => {});
    await page.waitForTimeout(800);
  }
}

async function gotoSettingsLock() {
  if (await page.locator('[data-testid="atmosphere-production-lock"]').count()) {
    await unlockWith(PIN);
  }
  await dismissWelcome();
  if (await page.locator('[data-testid="atmosphere-production-lock"]').count()) {
    await unlockWith(PIN);
  }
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
  await page.locator('[data-testid="atm-lock-choice-atmosphere"]').scrollIntoViewIfNeeded();
}

async function configurePin() {
  await page.getByText('PIN — 4 chiffres').click();
  const inputs = page.locator('#settings-verrou input[type="password"]');
  await inputs.nth(0).fill(PIN);
  await inputs.nth(1).fill(PIN);
  await page.getByRole('button', { name: 'Enregistrer le code' }).click();
  await page.waitForTimeout(900);
}

async function lockApp() {
  const lockBtn = page.getByRole('button', { name: "Verrouiller l'application", exact: true });
  const lockBtnNow = page.getByRole('button', { name: "Verrouiller l'application maintenant" });
  if (await lockBtn.count()) await lockBtn.first().click();
  else if (await lockBtnNow.count()) await lockBtnNow.first().click();
  else await page.evaluate(() => window.dispatchEvent(new Event('momentum:app-lock-request')));
  await page.waitForSelector(
    '[data-testid="atmosphere-production-lock"], [data-testid="atm-production-fallback-pin"]',
    { timeout: 60_000 }
  );
}

async function unlockWithoutCode() {
  const fallback = page.locator('[data-testid="atm-production-unlock-without-code"]');
  if (await fallback.count()) {
    await fallback.click({ timeout: 8_000 });
  } else {
    const unlock = page.locator('[data-testid="atm-unlock-button"]').first();
    const emergency = page.locator('[data-testid="atm-unlock-emergency"]');
    if (await unlock.count()) await unlock.click({ force: true }).catch(() => {});
    else if (await emergency.count()) await emergency.click({ force: true }).catch(() => {});
  }
  await page.waitForTimeout(700);
}

async function unlockWith(code) {
  const fallbackHost = page.locator('[data-testid="atm-production-fallback-pin"]');
  if (await fallbackHost.count()) {
    for (const digit of String(code)) await page.keyboard.press(digit);
    const unlockBtn = fallbackHost.getByRole('button', { name: 'Déverrouiller' });
    if (await unlockBtn.count()) await unlockBtn.click({ force: true }).catch(() => {});
  } else {
    for (const digit of String(code)) await page.keyboard.press(digit);
  }
  await page.waitForTimeout(700);
}

try {
  await page.goto(`${ORIGIN}/`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  check('ACT-25-no-lab', !page.url().includes('atmosphereLab=1'), { url: page.url() });
  await waitAuthBridge();
  const ident = await registerIsolated();
  check('isolated_account', ident.ok && ident.userId, ident);
  if (!ident.ok) throw new Error('auth_failed');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitAuthBridge();
  await page.waitForTimeout(1000);
  await dismissWelcome();
  await gotoSettingsLock();
  await shot('01_settings');

  check('ACT-01-settings-visible', (await page.locator('[data-testid="atm-lock-choice-atmosphere"]').count()) > 0);
  check('PIN-optional-visible', (await page.locator('[data-testid="atm-lock-optional-pin"]').count()) > 0);

  await page.locator('[data-testid="atm-lock-choice-atmosphere"]').click();
  await page.waitForTimeout(400);
  const persistedWithoutPin = await page.evaluate((userId) => {
    const raw = JSON.parse(localStorage.getItem('momentum.atmosphere.lockScreen.v1') || 'null');
    return raw?.byUser?.[userId]?.screen || null;
  }, ident.userId);
  check('ACT-02-persist-atmosphere-without-pin', persistedWithoutPin === 'atmosphere', {
    persisted: persistedWithoutPin
  });

  await lockApp();
  check(
    'ACT-06-lock-atmosphere-without-pin',
    (await page.locator('[data-testid="atmosphere-production-lock"]').count()) > 0
  );
  await shot('04_lock_without_pin');
  await unlockWithoutCode();
  await page.waitForSelector('[data-testid="atmosphere-production-lock"]', { state: 'detached', timeout: 12_000 }).catch(() => {});
  check(
    'ACT-09-unlock-without-pin',
    (await page.locator('[data-testid="atmosphere-production-lock"]').count()) === 0
  );
  if ((await page.locator('[data-testid="atmosphere-production-lock"]').count()) > 0) {
    throw new Error('unlock_without_pin_failed');
  }
  await dismissWelcome();
  await gotoSettingsLock();

  await configurePin();
  await page.locator('[data-testid="atm-lock-choice-atmosphere"]').click();
  await page.waitForTimeout(400);
  const persisted = await page.evaluate((userId) => {
    const raw = JSON.parse(localStorage.getItem('momentum.atmosphere.lockScreen.v1') || 'null');
    return raw?.byUser?.[userId]?.screen || null;
  }, ident.userId);
  check('ACT-02-persist-atmosphere', persisted === 'atmosphere', { persisted });
  await shot('02_atmosphere_selected');

  const personalCatalog = await page.evaluate(async (userId) => {
    const { loadWallpaperCatalog } = await import('/src/dev/atmosphereLab/wallpaperCatalog.js');
    const catalog = await loadWallpaperCatalog({ userId });
    return {
      count: catalog.count,
      personal: catalog.sources?.personal || 0,
      bankImages: catalog.sources?.bankImages || 0
    };
  }, ident.userId);
  check('catalog-base-available', personalCatalog.count >= 300, personalCatalog);

  await page.locator('[data-testid="atm-open-studio"]').click();
  await page.waitForSelector('[data-testid="atmosphere-studio-host"]', { timeout: 30_000 });
  check('ACT-04-studio-from-momentum', true);
  await shot('03_studio');
  await page.evaluate(() => window.__MOMENTUM_ATMOSPHERE_STUDIO__?.close?.());
  await page.waitForTimeout(400);

  await lockApp();
  check('ACT-06-lock-atmosphere', (await page.locator('[data-testid="atmosphere-production-lock"]').count()) > 0);
  await shot('04_lock');

  await unlockWith('0000');
  check('ACT-10-bad-code', (await page.locator('[data-testid="atmosphere-production-lock"]').count()) > 0);
  await unlockWith(PIN);
  await page.waitForSelector('[data-testid="atmosphere-production-lock"]', { state: 'detached', timeout: 12_000 }).catch(() => {});
  check('ACT-09-unlock-ok', (await page.locator('[data-testid="atmosphere-production-lock"]').count()) === 0);
  await shot('05_unlocked');
  await dismissWelcome();

  await lockApp();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitAuthBridge();
  await page.waitForSelector('[data-testid="atmosphere-production-lock"]', { timeout: 60_000 }).catch(() => {});
  check('ACT-13-reload-stays-locked', (await page.locator('[data-testid="atmosphere-production-lock"]').count()) > 0);
  await shot('06_reload_locked');
  await unlockWith(PIN);
  await dismissWelcome();

  await gotoSettingsLock();
  await page.locator('[data-testid="atm-lock-choice-historical"]').click();
  await page.waitForTimeout(300);
  const historical = await page.evaluate((userId) => {
    const raw = JSON.parse(localStorage.getItem('momentum.atmosphere.lockScreen.v1') || 'null');
    return raw?.byUser?.[userId]?.screen || null;
  }, ident.userId);
  check('ACT-20-return-historical', historical === 'historical', { historical });
  await shot('07_historical');

  report.ok = report.checks.every((c) => c.ok);
} catch (e) {
  report.ok = false;
  report.error = String(e?.stack || e);
} finally {
  writeFileSync(join(PROOF, 'r035_act_recipe.json'), JSON.stringify(report, null, 2));
  await ctx.close();
  if (!report.ok) process.exitCode = 1;
}
