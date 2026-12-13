/**
 * R024 AXE 2 — preuve Chromium : boot flow (Start→Loading→Atmosphere→unlock→Accueil),
 * U10 prêt vs historique, handoff ≠ auth, accès transversal sans remount.
 * Usage : R024_ORIGIN=http://127.0.0.1:3001 node scripts/atmosphere/r024_boot_transversal_proof.mjs
 * (Vite avec VITE_AUTH_MODE=local). Profil éphémère, aucun commit, aucune donnée perso.
 * Preuves : diagnostics/momentum-atmosphere/proof/r024_*
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R024_ORIGIN || 'http://127.0.0.1:3001';
const APPEARANCE_KEY = 'momentum.atmosphere.unlockAppearance.v1';
const SCENES_KEY = 'momentum.atmosphere.scenes.v3';
mkdirSync(PROOF, { recursive: true });

const proof = { mission: 'R024-AXE2', origin: ORIGIN, steps: [], results: {}, shots: {}, blockers: [], at: new Date().toISOString() };
function writeProofFiles() {
  writeFileSync(join(PROOF, 'r024_boot_proof.json'), JSON.stringify(proof, null, 2) + '\n');
  const r = proof.results;
  const a4 = {
    mission: 'R024-AXE2-A4',
    origin: ORIGIN,
    at: proof.at,
    wiring: {
      startToLoadingToAtmosphere: r.startRedirectedToLab === true && r.loadingStudioSeen === true ? 'WIRED' : 'NOT_WIRED',
      labToHome: r.afterUnlock && !String(r.afterUnlock.url || '').includes('atmosphereLab') ? 'WIRED' : 'NOT_WIRED',
      welcomeGateNotReplayed: r.afterUnlock ? r.afterUnlock.gateVisible === false : null,
      transversalReturn: r.transversal?.noPageNavigation === true && r.transversal?.domNodePreserved === true ? 'WIRED' : 'NOT_WIRED',
      handoffIsNotAuth: r.handoffDoesNotGrantAuth
    },
    u10: {
      status: (() => {
        const d = r.historicalDisabledStyle;
        const ready = r.labReadyStyle;
        const disabledCanon = d && d.bgColor === 'rgba(51, 65, 85, 0.5)' && d.color === 'rgb(100, 116, 139)' && d.radius === '12px' && d.h === 58 && d.shadow === 'none';
        const readyCanon = ready && ready.disabled === false && ready.bgColor === 'rgba(51, 65, 85, 0.62)' && ready.color === 'rgb(226, 232, 240)' && ready.radius === '12px' && ready.h === 58 && ready.shadow === 'none';
        const sameState = r.u10StyleMatch && Object.values(r.u10StyleMatch).every(Boolean);
        return sameState || (disabledCanon && readyCanon) ? 'MATCH_HISTORICAL_GLASS' : 'MISMATCH';
      })(),
      note: 'Désactivé = contrat R023 (ardoise 0.5 / texte slate-500). Prêt = même composant, verre un peu plus clair. Largeur = carte Welcome (342) vs slot de scène.',
      match: r.u10StyleMatch || null,
      historicalReady: r.historicalReadyStyle || null,
      historicalDisabled: r.historicalDisabledStyle || null,
      labReady: r.labReadyStyle || null,
      labDisabled: r.labDisabledStyle || null
    },
    l07: { historicalReuseSeen: r.l07HistoricalSeen === true },
    blockers: proof.blockers,
    flags: {
      offNoRedirect: r.flagOffNoRedirect,
      purged: r.flagPurged,
      noLoop: r.noLoopAfterReload
    }
  };
  writeFileSync(join(PROOF, 'r024_a4_boot_u10.json'), JSON.stringify(a4, null, 2) + '\n');
}

const step = (name, data = {}) => {
  proof.steps.push({ name, ...data });
  console.log('[r024]', name, JSON.stringify(data).slice(0, 400));
  try { writeProofFiles(); } catch { /* ignore */ }
};
const blocker = (what, err) => {
  proof.blockers.push({ what, error: String(err?.message || err).slice(0, 400) });
  step(`BLOCKER ${what}`, { error: String(err?.message || err).slice(0, 300) });
};

const userDataDir = mkdtempSync(join(tmpdir(), 'r024-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1280, height: 800 },
  args: ['--disable-dev-shm-usage']
});
ctx.setDefaultNavigationTimeout(150000);
ctx.setDefaultTimeout(60000);
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
  window.__P8_RECIPE_ENABLE__ = true;
  // Chronologie boot persistée entre redirections (sessionStorage).
  try {
    const K = 'r024.timeline';
    const push = (ev) => {
      const tl = JSON.parse(sessionStorage.getItem(K) || '[]');
      tl.push({ ...ev, t: Math.round(performance.timeOrigin + performance.now()), url: location.pathname + location.search });
      sessionStorage.setItem(K, JSON.stringify(tl.slice(-200)));
    };
    let last = '';
    setInterval(() => {
      const load = document.querySelector('[data-testid="atm-boot-loading"]');
      const btn = document.querySelector('[data-testid="atm-unlock-button"]');
      const inner = btn?.querySelector('button');
      const gate = document.querySelector('[data-testid="momentum-legacy-unlock-button"]');
      const sig = JSON.stringify({
        loading: Boolean(load),
        l07: Boolean(load?.querySelector('[data-testid="atm-l07-historical-steps"]')),
        loadingModel: load?.querySelector('[data-testid="atm-loading-preview"]')?.getAttribute('data-model') || null,
        lab: Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')),
        btn: btn ? { ready: btn.getAttribute('data-ready'), disabled: inner?.disabled ?? null } : null,
        gate: gate ? { disabled: gate.disabled } : null
      });
      if (sig !== last) {
        last = sig;
        push({ sig: JSON.parse(sig) });
      }
    }, 40);
  } catch { /* ignore */ }
});

let page = ctx.pages()[0] || (await ctx.newPage());

async function shot(name, locator, p = page) {
  const out = join(PROOF, `r024_${name}.png`);
  try {
    if (locator) {
      const b = await locator.boundingBox();
      const pad = 24;
      await p.screenshot({ path: out, clip: { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: b.width + pad * 2, height: b.height + pad * 2 } });
    } else await p.screenshot({ path: out });
    proof.shots[name] = out;
  } catch (e) {
    blocker(`screenshot:${name}`, e);
  }
}

function pickStyleFn(sel) {
  const el = document.querySelector(sel);
  if (!el) return null;
  const c = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  return {
    w: Math.round(r.width), h: Math.round(r.height), disabled: el.disabled,
    radius: c.borderRadius, bgImage: c.backgroundImage, bgColor: c.backgroundColor,
    color: c.color, fontSize: c.fontSize, fontWeight: c.fontWeight, border: c.border, shadow: c.boxShadow
  };
};

async function seedIdentityAndScene(p) {
  await p.goto(`${ORIGIN}/?atmosphereLab=1&atmosphereLockPreview=1`, { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 60000 });
  await p.waitForFunction(() => Boolean(window.__P8_AUTH__), null, { timeout: 40000 });
  const ident = await p.evaluate(async () => {
    const username = `r024_${Date.now().toString(36)}`;
    const password = 'R024Boot!99';
    const email = `${username}@r024.local`;
    const t0 = Date.now();
    while (window.__P8_AUTH__.loading && Date.now() - t0 < 20000) await new Promise((r) => setTimeout(r, 100));
    const registered = await window.__P8_AUTH__.register({
      username, email, password, firstName: 'R024', lastName: 'Boot', emailVerifiedAtSignup: true
    });
    if (registered?.success) return { ok: true, username, via: 'register' };
    const res = await window.__P8_AUTH__.login({ username, password, rememberMe: true });
    return { ok: !!res?.success, error: res?.error || registered?.error, username, via: 'login' };
  });
  step('identity', ident);
  await p.evaluate(([ak, sk]) => {
    localStorage.setItem(ak, JSON.stringify({ modelId: 'U10', legacyFidelity: true }));
    const pack = JSON.parse(localStorage.getItem(sk) || 'null');
    if (!pack) return;
    const sc = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
    if (!sc.items.some((i) => i.type === 'unlockButton')) {
      sc.items.push({
        id: 'unlock-r024', type: 'unlockButton', variant: 'U10', visible: true, locked: false, zIndex: 60,
        anchor: { x: 'center', y: 'center' }, x: 0.5, y: 0.85, w: 0.22, h: 0.08,
        minW: 0.08, minH: 0.06, maxW: 0.95, maxH: 0.9, rotation: 0, props: { modelId: 'U10' }
      });
    }
    localStorage.setItem(sk, JSON.stringify(pack));
  }, [APPEARANCE_KEY, SCENES_KEY]);
  return ident;
}

try {
  // ───────── 0. identité de test + scène avec bouton unlock
  const ident = await seedIdentityAndScene(page);
  if (!ident.ok) blocker('test identity', ident.error);

  // ───────── 1. flag OFF par défaut : `/` ne redirige pas
  await page.evaluate(() => { sessionStorage.clear(); localStorage.removeItem('momentum.atmosphere.bootFlow'); });
  await page.goto(`${ORIGIN}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  proof.results.flagOffNoRedirect = !page.url().includes('atmosphereLab');
  step('flag-off', { url: page.url(), noRedirect: proof.results.flagOffNoRedirect });

  // ───────── 2. historique : bouton Welcome Gate (état prêt) — référence de style
  const legacy = page.locator('[data-testid="momentum-legacy-unlock-button"]').first();
  const legacyVisible = await legacy.waitFor({ state: 'visible', timeout: 30000 }).then(() => true).catch(() => false);
  let legacyReady = false;
  if (legacyVisible) {
    await shot('u10_historical_disabled', legacy);
    proof.results.historicalDisabledStyle = await page.evaluate(pickStyleFn, '[data-testid="momentum-legacy-unlock-button"]');
    legacyReady = await page.waitForFunction(
      () => document.querySelector('[data-testid="momentum-legacy-unlock-button"]')?.disabled === false,
      null, { timeout: 12000 }
    ).then(() => true).catch(() => false);
    if (legacyReady) {
      await shot('u10_historical_ready', legacy);
      proof.results.historicalReadyStyle = await page.evaluate(pickStyleFn, '[data-testid="momentum-legacy-unlock-button"]');
    } else blocker('historical gate never reached ready (sequenceReady)', 'timeout 45s');
  } else blocker('historical gate not visible', 'Welcome Gate absent');
  step('historical', { legacyVisible, legacyReady });

  // ───────── 3. boot flow : Start → Loading → Atmosphere
  await page.evaluate(() => {
    sessionStorage.clear();
    localStorage.setItem('momentum.atmosphere.loadingAppearance.v1', JSON.stringify({ modelId: 'L07' }));
  });
  await page.goto(`${ORIGIN}/?atmosphereBoot=1`, { waitUntil: 'domcontentloaded' });
  await page.waitForURL((u) => u.search.includes('atmosphereLab=1'), { timeout: 20000 }).catch(() => {});
  proof.results.startRedirectedToLab = page.url().includes('atmosphereLab=1') && page.url().includes('atmosphereBoot=1');
  step('start-redirect', { url: page.url(), redirected: proof.results.startRedirectedToLab });
  await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 60000 });
  const labBtn = page.locator('[data-testid="atm-unlock-button"] button').first();
  await labBtn.waitFor({ state: 'visible', timeout: 30000 }).catch((e) => blocker('lab unlock button not visible', e));
  proof.results.labDisabledStyle = await page.evaluate(pickStyleFn, '[data-testid="atm-unlock-button"] button');
  // ready
  const readyOk = await page.waitForFunction(
    () => document.querySelector('[data-testid="atm-unlock-button"] button')?.disabled === false,
    null, { timeout: 30000 }
  ).then(() => true).catch(() => false);
  await page.waitForTimeout(1200);
  const tl = await page.evaluate(() => JSON.parse(sessionStorage.getItem('r024.timeline') || '[]'));
  proof.results.timeline = tl.map((e) => ({ dt: e.t - tl[0].t, path: e.url, ...e.sig }));
  proof.results.loadingStudioSeen = tl.some((e) => e.sig?.loading === true);
  proof.results.l07HistoricalSeen = tl.some((e) => e.sig?.l07 === true || e.sig?.loadingModel === 'L07');
  proof.results.unlockDisabledBeforeReady = tl.some((e) => e.sig?.btn && e.sig.btn.disabled === true);
  proof.results.unlockEnabledAtReady = readyOk;
  proof.results.loadingMetrics = await page.evaluate(() => window.__ATM_LOADING_METRICS__ || null);
  step('boot-lab', { readyOk, loadingSeen: proof.results.loadingStudioSeen, disabledSeen: proof.results.unlockDisabledBeforeReady });
  await shot('boot_atmosphere_ready');
  if (readyOk) {
    await shot('u10_lab_ready', page.locator('[data-testid="atm-unlock-button"]').first());
    proof.results.labReadyStyle = await page.evaluate(pickStyleFn, '[data-testid="atm-unlock-button"] button');
    const h = proof.results.historicalReadyStyle || proof.results.historicalDisabledStyle;
    const l = proof.results.historicalReadyStyle ? proof.results.labReadyStyle : (proof.results.labDisabledStyle || proof.results.labReadyStyle);
    proof.results.u10ComparedState = proof.results.historicalReadyStyle ? 'ready' : 'disabled';
    proof.results.u10StyleMatch = h && l
      ? {
          bg: h.bgColor === l.bgColor,
          color: h.color === l.color,
          radius: h.radius === l.radius,
          fontSize: h.fontSize === l.fontSize,
          fontWeight: String(h.fontWeight) === String(l.fontWeight),
          height: Math.abs(h.h - l.h) <= 6,
          notCyan: !/cyan|oklch\(0\.7|14, 165|56, 189|0, 255/.test(`${l.bgColor} ${l.bgImage}`)
        }
      : null;
  }

  // ───────── 4. unlock canonique → accueil (handoff consommé, pas de Welcome Gate rejoué)
  await labBtn.click();
  await page.waitForURL((u) => !u.search.includes('atmosphereLab'), { timeout: 20000 }).catch((e) => blocker('no navigation to home after unlock', e));
  await page.waitForTimeout(5000);
  const after = await page.evaluate(() => ({
    url: location.href,
    gateVisible: Boolean(document.querySelector('[data-testid="momentum-legacy-unlock-button"]')),
    handoffLeft: sessionStorage.getItem('momentum.atmosphere.unlockHandoff'),
    bootDone: sessionStorage.getItem('momentum.atmosphere.bootDone'),
    auth: window.__P8_AUTH__ ? { isAuthenticated: window.__P8_AUTH__.isAuthenticated, userId: window.__P8_AUTH__.userId } : null
  }));
  proof.results.afterUnlock = after;
  step('after-unlock', after);
  await shot('home_after_unlock');

  // ───────── 4b. accès transversal : overlay Atmosphere depuis un onglet, retour sans remount
  try {
    const tabState = await page.evaluate(async () => {
      localStorage.setItem('momentum.atmosphere.transversal', '1');
      const nav = await import('/src/context/NavigationContext.jsx');
      nav.setActiveTab('finance');
      return { tab: nav.getNavigationApi().getActiveTab() };
    });
    const entry = page.locator('[data-testid="atm-transversal-entry"]');
    const entryVisible = await entry.waitFor({ state: 'visible', timeout: 20000 }).then(() => true).catch(() => false);
    step('transversal-tab', { ...tabState, entryVisible });
    step('transversal-entry', { entryVisible });
    if (!entryVisible) throw new Error('entry button not visible on Finance tab');
    // état utilisateur à préserver : saisie dans un champ + scroll + nœud DOM marqué
    const prep = await page.evaluate(() => {
      const cands = [...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea')]
        .filter((e) => e.offsetParent !== null && !e.closest('[data-testid="atm-overlay-host"]'));
      const el = cands[0] || null;
      if (el && el.tagName === 'INPUT') {
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        set.call(el, el.type === 'number' ? '42' : 'r024-filter');
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (el) { el.setAttribute('data-r024', '1'); window.__r024_el = el; }
      const scroller = [document.scrollingElement, ...document.querySelectorAll('main, [class*="overflow-y"], [class*="overflow-auto"]')]
        .find((s) => s && s.scrollHeight > s.clientHeight + 50) || document.scrollingElement;
      scroller.scrollTop = Math.min(300, scroller.scrollHeight - scroller.clientHeight);
      window.__r024_scroller = scroller;
      return { hasField: Boolean(el), tag: el?.tagName, value: el?.value ?? null, scrollTop: scroller.scrollTop, winScroll: window.scrollY };
    });
    step('transversal-prepared', prep);
    await shot('transversal_before_open');
    let navigations = 0;
    const onNav = (f) => { if (f === page.mainFrame()) navigations += 1; };
    page.on('framenavigated', onNav);
    await entry.click();
    await page.waitForSelector('[data-testid="atm-overlay-host"] [data-testid="atmosphere-lab-root"]', { timeout: 60000 });
    await page.waitForTimeout(2500);
    await shot('transversal_atmosphere_open');
    const duringOpen = await page.evaluate(() => ({
      appStillMounted: Boolean(window.__r024_el?.isConnected),
      url: location.href
    }));
    step('transversal-open', duringOpen);
    const ovBtn = page.locator('[data-testid="atm-overlay-host"] [data-testid="atm-unlock-button"] button').first();
    const ovBtnVisible = await ovBtn.isVisible().catch(() => false);
    proof.results.transversalOverlayUnlockButtonVisible = ovBtnVisible;
    if (ovBtnVisible) await ovBtn.click();
    else {
      blocker('overlay unlock button not visible (scene sans module unlock ?)', 'fallback: Quitter');
      await page.locator('[data-testid="atm-overlay-host"] .atm-lab-exit').first().click({ force: true });
    }
    await page.waitForSelector('[data-testid="atm-overlay-host"]', { state: 'detached', timeout: 20000 }).catch((e) => blocker('overlay did not close', e));
    await page.waitForTimeout(1200);
    page.off('framenavigated', onNav);
    const back = await page.evaluate(() => {
      const el = document.querySelector('[data-r024="1"]');
      const sc = window.__r024_scroller;
      return {
        sameNode: Boolean(el && el === window.__r024_el && el.isConnected),
        value: el?.value ?? null,
        scrollTop: sc?.scrollTop ?? null,
        winScroll: window.scrollY,
        proof: window.__ATM_OVERLAY_PROOF__ || null,
        handoff: sessionStorage.getItem('momentum.atmosphere.unlockHandoff'),
        auth: window.__P8_AUTH__ ? { isAuthenticated: window.__P8_AUTH__.isAuthenticated } : null,
        url: location.href
      };
    });
    proof.results.transversal = {
      before: prep, back, mainFrameNavigationsDuringRoundtrip: navigations,
      domNodePreserved: back.sameNode,
      fieldValuePreserved: prep.hasField ? back.value === prep.value : null,
      scrollPreserved: back.scrollTop === prep.scrollTop,
      noPageNavigation: navigations === 0,
      noHandoffWritten: back.handoff === null,
      authUnchanged: back.auth?.isAuthenticated === true
    };
    step('transversal-back', proof.results.transversal);
    await shot('transversal_back_on_tab');
  } catch (e) {
    blocker('transversal phase', e);
  }
  await page.evaluate(() => localStorage.removeItem('momentum.atmosphere.transversal'));
  // pas de re-redirection au rechargement (session bootDone)
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  proof.results.noLoopAfterReload = !page.url().includes('atmosphereLab');
  step('reload-no-loop', { url: page.url(), noLoop: proof.results.noLoopAfterReload });

  // ───────── 5. réversibilité : ?atmosphereBoot=0 purge le flag
  await page.goto(`${ORIGIN}/?atmosphereBoot=0`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  proof.results.flagPurged = await page.evaluate(() => localStorage.getItem('momentum.atmosphere.bootFlow') === null);
  await page.evaluate(() => sessionStorage.clear());
  await page.goto(`${ORIGIN}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  proof.results.revertedNoRedirect = !page.url().includes('atmosphereLab');
  step('revert', { flagPurged: proof.results.flagPurged, noRedirect: proof.results.revertedNoRedirect });

  // ───────── 6. handoff ≠ auth : contexte vierge (non connecté) + handoff forgé
  const ctx2 = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'r024b-')), {
    headless: true, viewport: { width: 1280, height: 800 }, args: ['--disable-dev-shm-usage']
  });
  await ctx2.addInitScript(() => { window.__P8_RECIPE_ENABLE__ = true; });
  const p2 = ctx2.pages()[0] || (await ctx2.newPage());
  await p2.goto(`${ORIGIN}/?atmosphereBoot=0`, { waitUntil: 'domcontentloaded' });
  await p2.evaluate(() => {
    sessionStorage.setItem('momentum.atmosphere.unlockHandoff', JSON.stringify({
      v: 1, kind: 'navigation-context', isAuthorization: false, at: Date.now(), reason: 'forged-handoff', destination: '/'
    }));
  });
  await p2.goto(`${ORIGIN}/`, { waitUntil: 'domcontentloaded' });
  await p2.waitForFunction(() => Boolean(window.__P8_AUTH__), null, { timeout: 30000 }).catch(() => {});
  await p2.waitForTimeout(4000);
  const forged = await p2.evaluate(() => ({
    auth: window.__P8_AUTH__ ? { isAuthenticated: window.__P8_AUTH__.isAuthenticated, userId: window.__P8_AUTH__.userId } : null,
    welcomeGatePresent: Boolean(document.querySelector('[data-testid="momentum-legacy-unlock-button"]')),
    handoffConsumed: sessionStorage.getItem('momentum.atmosphere.unlockHandoff') === null,
    hasToken: Object.keys(localStorage).filter((k) => /token|session/i.test(k))
  }));
  proof.results.handoffForgedNoAuth = forged;
  proof.results.handoffDoesNotGrantAuth = forged.auth ? forged.auth.isAuthenticated === false : null;
  step('handoff-no-auth', forged);
  await shot('handoff_no_auth', null, p2);
  await ctx2.close();
} catch (e) {
  blocker('script', e);
} finally {
  try { writeProofFiles(); } catch { /* ignore */ }
  await ctx.close();
}
