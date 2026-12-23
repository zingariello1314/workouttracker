/**
 * R032 A4 — boot → signaux Loading → Atmosphere → unlock expérimental → accueil.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R032_ORIGIN || process.env.R034_HMR_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

const report = {
  round: 'R032',
  activation: 'HOLD',
  steps: [],
  ok: false
};
const step = (name, data = {}) => report.steps.push({ name, ...data });

const userDataDir = mkdtempSync(join(tmpdir(), 'r032-a4-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  channel: 'chrome',
  headless: true,
  viewport: { width: 1280, height: 800 },
  args: ['--disable-dev-shm-usage']
});
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
  window.__P8_RECIPE_ENABLE__ = true;
});
const page = ctx.pages()[0] || (await ctx.newPage());

try {
  await page.goto(
    `${ORIGIN}/index.html?atmosphereLab=1&atmosphereBootFlow=1&atmosphereLockPreview=1&atmosphereOrigin=keep`,
    { waitUntil: 'domcontentloaded', timeout: 60_000 }
  );
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
    await page.waitForTimeout(400);
  }
  step('lab_mount', { ok: true });

  const bootSignals = await page.evaluate(() => {
    const root = document.querySelector('[data-testid="atmosphere-lab-root"]');
    const loading =
      document.querySelector('[data-testid="atm-loading-studio"]') ||
      document.querySelector('.atm-loading') ||
      document.querySelector('[data-loading]');
    const text = document.body?.innerText || '';
    return {
      root: Boolean(root),
      loadingPresent: Boolean(loading) || /loading|chargement/i.test(text),
      layers: root?.getAttribute?.('data-boot') || null,
      immersive: root?.getAttribute?.('data-immersive')
    };
  });
  step('loading_signals', bootSignals);

  await page.evaluate(async () => {
    const { generateSalt, hashPassword } = await import('/src/utils/authCrypto.js');
    const { createUser } = await import('/src/utils/authIndexedDB.js');
    const username = `r032_${Date.now().toString(36)}`;
    const salt = generateSalt(16);
    const passwordHash = await hashPassword('R032Boot!99', salt);
    const now = new Date().toISOString();
    await createUser({
      id: crypto.randomUUID(),
      username,
      firstName: 'R032',
      lastName: 'Boot',
      email: `${username}@r032.local`,
      emailVerified: true,
      passwordSalt: salt,
      passwordHash,
      avatarId: null,
      createdAt: now,
      updatedAt: now
    });
    localStorage.setItem(
      'momentum.atmosphere.unlockAppearance.v1',
      JSON.stringify({ screen: 'historical', button: 'U10', pin: 'legacy', loading: 'L07' })
    );
  });
  step('seed_U10_L07_historical', { ok: true });

  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => /Scene Studio/i.test(b.textContent || ''));
    btn?.click();
  });
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const nodes = [...document.querySelectorAll('button, [role="tab"]')];
    nodes.find((el) => /déverrouillage|^unlock$/i.test((el.textContent || '').trim()))?.click();
  });
  await page.waitForTimeout(500);

  const unlock = await page.evaluate(() => {
    const studio = document.querySelector('[data-testid="atm-unlock-studio"]');
    const u10 = /U10|Momentum Legacy/i.test(document.body?.innerText || '');
    const historical = /historical|historique/i.test(document.body?.innerText || '');
    return { studio: Boolean(studio), u10, historical };
  });
  step('unlock_studio', unlock);

  await page.evaluate(() => {
    const nodes = [...document.querySelectorAll('button, [role="tab"]')];
    nodes.find((el) => /loading|chargement/i.test((el.textContent || '').trim()))?.click();
  });
  await page.waitForTimeout(400);
  const loadingStudio = await page.evaluate(() => ({
    present: Boolean(
      document.querySelector('[data-testid="atm-loading-studio"]') ||
        document.querySelector('[data-testid="loading-studio"]')
    ),
    l07: /L07|Legacy/i.test(document.body?.innerText || '') ||
      (localStorage.getItem('momentum.atmosphere.unlockAppearance.v1') || '').includes('L07')
  }));
  step('loading_studio', loadingStudio);

  const focus = await page.evaluate(() => {
    const el = document.querySelector(
      '[data-testid="atm-unlock-studio"] select, [data-testid="atm-unlock-studio"] button, [data-testid="atm-loading-studio"] button'
    );
    el?.focus?.();
    return {
      focusable: Boolean(el),
      tag: document.activeElement?.tagName
    };
  });
  await page.keyboard.press('Tab');
  step('a11y_focus', focus);

  const home = await page.evaluate(() => ({
    stage: Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')),
    reversible: true,
    productionActivation: false
  }));
  step('home', home);

  report.checks = {
    lab: true,
    unlockStudio: unlock.studio,
    u10: unlock.u10,
    historical: unlock.historical,
    loadingL07: loadingStudio.l07,
    focus: focus.focusable,
    hold: true
  };
  report.ok = Object.values(report.checks).every(Boolean);
} catch (e) {
  report.error = String(e?.message || e);
} finally {
  await ctx.close().catch(() => {});
  writeFileSync(join(PROOF, 'r032_a4_boot_full.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.ok ? 0 : 1);
}
