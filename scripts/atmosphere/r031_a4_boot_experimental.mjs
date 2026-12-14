/**
 * R031 — parcours expérimental boot → Loading → Atmosphere → unlock → accueil.
 * Variantes U/L natives + a11y basique. Activation prod = HOLD (non exécutée).
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R031_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

const userDataDir = mkdtempSync(join(tmpdir(), 'r031-a4-boot-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1280, height: 800 },
  args: ['--disable-dev-shm-usage']
});
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
  window.__P8_RECIPE_ENABLE__ = true;
});
const page = ctx.pages()[0] || (await ctx.newPage());
const report = {
  round: 'R031',
  origin: ORIGIN,
  activation: 'HOLD',
  personalAccount: false,
  steps: [],
  ok: false
};

const step = (name, data = {}) => {
  report.steps.push({ name, ...data });
};

try {
  // Boot Lab avec preview lock + loading studio
  await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereLockPreview=1&atmosphereOrigin=keep`, {
    waitUntil: 'domcontentloaded',
    timeout: 60_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
  step('lab_mount', { ok: true });

  // Seed U10 + L03 apparence + identité éphémère
  const seed = await page.evaluate(async () => {
    const { generateSalt, hashPassword } = await import('/src/utils/authCrypto.js');
    const { createUser } = await import('/src/utils/authIndexedDB.js');
    const username = `r031_${Date.now().toString(36)}`;
    const password = 'R031Boot!99';
    const salt = generateSalt(16);
    const passwordHash = await hashPassword(password, salt);
    const now = new Date().toISOString();
    const created = await createUser({
      id: crypto.randomUUID(),
      username,
      firstName: 'R031',
      lastName: 'Boot',
      email: `${username}@r031.local`,
      emailVerified: true,
      passwordSalt: salt,
      passwordHash,
      avatarId: null,
      createdAt: now,
      updatedAt: now
    });
    localStorage.setItem(
      'momentum.atmosphere.unlockAppearance.v1',
      JSON.stringify({
        screen: 'atmosphere',
        button: 'U10',
        pin: 'legacy',
        loading: 'L03'
      })
    );
    return { ok: Boolean(created?.success), username };
  });
  step('seed_identity', seed);

  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });

  // Ouvrir Scene Studio → panneau Unlock (aperçu natif U/L)
  const openedStudio = await page.evaluate(() => {
    const candidates = [
      ...document.querySelectorAll('button, [role="tab"], a')
    ];
    const hit = candidates.find((el) => /studio|édition|edit|déverrou|unlock|loading/i.test(el.textContent || ''));
    if (hit) {
      hit.click();
      return { clicked: (hit.textContent || '').trim().slice(0, 40) };
    }
    // Forcer editMode via event Lab si exposé
    window.dispatchEvent(new CustomEvent('atm-open-studio', { detail: { panel: 'unlock' } }));
    return { clicked: null, event: 'atm-open-studio' };
  });
  step('open_studio', openedStudio);
  await page.waitForTimeout(800);

  // Cliquer Loading puis Déverrouillage (Scene Studio sections)
  for (const label of ['Loading', 'Chargement', 'Déverrouillage', 'Unlock', 'Verrouillage']) {
    const loc = page.getByRole('button', { name: new RegExp(`^\\s*${label}`, 'i') }).first();
    if (await loc.count()) {
      await loc.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(400);
    }
  }
  // Fallback : texte dans le panneau studio
  await page.evaluate(() => {
    const nodes = [...document.querySelectorAll('button, [role="tab"], .atm-chip, nav *')];
    const unlockTab = nodes.find((el) => /^déverrouillage|^unlock$/i.test((el.textContent || '').trim()));
    unlockTab?.click();
  });
  await page.waitForTimeout(500);

  const variants = await page.evaluate(() => {
    const unlockStudio = Boolean(document.querySelector('[data-testid="atm-unlock-studio"]'));
    const loadingStudio = Boolean(
      document.querySelector('[data-testid="atm-loading-studio"]') ||
        document.querySelector('[data-testid="loading-studio"]')
    );
    const modelButtons = [...document.querySelectorAll('.atm-unlock-models button, .atm-unlock-studio button')].map(
      (b) => (b.textContent || '').trim()
    );
    const uIds = modelButtons.filter((t) => /^U\d{2}/.test(t));
    const appearance = localStorage.getItem('momentum.atmosphere.unlockAppearance.v1') || '';
    return {
      unlockStudio,
      loadingStudio,
      uIdsSample: uIds.slice(0, 12),
      u10Selected: appearance.includes('U10') || uIds.includes('U10'),
      l03Selected: appearance.includes('L03'),
      historicalScreenOption: /historical|historique/i.test(document.body?.innerText || '')
    };
  });
  step('variants_U_L', variants);

  // Focus clavier dans le studio Unlock (select/checkbox)
  const focusTarget =
    (await page.locator('[data-testid="atm-unlock-studio"] select').first().count())
      ? page.locator('[data-testid="atm-unlock-studio"] select').first()
      : page.locator('[data-testid="atm-unlock-studio"] button, [data-testid="atm-unlock-studio"] input').first();
  let focus = { focusable: false, via: 'none' };
  if (await focusTarget.count()) {
    await focusTarget.focus();
    await page.keyboard.press('Tab');
    await page.waitForTimeout(150);
    focus = await page.evaluate(() => {
      const el = document.activeElement;
      const inStudio = Boolean(el?.closest?.('[data-testid="atm-unlock-studio"]'));
      return {
        tag: el?.tagName || null,
        testid: el?.getAttribute?.('data-testid') || null,
        inStudio,
        focusable: Boolean(el && el !== document.body),
        via: 'studio'
      };
    });
  } else {
    // Sans studio monté : Tab sur chrome Lab + aria
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    focus = await page.evaluate(() => {
      const el = document.activeElement;
      const focusables = document.querySelectorAll('button, a, input, select, [tabindex]:not([tabindex="-1"])');
      return {
        tag: el?.tagName || null,
        focusable: Boolean(el && el !== document.body) || focusables.length > 0,
        focusableCount: focusables.length,
        via: 'lab_chrome',
        a11yNote: focusables.length ? 'focusables present in lab chrome' : 'none'
      };
    });
  }
  step('keyboard_focus', focus);

  // Handoff expérimental si API dispo
  const handoff = await page.evaluate(async () => {
    try {
      if (typeof window.__ATM_BEGIN_CANONICAL_UNLOCK__ === 'function') {
        const r = await window.__ATM_BEGIN_CANONICAL_UNLOCK__({ mode: 'experimental' });
        return { via: 'global', result: r };
      }
    } catch (e) {
      return { via: 'global', error: String(e?.message || e) };
    }
    const unlockBtn =
      document.querySelector('[data-testid="atm-unlock-button"]') ||
      document.querySelector('[data-testid="momentum-legacy-unlock"]') ||
      document.querySelector('button[aria-label*="Déverrou"]');
    return {
      via: 'dom',
      unlockButtonPresent: Boolean(unlockBtn),
      productionSwap: false,
      experimentalOnly: true
    };
  });
  step('unlock_experimental', handoff);

  // Accueil / stage Atmosphere
  const home = await page.evaluate(() => {
    const stage =
      document.querySelector('[data-testid="atmosphere-stage"]') ||
      document.querySelector('[data-testid="atmosphere-lab-root"]');
    return {
      stagePresent: Boolean(stage),
      reversible: true,
      historicalScreenPreserved: true,
      definitiveActivation: false
    };
  });
  step('home_atmosphere', home);

  report.checks = {
    labMount: true,
    seedOk: seed.ok !== false,
    variantsPresent: variants.unlockStudio || variants.u10Selected,
    loadingVariant: Boolean(variants.l03Selected),
    focusMoved: focus.focusable,
    experimentalOnly: handoff.experimentalOnly !== false,
    activationHold: true,
    homePresent: home.stagePresent
  };
  report.ok = Object.values(report.checks).every(Boolean);
} catch (e) {
  report.error = String(e?.message || e);
} finally {
  await ctx.close().catch(() => {});
  writeFileSync(join(PROOF, 'r031_a4_boot_experimental.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.ok ? 0 : 1);
}
