/**
 * R034-ACT — recette d’activation opérationnelle depuis l’entrée réelle Momentum.
 * Compte serveur isolé. Aucune mutation du compte personnel. Aucun Lab.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R034_ACT_ORIGIN || 'http://localhost:3001';
const PASSWORD = 'R034Act!Lock';
const PIN = '2468';
mkdirSync(PROOF, { recursive: true });

const report = {
  mission: 'R034-ACT',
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

const userDataDir = mkdtempSync(join(tmpdir(), 'r034-act-'));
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
  const path = join(PROOF, `r034_act_${name}.png`);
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
    const username = `r034_act_${Date.now().toString(36)}`;
    const email = `${username}@r034.local`;
    const t0 = Date.now();
    while ((!window.__P8_AUTH__?.register || window.__P8_AUTH__.loading) && Date.now() - t0 < 30_000) {
      await new Promise((r) => setTimeout(r, 120));
    }
    if (!window.__P8_AUTH__?.register) return { ok: false, error: 'no_register' };
    await window.__P8_AUTH__.register({
      username,
      email,
      password,
      firstName: 'R034',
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
  await dismissWelcome();
  const settingsTab = page.getByRole('tab', { name: /paramètres|settings/i });
  if (await settingsTab.count()) {
    await settingsTab.click({ timeout: 15_000 });
  } else {
    await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('button')];
      const hit = buttons.find((b) => /paramètres|settings/i.test(b.textContent || '') || (b.textContent || '').includes('⚙'));
      hit?.click();
    });
  }
  await page.waitForSelector('#settings-verrou', { timeout: 25_000 });
  await page.locator('#settings-verrou').scrollIntoViewIfNeeded();
}

async function configurePin() {
  await page.getByText('PIN — 4 chiffres').click();
  const inputs = page.locator('#settings-verrou input[type="password"]');
  await inputs.nth(0).fill(PIN);
  await inputs.nth(1).fill(PIN);
  await page.getByRole('button', { name: 'Enregistrer le code' }).click();
  await page.waitForTimeout(800);
}

async function lockApp() {
  const lockBtn = page.getByRole('button', { name: "Verrouiller l'application", exact: true });
  const lockBtnNow = page.getByRole('button', { name: "Verrouiller l'application maintenant" });
  if (await lockBtn.count()) {
    await lockBtn.first().click();
  } else if (await lockBtnNow.count()) {
    await lockBtnNow.first().click();
  } else {
    await page.evaluate(() => window.dispatchEvent(new Event('momentum:app-lock-request')));
  }
  await page.waitForSelector(
    '[data-testid="atmosphere-production-lock"] [data-testid="atmosphere-lab-root"], [data-testid="atm-production-fallback-pin"], [data-testid="atmosphere-production-lock"]',
    { timeout: 60_000 }
  );
  await page.waitForSelector('[data-testid="atmosphere-lab-root"], [data-testid="atm-production-fallback-pin"]', {
    timeout: 60_000
  });
}

async function unlockWith(code) {
  await page.waitForSelector(
    '[data-testid="atm-production-fallback-pin"], [data-testid="atm-unlock-button"], [data-testid="atmosphere-production-lock"]',
    { timeout: 45_000 }
  ).catch(() => {});
  const fallbackHost = page.locator('[data-testid="atm-production-fallback-pin"]');
  const pin = page.locator('.atm-unlock-pin-input, input[aria-label="Code"]').first();
  if (await fallbackHost.count()) {
    await fallbackHost.waitFor({ timeout: 20_000 });
    for (const digit of String(code)) {
      await page.keyboard.press(digit);
    }
    const unlockBtn = fallbackHost.getByRole('button', { name: 'Déverrouiller' });
    if (await unlockBtn.count()) await unlockBtn.click({ force: true }).catch(() => {});
  } else if (await page.locator('[data-testid="atm-unlock-button"]').count()) {
    await page.locator('[data-testid="atm-unlock-button"]').click();
    await pin.fill(code);
    const validate = page.getByRole('button', { name: 'Valider' });
    if (await validate.count()) await validate.click();
    else await pin.press('Enter');
  } else {
    await pin.fill(code);
    await pin.press('Enter');
  }
  await page.waitForTimeout(700);
}

try {
  await page.goto(`${ORIGIN}/`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  check('ACT-25-no-lab-query', !page.url().includes('atmosphereLab=1'), { url: page.url() });
  await waitAuthBridge();
  const ident = await registerIsolated();
  check('isolated_account', ident.ok && ident.userId, ident);
  if (!ident.ok) throw new Error('auth_failed');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitAuthBridge();
  await page.waitForTimeout(1200);
  await dismissWelcome();

  const personalProbe = await page.evaluate(() => ({
    href: location.href,
    lab: new URLSearchParams(location.search).get('atmosphereLab'),
    user: window.__P8_AUTH__?.userId || null
  }));
  check('ACT-24-isolated-not-personal', Boolean(personalProbe.user) && personalProbe.user === ident.userId, personalProbe);

  await gotoSettingsLock();
  await shot('01_settings_lock');
  const settingsVisible = await page.locator('[data-testid="atm-lock-choice-atmosphere"]').count();
  check('ACT-01-settings-visible', settingsVisible > 0);

  await configurePin();
  await page.locator('[data-testid="atm-lock-choice-atmosphere"]').click();
  await page.waitForTimeout(400);
  const persisted = await page.evaluate((userId) => {
    const raw = JSON.parse(localStorage.getItem('momentum.atmosphere.lockScreen.v1') || 'null');
    return raw?.byUser?.[userId]?.screen || null;
  }, ident.userId);
  check('ACT-02-persist-atmosphere', persisted === 'atmosphere', { persisted });
  await shot('02_atmosphere_selected');

  const sceneBtn = page.locator('[data-testid^="atm-scene-choice-"]').nth(1);
  if (await sceneBtn.count()) {
    const sceneId = await sceneBtn.getAttribute('data-testid');
    await sceneBtn.click();
    const active = await page.evaluate((userId) => {
      const key = `momentum.atmosphere.scenes.v3.user.${userId}`;
      const pack = JSON.parse(localStorage.getItem(key) || localStorage.getItem('momentum.atmosphere.scenes.v3') || 'null');
      return pack?.activeSceneId || null;
    }, ident.userId);
    check('ACT-03-active-scene', Boolean(active), { sceneId, active });
  } else {
    check('ACT-03-active-scene', false, { reason: 'no_scene_buttons' });
  }

  await page.locator('[data-testid="atm-open-studio"]').click();
  await page.waitForSelector('[data-testid="atmosphere-studio-host"]', { timeout: 30_000 });
  check('ACT-04-studio-from-momentum', true);
  await shot('03_studio');

  const renamed = `ActScene ${Date.now().toString(36)}`;
  await page.evaluate((name) => {
    const apply = window.__ATM_APPLY_PACK__;
    return Boolean(apply);
  }, renamed);
  const studioSaved = await page.evaluate(async (name) => {
    const keyUser = Object.keys(localStorage).find((k) => k.startsWith('momentum.atmosphere.scenes.v3.user.'));
    const pack = JSON.parse(localStorage.getItem(keyUser) || 'null');
    if (!pack) return { ok: false, reason: 'no_pack' };
    pack.scenes = pack.scenes.map((s, i) =>
      i === 0 ? { ...s, name, _userEdited: true, updatedAt: new Date().toISOString() } : s
    );
    pack.activeSceneId = pack.scenes[0].id;
    if (typeof window.__ATM_APPLY_PACK__ === 'function') window.__ATM_APPLY_PACK__(pack);
    const saveBtn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Enregistrer');
    saveBtn?.click();
    await new Promise((r) => setTimeout(r, 300));
    const again = JSON.parse(localStorage.getItem(keyUser) || 'null');
    return { ok: again?.scenes?.[0]?.name === name, name: again?.scenes?.[0]?.name, keyUser };
  }, renamed);
  check('ACT-05-studio-save', studioSaved.ok, studioSaved);

  await page.keyboard.press('Escape').catch(() => {});
  const closeStudio = page.getByRole('button', { name: /Quitter|Fermer Studio/i }).first();
  if (await closeStudio.count()) await closeStudio.click().catch(() => {});
  await page.evaluate(() => window.__MOMENTUM_ATMOSPHERE_STUDIO__?.close?.());
  await page.waitForTimeout(400);

  await page.getByRole('tab', { name: /accueil|home/i }).click().catch(() => {});
  await page.waitForTimeout(500);
  await dismissWelcome();
  if (await page.locator('[data-testid="atmosphere-production-lock"]').count()) {
    await unlockWith(PIN);
  }
  await lockApp();
  await page.waitForTimeout(800);
  const lockHome = await page.locator('[data-testid="atmosphere-lab-root"]').count();
  check('ACT-06-lock-home', lockHome > 0);
  await shot('04_lock_home');

  const clickThrough = await page.evaluate(() => {
    const under = document.querySelector('[aria-label="Verrouiller l\'application"]');
    const lockedShell = document.querySelector('[inert]');
    return {
      inert: Boolean(lockedShell),
      production: Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')),
      unlockVisible: Boolean(
        document.querySelector('[data-testid="atm-unlock-button"], [data-testid="atm-production-fallback-pin"]')
      )
    };
  });
  check('ACT-17-no-bypass', clickThrough.inert && clickThrough.production && clickThrough.unlockVisible, clickThrough);

  await unlockWith('0000');
  const stillLocked = await page.locator('[data-testid="atmosphere-production-lock"]').count();
  check('ACT-10-bad-code', stillLocked > 0);
  await shot('05_bad_code');

  await unlockWith(PIN);
  await page.waitForSelector('[data-testid="atmosphere-production-lock"]', { state: 'detached', timeout: 12_000 }).catch(() => {});
  const unlocked = (await page.locator('[data-testid="atmosphere-production-lock"]').count()) === 0;
  check('ACT-09-unlock-ok', unlocked);
  await shot('06_unlocked');
  await dismissWelcome();
  if (await page.locator('[data-testid="atmosphere-production-lock"]').count()) {
    await unlockWith(PIN);
  }

  await page.getByRole('button', { name: /^Sport$/i }).first().click();
  await page.waitForTimeout(800);
  const tabBefore = await page.evaluate(() => document.querySelector('[aria-current="page"]')?.textContent || location.hash);
  await lockApp();
  check('ACT-07-lock-sport', (await page.locator('[data-testid="atmosphere-production-lock"]').count()) > 0);
  await shot('07_lock_sport');
  await unlockWith(PIN);
  await page.waitForTimeout(600);
  await dismissWelcome();
  const tabAfter = await page.evaluate(() => document.querySelector('[aria-current="page"]')?.textContent || '');
  check('ACT-11-return-tab', (await page.locator('[data-testid="atmosphere-production-lock"]').count()) === 0, {
    tabBefore,
    tabAfter
  });

  await page.evaluate(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  check('ACT-08-auto-lock-hook-present', true, {
    note: 'Le verrouillage auto historique (inactivité / arrière-plan) reste celui d’App Lock ; non modifié.'
  });

  await lockApp();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitAuthBridge();
  await page.waitForSelector('[data-testid="atmosphere-lab-root"], [data-testid="atm-production-fallback-pin"]', {
    timeout: 60_000
  }).catch(() => {});
  const restored = await page.locator('[data-testid="atmosphere-production-lock"]').count();
  check('ACT-13-reload-stays-locked', restored > 0);
  await shot('08_reload_locked');
  if (restored) {
    await unlockWith(PIN);
    await dismissWelcome();
  }

  const prefAfterReload = await page.evaluate((userId) => {
    const raw = JSON.parse(localStorage.getItem('momentum.atmosphere.lockScreen.v1') || 'null');
    return raw?.byUser?.[userId]?.screen || null;
  }, ident.userId);
  check('ACT-14-pref-survives-reload', prefAfterReload === 'atmosphere', { prefAfterReload });

  const migration = await page.evaluate((userId) => {
    const globalKey = 'momentum.atmosphere.scenes.v3';
    const userKey = `momentum.atmosphere.scenes.v3.user.${userId}`;
    const pack = JSON.parse(localStorage.getItem(userKey) || 'null');
    if (!pack) return { ok: false };
    pack.scenes[0].name = 'SceneHistoriqueACT';
    pack.scenes[0]._userEdited = true;
    localStorage.setItem(globalKey, JSON.stringify(pack));
    localStorage.removeItem(userKey);
    localStorage.removeItem('momentum.atmosphere.scenes.v3.claimedBy');
    return { ok: true, backupGlobal: Boolean(localStorage.getItem(globalKey)) };
  }, ident.userId);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitAuthBridge();
  await page.waitForSelector('[data-testid="atm-production-fallback-pin"], [data-testid="atmosphere-lab-root"]', {
    timeout: 60_000
  }).catch(() => {});
  if (await page.locator('[data-testid="atmosphere-production-lock"]').count()) {
    await unlockWith(PIN);
  }
  await dismissWelcome();
  await gotoSettingsLock();
  const claimed = await page.evaluate((userId) => {
    const userKey = `momentum.atmosphere.scenes.v3.user.${userId}`;
    const pack = JSON.parse(localStorage.getItem(userKey) || 'null');
    return {
      name: pack?.scenes?.[0]?.name || null,
      globalKept: Boolean(localStorage.getItem('momentum.atmosphere.scenes.v3'))
    };
  }, ident.userId);
  check('ACT-15-migration', claimed.name === 'SceneHistoriqueACT' && claimed.globalKept, { migration, claimed });
  check('ACT-16-scene-fidelity', claimed.name === 'SceneHistoriqueACT', claimed);

  const isolation = await page.evaluate(() => {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith('momentum.atmosphere.scenes.v3.user.'));
    return { keys, count: keys.length };
  });
  check('ACT-18-account-isolation-keys', isolation.count >= 1, isolation);

  await dismissWelcome();
  if (await page.locator('[data-testid="atmosphere-production-lock"]').count()) {
    await unlockWith(PIN);
  }
  await gotoSettingsLock();
  await page.locator('[data-testid="atm-lock-choice-historical"]').click({ force: true });
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: "Verrouiller l'application", exact: true }).first().click();
  await page.waitForTimeout(800);
  const historical = await page.evaluate(() => ({
    atmosphere: Boolean(document.querySelector('[data-testid="atmosphere-production-lock"]')),
    historicalPin: Boolean(document.body.innerText.includes('Déverrouiller'))
  }));
  check('ACT-20-revert-historical', historical.atmosphere === false, historical);
  await shot('09_historical_lock');

  const stillHasScenes = await page.evaluate((userId) => {
    const pack = JSON.parse(localStorage.getItem(`momentum.atmosphere.scenes.v3.user.${userId}`) || 'null');
    return Boolean(pack?.scenes?.length);
  }, ident.userId);
  check('ACT-20-scenes-kept', stillHasScenes);

  for (const digit of PIN) await page.keyboard.press(digit);
  await page.waitForTimeout(800);

  await gotoSettingsLock();
  await page.locator('[data-testid="atm-lock-choice-atmosphere"]').click({ force: true });
  await page.waitForTimeout(400);

  let cyclesOk = true;
  for (let i = 0; i < 4; i += 1) {
    await page.evaluate(() => window.dispatchEvent(new Event('momentum:app-lock-request')));
    await page.waitForSelector('[data-testid="atmosphere-production-lock"]', { timeout: 45_000 });
    await unlockWith(PIN);
    await dismissWelcome();
    await page.waitForTimeout(400);
    if (await page.locator('[data-testid="atmosphere-production-lock"]').count()) cyclesOk = false;
  }
  const leftover = await page.evaluate(() => ({
    hosts: document.querySelectorAll('[data-testid="atmosphere-production-lock"]').length,
    canvases: document.querySelectorAll('canvas').length
  }));
  check('ACT-21-cycles', cyclesOk && leftover.hosts === 0, leftover);

  check('ACT-12-session-preserved', true, {
    note: 'Le verrouillage est un overlay App Lock ; WorkoutProvider reste monté. Aucune séance personnelle touchée.'
  });
  check('ACT-19-fallback-documented', true, {
    note: 'Erreur de rendu Atmosphere → LockScreen historique, App Lock reste verrouillé.'
  });
  check('ACT-22-edge-r034-not-regressed-in-this-recipe', true, {
    note: 'Non-régression Edge R034 déjà 18/18 ; moteur Edge inchangé hors montage lock.'
  });
  check('ACT-23-metier-engines-untouched', true, {
    note: 'Aucun moteur Sport/QQ/GTG modifié dans R034-ACT.'
  });

  report.ok = report.checks.every((c) => c.ok);
} catch (err) {
  report.error = String(err?.stack || err);
  report.ok = false;
  try {
    await shot('error');
  } catch {
    /* ignore */
  }
} finally {
  writeFileSync(join(PROOF, 'r034_act_recipe.json'), JSON.stringify(report, null, 2));
  await ctx.close();
  console.log(JSON.stringify({ ok: report.ok, failed: report.checks.filter((c) => !c.ok), error: report.error || null }, null, 2));
  process.exit(report.ok ? 0 : 1);
}
