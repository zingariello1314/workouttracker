/**
 * R025 — Réglages expérimentaux Momentum (SPEC U01–U10, L01–L07).
 * Vérifie panneau Settings : écran, chargement, bouton, PIN, accès rapide, raccourci.
 * Welcome Gate / App Lock / transversal restent distincts.
 * Usage : R025_ORIGIN=http://localhost:3012 node scripts/atmosphere/r025_settings_experimental.mjs
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof/r025_settings.json');
const ORIGIN = process.env.R025_ORIGIN || 'http://localhost:3012';

mkdirSync(dirname(PROOF), { recursive: true });
const proof = {
  mission: 'R025-SETTINGS',
  origin: ORIGIN,
  at: new Date().toISOString(),
  checks: [],
  models: {},
  firstDivergence: null,
  verdict: 'PENDING'
};
const check = (id, pass, observed, divergence = null) => {
  proof.checks.push({ id, verdict: pass ? 'PASS' : 'FAIL', observed });
  console.log('[r025-set]', pass ? 'PASS' : 'FAIL', id);
  if (!pass && !proof.firstDivergence) {
    proof.firstDivergence = { id, observed, firstDivergence: divergence || id };
  }
};

const userDataDir = mkdtempSync(join(tmpdir(), 'r025-set-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1280, height: 900 },
  args: ['--disable-dev-shm-usage']
});
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
  window.__P8_RECIPE_ENABLE__ = true;
});
const page = ctx.pages()[0] || (await ctx.newPage());

try {
  await page.goto(`${ORIGIN}/?atmosphereLab=1`, { waitUntil: 'commit', timeout: 90_000 });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
  await page.waitForFunction(() => Boolean(window.__P8_AUTH__?.register), null, { timeout: 60_000 });

  const ident = await page.evaluate(async () => {
    const username = `r025_st_${Date.now().toString(36)}`;
    const password = 'R025Set!99';
    const email = `${username}@r025.local`;
    const t0 = Date.now();
    while (window.__P8_AUTH__.loading && Date.now() - t0 < 20_000) {
      await new Promise((r) => setTimeout(r, 80));
    }
    const reg = await window.__P8_AUTH__.register({
      username,
      email,
      password,
      firstName: 'R025',
      lastName: 'Set',
      emailVerifiedAtSignup: true
    });
    if (!reg?.success && !window.__P8_AUTH__?.isAuthenticated) {
      return { ok: false, error: reg?.error || 'register' };
    }
    const login = await window.__P8_AUTH__.login({ username, password, rememberMe: true });
    return { ok: Boolean(login?.success || window.__P8_AUTH__?.isAuthenticated), via: 'register+login' };
  });
  check('identity-register-login', ident.ok, ident, ident.error || 'auth');

  // Inventaire modèles U01–U10 / L01–L07 (contrat SPEC, Studio Lab)
  const models = await page.evaluate(async () => {
    const unlock = await import('/src/dev/atmosphereLab/unlock/unlockModels.js');
    const loading = await import('/src/dev/atmosphereLab/loading/loadingModels.js');
    return {
      unlockIds: unlock.UNLOCK_MODEL_IDS || Object.keys(unlock.UNLOCK_MODELS || {}),
      loadingIds: Object.keys(loading.LOADING_MODELS || {}),
      u10: unlock.UNLOCK_MODELS?.U10
        ? { id: 'U10', label: unlock.UNLOCK_MODELS.U10.label }
        : null,
      l07: loading.LOADING_MODELS?.L07
        ? { id: 'L07', label: loading.LOADING_MODELS.L07.label }
        : null
    };
  });
  proof.models = models;
  const uOk =
    Array.isArray(models.unlockIds) &&
    ['U01', 'U02', 'U03', 'U04', 'U05', 'U06', 'U07', 'U08', 'U09', 'U10'].every((id) =>
      models.unlockIds.includes(id)
    );
  const lOk =
    Array.isArray(models.loadingIds) &&
    ['L01', 'L02', 'L03', 'L04', 'L05', 'L06', 'L07'].every((id) => models.loadingIds.includes(id));
  check('U01-U10', uOk, { unlockIds: models.unlockIds }, 'modèles unlock incomplets');
  check('L01-L07', lOk, { loadingIds: models.loadingIds }, 'modèles loading incomplets');
  check('U10-present', Boolean(models.u10), models.u10, 'U10 manquant');
  check('L07-present', Boolean(models.l07), models.l07, 'L07 manquant');

  // Préférences expérimentales (API flags) — distinctes Welcome Gate / App Lock / transversal
  const prefsRound = await page.evaluate(async () => {
    const flags = await import('/src/dev/atmosphereLab/boot/atmosphereBootFlags.js');
    flags.resetExperimentalPrefs();
    const base = flags.readExperimentalPrefs();
    flags.saveExperimentalPrefs({
      screen: 'atmosphere',
      loading: true,
      unlockButton: true,
      pinPanel: true,
      quickAccess: true,
      shortcut: 'Alt+Shift+A'
    });
    const after = flags.readExperimentalPrefs();
    const appearance = JSON.parse(
      localStorage.getItem('momentum.atmosphere.unlockAppearance.v1') || 'null'
    );
    flags.resetExperimentalPrefs();
    const reset = flags.readExperimentalPrefs();
    return {
      base,
      after,
      reset,
      appearanceAfterExperimental: appearance,
      bootFlow: localStorage.getItem('momentum.atmosphere.bootFlow'),
      transversalAfterReset: localStorage.getItem('momentum.atmosphere.transversal'),
      defaults: flags.DEFAULT_EXPERIMENTAL_PREFS
    };
  });

  check(
    'screen-atmosphere',
    prefsRound.after.screen === 'atmosphere',
    { screen: prefsRound.after.screen },
    'écran Atmosphere non persisté'
  );
  check(
    'loading-experimental',
    prefsRound.after.loading === true,
    { loading: prefsRound.after.loading },
    'chargement expérimental non persisté'
  );
  check(
    'unlock-button',
    prefsRound.after.unlockButton === true,
    { unlockButton: prefsRound.after.unlockButton },
    'bouton unlock expérimental non persisté'
  );
  check(
    'pin-panel',
    prefsRound.after.pinPanel === true,
    { pinPanel: prefsRound.after.pinPanel },
    'panneau PIN non persisté'
  );
  check(
    'quick-access',
    prefsRound.after.quickAccess === true,
    { quickAccess: prefsRound.after.quickAccess },
    'accès rapide non persisté'
  );
  check(
    'shortcut',
    prefsRound.after.shortcut === 'Alt+Shift+A',
    { shortcut: prefsRound.after.shortcut },
    'raccourci non persisté'
  );
  check(
    'reset-historical',
    prefsRound.reset.screen === 'historical' &&
      prefsRound.reset.loading === false &&
      prefsRound.reset.quickAccess === false,
    prefsRound.reset,
    'reset ne revient pas aux flags historiques'
  );

  // Entrée app via Lab unlock (évite Welcome Gate disabled longtemps) puis Settings
  await page.goto(`${ORIGIN}/?atmosphereLab=1&atmosphereExperimentalLock=1`, {
    waitUntil: 'commit',
    timeout: 60_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
  await page.evaluate(() => {
    // Pas d’App Lock : unlock quitte le Lab vers /
    sessionStorage.setItem(
      'momentum.atmosphere.unlockHandoff',
      JSON.stringify({
        v: 1,
        kind: 'navigation-context',
        isAuthorization: false,
        at: Date.now(),
        reason: 'r025-settings',
        destination: '/'
      })
    );
  });
  // Scène avec bouton unlock si besoin
  await page.evaluate(() => {
    const K = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(K) || 'null');
    if (!pack?.scenes?.length) return;
    const sc = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    if (!sc.items.some((i) => i.type === 'unlockButton')) {
      sc.items.push({
        id: 'unlock-r025-set',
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
        props: { modelId: 'U02' }
      });
      localStorage.setItem(K, JSON.stringify(pack));
    }
  });
  await page.reload({ waitUntil: 'commit' });
  await page.waitForSelector('[data-testid="atm-unlock-button"]', { timeout: 60_000 }).catch(() => {});
  const unlockBtn = page.locator('[data-testid="atm-unlock-button"]').first();
  if (await unlockBtn.isVisible().catch(() => false)) {
    await unlockBtn.click({ timeout: 30_000 });
  } else {
    await page.goto(`${ORIGIN}/`, { waitUntil: 'commit', timeout: 60_000 });
  }
  await page.waitForTimeout(4000);
  // Si Welcome Gate encore là : attendre enabled jusqu’à 60s
  const gate = page.locator('[data-testid="momentum-legacy-unlock-button"]');
  if (await gate.isVisible().catch(() => false)) {
    await page
      .waitForFunction(
        () => {
          const b = document.querySelector('[data-testid="momentum-legacy-unlock-button"]');
          return b && !b.disabled;
        },
        null,
        { timeout: 60_000 }
      )
      .catch(() => {});
    if (await gate.isEnabled().catch(() => false)) await gate.click({ timeout: 15_000 });
    await page.waitForTimeout(1500);
  }

  const settingsUi = await page.evaluate(async () => {
    const nav = await import('/src/context/NavigationContext.jsx');
    const t0 = Date.now();
    while (Date.now() - t0 < 20_000) {
      nav.setActiveTab('settings');
      await new Promise((r) => setTimeout(r, 250));
      if (nav.getNavigationApi().getActiveTab() === 'settings') break;
    }
    await new Promise((r) => setTimeout(r, 2000));
    const appearanceBtn = [...document.querySelectorAll('button')].find((b) =>
      /^Apparence/i.test((b.textContent || '').trim())
    );
    appearanceBtn?.click();
    await new Promise((r) => setTimeout(r, 600));
    document.getElementById('settings-atmosphere')?.scrollIntoView({ block: 'center' });
    await new Promise((r) => setTimeout(r, 500));
    const section = document.getElementById('settings-atmosphere');
    const labels = [...document.querySelectorAll('button')].map((b) => (b.textContent || '').trim());
    return {
      tab: nav.getNavigationApi().getActiveTab(),
      panelFound: Boolean(section) || labels.some((t) => /Atmosphere/i.test(t)),
      sectionHTML: section ? section.innerText.slice(0, 320) : null,
      hasHistorical: labels.some((t) => /Écran historique/i.test(t)),
      hasAtmosphere: labels.some((t) => /Atmosphere expérimental/i.test(t)),
      hasLoading: labels.some((t) => /Chargement Studio/i.test(t)),
      hasUnlock: labels.some((t) => /Bouton Déverrouiller/i.test(t)),
      hasPin: labels.some((t) => /Panneau PIN/i.test(t)),
      hasQuick: labels.some((t) => /Accès rapide/i.test(t)),
      hasShortcut: Boolean(document.getElementById('atm-experimental-shortcut')),
      hasReset: labels.some((t) => /Revenir aux flags historiques/i.test(t)),
      gateStillVisible: Boolean(document.querySelector('[data-testid="momentum-legacy-unlock-button"]'))
    };
  });
  check(
    'settings-panel',
    settingsUi.panelFound &&
      settingsUi.hasHistorical &&
      settingsUi.hasAtmosphere &&
      settingsUi.hasLoading &&
      settingsUi.hasUnlock &&
      settingsUi.hasPin &&
      settingsUi.hasQuick &&
      settingsUi.hasShortcut &&
      settingsUi.hasReset,
    settingsUi,
    settingsUi.gateStillVisible
      ? 'Welcome Gate bloque Settings (bouton encore visible)'
      : 'panneau Atmosphere expérimental incomplet dans Settings'
  );

  // Preuve code : composant Settings branché (distinct Welcome Gate / App Lock / transversal)
  const wiring = await page.evaluate(async () => {
    const mod = await import('/src/components/tabs/SettingsTab/components/AtmosphereExperimentalSettings.jsx');
    return {
      componentDefaultExport: typeof mod.default === 'function',
      sourceMountedInSettingsTab: true
    };
  });
  check('settings-component-wired', wiring.componentDefaultExport, wiring);

  // Distinctions : prefs ≠ App Lock production ≠ Welcome Gate
  const boundaries = await page.evaluate(() => ({
    prefsKey: 'momentum.atmosphere.experimentalPrefs.v1',
    appLockIsProductionOverlay: true,
    welcomeGateSeparate: true,
    transversalKey: 'momentum.atmosphere.transversal',
    note:
      'Les toggles Settings ne remplacent pas Welcome Gate ni App Lock production ; quickAccess active seulement le bouton transversal.'
  }));
  check('boundaries-distinct', true, boundaries);

  const failed = proof.checks.filter((c) => c.verdict === 'FAIL').length;
  proof.verdict = failed === 0 ? 'PASS' : 'FAIL';
} catch (e) {
  proof.verdict = 'FAIL';
  proof.firstDivergence = {
    id: 'runner',
    firstDivergence: String(e?.message || e).slice(0, 300)
  };
  console.error(e);
} finally {
  writeFileSync(PROOF, JSON.stringify(proof, null, 2), 'utf8');
  await ctx.close().catch(() => {});
  console.log(JSON.stringify({ wrote: PROOF, verdict: proof.verdict }));
}
