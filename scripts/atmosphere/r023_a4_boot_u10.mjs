/**
 * R023 AXE 2 — A4 boot path + U10 compare (Chromium, profil éphémère).
 * Usage : node scripts/atmosphere/r023_a4_boot_u10.mjs   (Vite sur :3001)
 * Aucun commit / aucun swap prod. Preuves : diagnostics/momentum-atmosphere/proof/r023_*
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R023_ORIGIN || 'http://localhost:3001'; // :3002 = vite VITE_AUTH_MODE=local
const APPEARANCE_KEY = 'momentum.atmosphere.unlockAppearance.v1';
mkdirSync(PROOF, { recursive: true });

const proof = { mission: 'R023-AXE2', steps: [], shots: {}, firstBlocker: null, at: new Date().toISOString() };
const step = (name, data = {}) => {
  proof.steps.push({ name, ...data, t: Date.now() });
  console.log('[r023]', name, JSON.stringify(data));
};
const blocker = (what, err) => {
  if (!proof.firstBlocker) proof.firstBlocker = { what, error: String(err?.message || err) };
  step(`BLOCKER ${what}`, { error: String(err?.message || err).slice(0, 300) });
};

const userDataDir = mkdtempSync(join(tmpdir(), 'r023-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1280, height: 800 },
  args: ['--disable-dev-shm-usage']
});
let page = ctx.pages()[0] || (await ctx.newPage());
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
  window.__P8_RECIPE_ENABLE__ = true;
});

async function shot(name, locator) {
  const p = join(PROOF, `r023_${name}.png`);
  try {
    if (locator) {
      // éléments animés → clip écran (pas d'attente "stable")
      const b = await locator.boundingBox();
      const pad = 24;
      await page.screenshot({
        path: p,
        clip: { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: b.width + pad * 2, height: b.height + pad * 2 }
      });
    }
    else await page.screenshot({ path: p });
    proof.shots[name] = p;
  } catch (e) {
    blocker(`screenshot:${name}`, e);
  }
}

try {
  // 1. Lab (aperçu U10) — seed apparence U10 + identité de test
  await page.goto(`${ORIGIN}/?atmosphereLab=1&atmosphereLockPreview=1`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 40000 });
  await page.waitForFunction(() => Boolean(window.__P8_AUTH__), null, { timeout: 40000 }).catch((e) => blocker('__P8_AUTH__', e));

  const ident = await page.evaluate(async () => {
    const { generateSalt, hashPassword } = await import('/src/utils/authCrypto.js');
    const { createUser } = await import('/src/utils/authIndexedDB.js');
    const username = `r023_${Date.now().toString(36)}`;
    const password = 'R023Boot!99';
    const salt = generateSalt(16);
    const passwordHash = await hashPassword(password, salt);
    const now = new Date().toISOString();
    const created = await createUser({
      id: crypto.randomUUID(), username, firstName: 'R023', lastName: 'Boot',
      email: `${username}@r023.local`, emailVerified: true, passwordSalt: salt, passwordHash,
      avatarId: null, createdAt: now, updatedAt: now
    });
    if (!created.success) return { ok: false, error: created.error };
    const t0 = Date.now();
    while (window.__P8_AUTH__.loading && Date.now() - t0 < 20000) await new Promise((r) => setTimeout(r, 100));
    const res = await window.__P8_AUTH__.login({ username, password, rememberMe: true });
    return { ok: !!res?.success, error: res?.error, username };
  });
  step('identity', ident);
  if (!ident.ok) blocker('test identity login', ident.error);

  await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ modelId: 'U10', legacyFidelity: true })), APPEARANCE_KEY);
  // Gap #1 : aucune scène par défaut ne contient `unlockButton` → injection éphémère (profil temp)
  const injected = await page.evaluate(() => {
    const K = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(K) || 'null');
    if (!pack) return false;
    const sc = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    if (!sc.items.some((i) => i.type === 'unlockButton')) {
      sc.items.push({
        id: 'unlock-r023', type: 'unlockButton', variant: 'U10', visible: true, locked: false, zIndex: 60,
        anchor: { x: 'center', y: 'center' }, x: 0.5, y: 0.85, w: 0.22, h: 0.08,
        minW: 0.08, minH: 0.06, maxW: 0.95, maxH: 0.9, rotation: 0, props: { modelId: 'U10' }
      });
    }
    localStorage.setItem(K, JSON.stringify(pack));
    return true;
  });
  step('inject-unlockButton-scene', { injected });
  await page.goto(`${ORIGIN}/?atmosphereLab=1&atmosphereLockPreview=1`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 40000 });
  const metrics = await page.evaluate(() => window.__ATM_LOADING_METRICS__ || null);
  step('loading-metrics(Lab LOAD-09)', { metrics });
  await page.waitForTimeout(2500);
  await shot('lab_full_preview');
  const labBtn = page.locator('[data-testid="atm-unlock-button"]').first();
  const labBtnVisible = await labBtn.isVisible().catch(() => false);
  step('lab-u10-button', { visible: labBtnVisible, model: await labBtn.getAttribute('data-model').catch(() => null) });
  if (labBtnVisible) await shot('u10_lab_button', labBtn);
  else blocker('U10 button not visible in lab', 'atm-unlock-button absent (scène sans module unlock ?)');

  // 2. Module historique : Welcome Gate sur `/`
  await page.goto(`${ORIGIN}/`, { waitUntil: 'domcontentloaded' });
  const legacy = page.locator('[data-testid="momentum-legacy-unlock-button"]').first();
  const legacyOk = await legacy.waitFor({ state: 'visible', timeout: 30000 }).then(() => true).catch(() => false);
  step('historical-welcome-gate', { legacyVisible: legacyOk, url: page.url() });
  await shot('welcome_gate_full');
  if (legacyOk) {
    await shot('u10_historical_button', legacy);
    const cmp = await page.evaluate(() => {
      const pick = (el) => {
        if (!el) return null;
        const c = getComputedStyle(el), r = el.getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height), radius: c.borderRadius, bg: c.backgroundColor, color: c.color, font: c.font, border: c.border, shadow: c.boxShadow };
      };
      return pick(document.querySelector('[data-testid="momentum-legacy-unlock-button"]'));
    });
    proof.historicalStyle = cmp;
  } else blocker('historical unlock button not visible on /', 'Welcome Gate absent (introPlaybackDone / auth / App Lock overlay ?)');

  // 3. Parcours expérimental : Lab → click U10 → navigate-home
  await page.close().catch(() => {});
  page = await ctx.newPage();
  await page.goto(`${ORIGIN}/?atmosphereLab=1&atmosphereExperimentalLock=1`, { waitUntil: 'commit', timeout: 90000 });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 40000 });
  await page.waitForTimeout(2500);
  await shot('experimental_lab');
  const expBtn = page.locator('[data-testid="atm-unlock-button"]').first();
  if (await expBtn.isVisible().catch(() => false)) {
    await expBtn.click();
    await page.waitForTimeout(2500);
    const pinOpen = await page.locator('[role="dialog"], .atm-unlock-pin').first().isVisible().catch(() => false);
    step('experimental-click', { pinOpen, url: page.url() });
    await shot('experimental_after_click');
    if (!pinOpen) {
      await page.waitForURL((u) => !u.search.includes('atmosphereLab'), { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(4000);
      const gate = await page.locator('[data-testid="momentum-legacy-unlock-button"]').isVisible().catch(() => false);
      step('after-navigate', { url: page.url(), welcomeGateReplayed: gate });
      proof.welcomeGateReplayedAfterAtmosphereUnlock = gate;
      await shot('home_after_unlock');
    }
  } else blocker('experimental unlock button not visible', 'atm-unlock-button absent');
} catch (e) {
  blocker('script', e);
} finally {
  writeFileSync(join(PROOF, 'r023_a4_boot_u10.json'), JSON.stringify(proof, null, 2) + '\n');
  await ctx.close();
}
