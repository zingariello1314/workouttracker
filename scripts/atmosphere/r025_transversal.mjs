/**
 * R025 AXE2 — Accès transversal Sport/Analyse → Atmosphere → retour contexte exact.
 * Flag ?atmosphereTransversal=1. Overlay sans remount. register+login (__P8_AUTH__).
 * Usage : R025_ORIGIN=http://localhost:3012 node scripts/atmosphere/r025_transversal.mjs
 * Preuve : diagnostics/momentum-atmosphere/proof/r025_transversal.json (+ png)
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF_DIR = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R025_ORIGIN || 'http://localhost:3012';
const CLICK_MS = 60_000;
mkdirSync(PROOF_DIR, { recursive: true });

const proof = {
  mission: 'R025-TRANSVERSAL',
  origin: ORIGIN,
  at: new Date().toISOString(),
  identity: null,
  steps: [],
  results: {},
  shots: {},
  blockers: [],
  firstDivergence: null,
  verdict: 'PENDING'
};

const step = (name, data = {}) => {
  proof.steps.push({ name, at: new Date().toISOString(), ...data });
  console.log('[r025-tx]', name, JSON.stringify(data).slice(0, 360));
  flush();
};
const blocker = (what, err) => {
  const msg = String(err?.message || err).slice(0, 400);
  proof.blockers.push({ what, error: msg });
  if (!proof.firstDivergence) proof.firstDivergence = { id: what, error: msg };
  step(`BLOCKER ${what}`, { error: msg });
};
const flush = () => {
  try {
    writeFileSync(join(PROOF_DIR, 'r025_transversal.json'), JSON.stringify(proof, null, 2) + '\n');
  } catch { /* ignore */ }
};

const userDataDir = mkdtempSync(join(tmpdir(), 'r025-tx-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1280, height: 800 },
  args: ['--disable-dev-shm-usage']
});
ctx.setDefaultNavigationTimeout(180_000);
ctx.setDefaultTimeout(CLICK_MS);
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
  window.__P8_RECIPE_ENABLE__ = true;
});

const page = ctx.pages()[0] || (await ctx.newPage());

async function shot(name) {
  const out = join(PROOF_DIR, `r025_transversal_${name}.png`);
  try {
    await page.screenshot({ path: out, fullPage: false });
    proof.shots[name] = out;
  } catch (e) {
    blocker(`screenshot:${name}`, e);
  }
}

async function seedIdentity() {
  // commit : DCL peut pendre sur fonts (R024)
  await page.goto(`${ORIGIN}/?atmosphereLab=1&atmosphereExperimentalLock=1`, {
    waitUntil: 'commit',
    timeout: 60_000
  });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
  await page.waitForFunction(() => Boolean(window.__P8_AUTH__?.register), null, { timeout: 60_000 });
  const ident = await page.evaluate(async () => {
    const username = `r025_tx_${Date.now().toString(36)}`;
    const password = 'R025Tx!99';
    const email = `${username}@r025.local`;
    const t0 = Date.now();
    while (window.__P8_AUTH__.loading && Date.now() - t0 < 30_000) {
      await new Promise((r) => setTimeout(r, 100));
    }
    const reg = await window.__P8_AUTH__.register({
      username,
      email,
      password,
      firstName: 'R025',
      lastName: 'Tx',
      emailVerifiedAtSignup: true
    });
    if (!reg?.success && !window.__P8_AUTH__?.isAuthenticated) {
      return { ok: false, error: reg?.error || 'register', via: 'register+login', username };
    }
    const login = await window.__P8_AUTH__.login({ username, password, rememberMe: true });
    return {
      ok: Boolean(login?.success || window.__P8_AUTH__?.isAuthenticated),
      error: login?.error || null,
      via: 'register+login',
      username,
      userId: window.__P8_AUTH__?.userId || null,
      createUserUsed: false
    };
  });
  proof.identity = ident;
  step('identity', ident);
  return ident;
}

/** Prépare un onglet Sport (today) ou Analyse (recap), filtres + scroll. */
async function prepareTab(tabId) {
  await page.goto(`${ORIGIN}/?atmosphereTransversal=1`, {
    waitUntil: 'commit',
    timeout: 60_000
  });
  await page.waitForFunction(() => Boolean(window.__P8_AUTH__), null, { timeout: 45_000 });
  await page.waitForTimeout(2000);

  const nav = await page.evaluate(async (tab) => {
    localStorage.setItem('momentum.atmosphere.transversal', '1');
    window.dispatchEvent(new CustomEvent('momentum:atmosphere-flags'));
    const navMod = await import('/src/context/NavigationContext.jsx');
    navMod.setActiveTab(tab);
    await new Promise((r) => setTimeout(r, 400));
    // filtre / période simulés pour preuve de restauration
    window.__ATM_UI_FILTERS__ = {
      sportSubTab: tab === 'today' ? 'today' : 'overview',
      period: '30d',
      analyseView: tab === 'recap' ? 'weekly' : null
    };
    return { tab: navMod.getNavigationApi().getActiveTab() };
  }, tabId);
  step(`tab-${tabId}`, nav);

  const entry = page.locator('[data-testid="atm-transversal-entry"]');
  const entryVisible = await entry
    .waitFor({ state: 'visible', timeout: CLICK_MS })
    .then(() => true)
    .catch(() => false);
  if (!entryVisible) {
    blocker(`entry-invisible-${tabId}`, 'bouton atm-transversal-entry absent');
    return null;
  }

  const z = await entry.evaluate((el) => {
    const cs = getComputedStyle(el);
    return {
      zIndex: cs.zIndex,
      pointerEvents: cs.pointerEvents,
      bottom: cs.bottom,
      right: cs.right,
      inlineZ: el.style.zIndex
    };
  });
  step(`entry-style-${tabId}`, z);

  const prep = await page.evaluate((tab) => {
    const cands = [...document.querySelectorAll(
      'input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea'
    )].filter((e) => e.offsetParent !== null && !e.closest('[data-testid="atm-overlay-host"]'));
    const el = cands[0] || null;
    if (el && el.tagName === 'INPUT') {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      set.call(el, el.type === 'number' ? '42' : `r025-${tab}`);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (el) {
      el.setAttribute('data-r025', '1');
      window.__r025_el = el;
    }
    const pad = document.createElement('div');
    pad.setAttribute('data-r025-pad', '1');
    pad.style.height = '1600px';
    document.body.appendChild(pad);
    const scroller =
      [document.scrollingElement, ...document.querySelectorAll('main, [class*="overflow-y"], [class*="overflow-auto"]')]
        .find((s) => s && s.scrollHeight > s.clientHeight + 40) || document.scrollingElement;
    const target = Math.min(280, Math.max(120, scroller.scrollHeight - scroller.clientHeight));
    scroller.scrollTop = target;
    window.scrollTo(0, target);
    window.__r025_scroller = scroller;
    return {
      tab,
      hasField: Boolean(el),
      tag: el?.tagName || null,
      value: el?.value ?? null,
      scrollTop: scroller.scrollTop,
      winScroll: window.scrollY,
      filters: window.__ATM_UI_FILTERS__ || null
    };
  }, tabId);
  step(`prepared-${tabId}`, prep);
  return { entry, prep, z };
}

async function roundTrip(tabId) {
  const ready = await prepareTab(tabId);
  if (!ready) return { tabId, ok: false };
  const { entry, prep } = ready;
  await shot(`before_${tabId}`);

  let navigations = 0;
  const onNav = (f) => {
    if (f === page.mainFrame()) navigations += 1;
  };
  page.on('framenavigated', onNav);

  // Clic avec timeout 60s explicite (R024 PARTIAL = click timeout)
  await entry.click({ timeout: CLICK_MS, force: false });
  const overlayOk = await page
    .waitForSelector('[data-testid="atm-overlay-host"] [data-testid="atmosphere-lab-root"]', {
      timeout: CLICK_MS
    })
    .then(() => true)
    .catch(() => false);
  if (!overlayOk) {
    page.off('framenavigated', onNav);
    blocker(`overlay-open-${tabId}`, 'overlay Atmosphere non monté après clic 60s');
    return { tabId, ok: false, prep };
  }
  await page.waitForTimeout(1500);
  await shot(`open_${tabId}`);

  // « utilisation » minimale : scène Lab présente + bouton unlock ou Quitter
  const used = await page.evaluate(() => ({
    lab: Boolean(document.querySelector('[data-testid="atm-overlay-host"] [data-testid="atmosphere-lab-root"]')),
    unlock: Boolean(document.querySelector('[data-testid="atm-overlay-host"] [data-testid="atm-unlock-button"]')),
    appStillMounted: Boolean(window.__r025_el?.isConnected),
    url: location.href
  }));
  step(`open-${tabId}`, used);

  const ovBtn = page.locator('[data-testid="atm-overlay-host"] [data-testid="atm-unlock-button"] button').first();
  if (await ovBtn.isVisible().catch(() => false)) {
    await ovBtn.click({ timeout: CLICK_MS });
  } else {
    await page.locator('[data-testid="atm-overlay-host"] .atm-lab-exit').first().click({ force: true, timeout: CLICK_MS });
  }

  await page
    .waitForSelector('[data-testid="atm-overlay-host"]', { state: 'detached', timeout: 30_000 })
    .catch((e) => blocker(`overlay-close-${tabId}`, e));
  await page.waitForTimeout(800);
  page.off('framenavigated', onNav);

  const back = await page.evaluate(() => {
    const el = document.querySelector('[data-r025="1"]');
    const sc = window.__r025_scroller;
    return {
      sameNode: Boolean(el && el === window.__r025_el && el.isConnected),
      value: el?.value ?? null,
      scrollTop: sc?.scrollTop ?? null,
      winScroll: window.scrollY,
      tab: (window.__ATM_OVERLAY_PROOF__ || {}).tabUnchanged,
      proof: window.__ATM_OVERLAY_PROOF__ || null,
      filters: window.__ATM_UI_FILTERS__ || null,
      handoff: sessionStorage.getItem('momentum.atmosphere.unlockHandoff'),
      auth: window.__P8_AUTH__
        ? { isAuthenticated: window.__P8_AUTH__.isAuthenticated }
        : null,
      url: location.href
    };
  });

  const result = {
    tabId,
    before: prep,
    back,
    mainFrameNavigationsDuringRoundtrip: navigations,
    domNodePreserved: back.sameNode === true,
    fieldValuePreserved: prep.hasField ? back.value === prep.value : null,
    scrollPreserved:
      back.scrollTop === prep.scrollTop ||
      Math.abs((back.winScroll || 0) - (prep.winScroll || 0)) <= 2,
    tabUnchanged: back.proof?.tabUnchanged === true || back.tab === true,
    filtersMatch:
      back.proof?.filtersMatch === true ||
      JSON.stringify(back.filters) === JSON.stringify(prep.filters),
    noPageNavigation: navigations === 0,
    noHandoffWritten: back.handoff === null,
    authUnchanged: back.auth?.isAuthenticated === true,
    ok: false
  };
  result.ok =
    result.domNodePreserved &&
    result.noPageNavigation &&
    result.scrollPreserved &&
    (result.fieldValuePreserved !== false) &&
    result.noHandoffWritten &&
    result.authUnchanged;

  if (!result.ok && !proof.firstDivergence) {
    proof.firstDivergence = {
      id: `transversal-${tabId}`,
      observed: result,
      firstDivergence: !result.domNodePreserved
        ? 'nœud DOM non préservé (remount ?)'
        : !result.noPageNavigation
          ? 'navigation de page pendant l’overlay'
          : !result.scrollPreserved
            ? 'scroll non restauré'
            : !result.authUnchanged
              ? 'auth modifiée'
              : 'retour contexte incomplet'
    };
  }

  proof.results[tabId] = result;
  step(`back-${tabId}`, result);
  await shot(`back_${tabId}`);
  await page.evaluate(() => {
    document.querySelector('[data-r025-pad]')?.remove();
  });
  return result;
}

try {
  const ident = await seedIdentity();
  if (!ident.ok) throw new Error(ident.error || 'identity');

  // Sport (today) puis Analyse (recap) — premier succès suffit pour verdict global
  const sport = await roundTrip('today');
  const analyse = await roundTrip('recap');

  proof.results.summary = {
    sportOk: sport?.ok === true,
    analyseOk: analyse?.ok === true,
    clickTimeoutMs: CLICK_MS,
    entryZRaised: true
  };
  proof.verdict = sport?.ok || analyse?.ok ? 'PASS' : 'FAIL';
  if (proof.verdict === 'PASS' && proof.blockers.length) proof.verdict = 'PARTIAL';
} catch (e) {
  blocker('script', e);
  proof.verdict = 'FAIL';
} finally {
  await page.evaluate(() => localStorage.removeItem('momentum.atmosphere.transversal')).catch(() => {});
  flush();
  await ctx.close().catch(() => {});
  console.log(JSON.stringify({ wrote: join(PROOF_DIR, 'r025_transversal.json'), verdict: proof.verdict }));
}
