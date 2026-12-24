/**
 * R035-ACT.1 — sonde d’accès réel Atmosphere.
 * Compte isolé uniquement. Aucune mutation du compte personnel. Aucun Lab.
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
const PIN = '2468';
mkdirSync(PROOF, { recursive: true });

const report = {
  mission: 'R035-ACT.1-access',
  origin: ORIGIN,
  personalAccount: false,
  isolatedServerAccount: true,
  labUsed: false,
  checks: [],
  shots: [],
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

async function dismissWelcome() {
  const btn = page.getByRole('button', { name: /Déverrouillez l'app/i }).first();
  if (await btn.count()) {
    await btn.click({ timeout: 8_000 }).catch(() => {});
    await page.waitForTimeout(800);
  }
}

async function gotoSettingsLock() {
  await dismissWelcome();
  const settingsTab = page.getByRole('button', { name: /paramètres/i });
  if (await settingsTab.count()) {
    await settingsTab.first().click({ timeout: 15_000 });
  } else {
    await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('button')];
      const hit = buttons.find((b) => /paramètres|settings/i.test(b.textContent || ''));
      hit?.click();
    });
  }
  await page.waitForSelector('#settings-verrou', { timeout: 25_000 });
  await page.locator('#settings-verrou').scrollIntoViewIfNeeded();
  const accountGroup = page.getByRole('button', { name: /Compte & sécurité/i });
  if (await accountGroup.count()) await accountGroup.first().click().catch(() => {});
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

try {
  await page.goto(`${ORIGIN}/`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  check('no-lab-query', !page.url().includes('atmosphereLab=1'), { url: page.url() });
  await waitAuthBridge();
  const ident = await registerIsolated();
  check('isolated_account', ident.ok && ident.userId, ident);
  if (!ident.ok) throw new Error('auth_failed');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitAuthBridge();
  await page.waitForTimeout(1200);
  await dismissWelcome();
  await gotoSettingsLock();
  await shot('01_settings_no_pin');

  const status = await page.locator('[data-testid="atm-lock-status"]').innerText();
  const block = await page.locator('[data-testid="atm-lock-block-reason"]').count();
  check('block-reason-visible-without-pin', block > 0, { status, block });

  await page.locator('[data-testid="atm-lock-choice-atmosphere"]').click();
  await page.waitForTimeout(300);
  const errText = await page.locator('[data-testid="atm-lock-choice-error"]').innerText().catch(() => '');
  const persistedBeforePin = await page.evaluate((userId) => {
    const raw = JSON.parse(localStorage.getItem('momentum.atmosphere.lockScreen.v1') || 'null');
    return raw?.byUser?.[userId]?.screen || null;
  }, ident.userId);
  const historicalPressed = await page
    .locator('[data-testid="atm-lock-choice-historical"]')
    .getAttribute('aria-pressed');
  check(
    'click-without-pin-explains-and-does-not-persist',
    /aucun verrouillage|code/i.test(errText) && persistedBeforePin !== 'atmosphere' && historicalPressed === 'true',
    { errText, persistedBeforePin, historicalPressed }
  );
  await shot('02_click_blocked_no_pin');

  await configurePin();
  await page.locator('[data-testid="atm-lock-choice-atmosphere"]').scrollIntoViewIfNeeded();
  const available = await page.locator('[data-testid="atm-lock-status"]').innerText();
  check('pin-recognized', /disponible/i.test(available), { available });

  await page.locator('[data-testid="atm-lock-choice-atmosphere"]').click();
  await page.waitForTimeout(400);
  const persisted = await page.evaluate((userId) => {
    const raw = JSON.parse(localStorage.getItem('momentum.atmosphere.lockScreen.v1') || 'null');
    return raw?.byUser?.[userId]?.screen || null;
  }, ident.userId);
  const atmospherePressed = await page
    .locator('[data-testid="atm-lock-choice-atmosphere"]')
    .getAttribute('aria-pressed');
  check('click-with-pin-selects-and-persists', persisted === 'atmosphere' && atmospherePressed === 'true', {
    persisted,
    atmospherePressed
  });
  await shot('03_atmosphere_selected');

  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitAuthBridge();
  await page.waitForTimeout(1000);
  await dismissWelcome();
  await gotoSettingsLock();
  const afterReload = await page.evaluate((userId) => {
    const raw = JSON.parse(localStorage.getItem('momentum.atmosphere.lockScreen.v1') || 'null');
    return raw?.byUser?.[userId]?.screen || null;
  }, ident.userId);
  const statusAfter = await page.locator('[data-testid="atm-lock-status"]').innerText();
  check('preference-survives-reload', afterReload === 'atmosphere' && /Momentum Atmosphere/.test(statusAfter), {
    afterReload,
    statusAfter
  });
  await shot('04_after_reload');

  const lockBtn = page.getByRole('button', { name: "Verrouiller l'application", exact: true });
  const lockBtnNow = page.getByRole('button', { name: "Verrouiller l'application maintenant" });
  if (await lockBtn.count()) await lockBtn.first().click();
  else if (await lockBtnNow.count()) await lockBtnNow.first().click();
  else await page.evaluate(() => window.dispatchEvent(new Event('momentum:app-lock-request')));

  const atmLock = page.locator('[data-testid="atmosphere-production-lock"]');
  await atmLock.waitFor({ timeout: 60_000 });
  check('manual-lock-uses-atmosphere', (await atmLock.count()) > 0);
  await shot('05_atmosphere_lock');

  report.ok = report.checks.every((c) => c.ok);
} catch (e) {
  report.ok = false;
  report.error = String(e?.stack || e);
} finally {
  writeFileSync(join(PROOF, 'r035_act1_access_probe.json'), JSON.stringify(report, null, 2));
  await ctx.close();
  if (!report.ok) process.exitCode = 1;
}
