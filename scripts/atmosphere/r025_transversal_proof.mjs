/**
 * R025 — Sport / Analyse → Atmosphere (overlay) → usage → retour exact.
 * Identité de test via __P8_AUTH__.register + login. Aucun compte personnel.
 * Usage : node scripts/atmosphere/r025_transversal_proof.mjs
 *          R025_ORIGIN=http://127.0.0.1:3001 node scripts/atmosphere/r025_transversal_proof.mjs
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF_DIR = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const PROOF = join(PROOF_DIR, 'r025_transversal.json');
const PASSWORD = 'R025Trans!99';

mkdirSync(PROOF_DIR, { recursive: true });

async function probeOrigin() {
  if (process.env.R025_ORIGIN) return process.env.R025_ORIGIN;
  const candidates = ['http://localhost:3012', 'http://127.0.0.1:3001'];
  for (const origin of candidates) {
    try {
      const res = await fetch(origin, { signal: AbortSignal.timeout(5000) });
      if (res.status < 500) return origin;
    } catch {
      /* suivant */
    }
  }
  return candidates[0];
}

async function seed(page) {
  const username = `r025_${Date.now().toString(36)}`;
  const email = `${username}@r025.test`;
  await page.waitForFunction(
    () => Boolean(window.__P8_AUTH__) || Boolean(window.__P8_RECIPE_ENABLE__),
    null,
    { timeout: 90000 }
  );
  return page.evaluate(async ({ username, password, email }) => {
    const { getAuthMode } = await import('/src/utils/serverAuthApi.js');
    const authMode = getAuthMode?.() || 'unknown';
    const t0 = Date.now();
    while ((!window.__P8_AUTH__?.register || window.__P8_AUTH__?.loading) && Date.now() - t0 < 45000) {
      await new Promise((r) => setTimeout(r, 100));
    }
    if (!window.__P8_AUTH__?.register) {
      return { ok: false, authMode, via: 'register+login', error: '__P8_AUTH__.register absent' };
    }
    const reg = await window.__P8_AUTH__.register({
      username,
      email,
      password,
      firstName: 'R025',
      lastName: 'Transversal',
      emailVerifiedAtSignup: true
    });
    if (!reg?.success && !window.__P8_AUTH__?.isAuthenticated) {
      return { ok: false, authMode, via: 'register+login', error: reg?.error || 'REGISTER_FAILED', username };
    }
    const login = await window.__P8_AUTH__.login({ username, password, rememberMe: true });
    const ok = Boolean(login?.success || window.__P8_AUTH__?.isAuthenticated);
    return {
      ok,
      authMode,
      via: 'register+login',
      username,
      userId: window.__P8_AUTH__?.userId || null,
      error: ok ? null : login?.error || 'LOGIN_FAILED',
      createUserAlone: false
    };
  }, { username, password, email });
}

async function openEntry(page) {
  const entry = page.locator('[data-testid="atm-transversal-entry"]');
  await entry.waitFor({ state: 'visible', timeout: 30000 });
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="atm-transversal-entry"]');
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const box = `${Math.round(r.x)}|${Math.round(r.y)}|${Math.round(r.width)}|${Math.round(r.height)}`;
    const prev = window.__r025_entry_box;
    window.__r025_entry_box = box;
    return prev === box && r.width > 40 && r.height > 20;
  }, null, { timeout: 8000 }).catch(() => {});
  const hit = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="atm-transversal-entry"]');
    if (!el) return { same: false };
    const r = el.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return {
      same: top === el || Boolean(el.contains(top)),
      topTag: top?.tagName || null,
      topTestId: top?.getAttribute?.('data-testid') || null,
      z: getComputedStyle(el).zIndex
    };
  });
  let clickMode = 'actionable';
  try {
    await entry.click({ timeout: 8000 });
  } catch (e) {
    clickMode = 'force';
    await entry.click({ force: true, timeout: 5000 });
    clickMode = `${clickMode}:${String(e?.message || e).slice(0, 160)}`;
  }
  await page.waitForSelector('[data-testid="atm-overlay-host"]', { timeout: 20000 });
  return { clickMode, hit };
}

async function journey(page, spec) {
  const row = { id: spec.id, tab: spec.tab, ok: false };
  await page.evaluate(async (tab) => {
    const nav = await import('/src/context/NavigationContext.jsx');
    nav.setActiveTab(tab);
  }, spec.tab);
  await page.waitForFunction((tab) => {
    const el = document.querySelector(`[data-filter-key="sportSubTab"][data-filter-value="${tab}"]`);
    return Boolean(el && el.getAttribute('aria-selected') === 'true');
  }, spec.tab, { timeout: 45000 });
  if (spec.panel) {
    const pill = page.locator(`[data-filter-key="analyticsPanel"][data-filter-value="${spec.panel}"]`);
    await pill.waitFor({ state: 'visible', timeout: 30000 });
    await pill.click();
    await page.waitForFunction((panel) => {
      const el = document.querySelector(`[data-filter-key="analyticsPanel"][data-filter-value="${panel}"]`);
      return el?.getAttribute('aria-pressed') === 'true';
    }, spec.panel, { timeout: 15000 });
  }
  const before = await page.evaluate((panel) => {
    let pad = document.querySelector('[data-r025-spacer]');
    if (!pad) {
      pad = document.createElement('div');
      pad.setAttribute('data-r025-spacer', '1');
      pad.style.height = '1800px';
      document.body.appendChild(pad);
    }
    const y = 360;
    window.scrollTo(0, y);
    if (document.scrollingElement) document.scrollingElement.scrollTop = y;
    const main = document.querySelector('main');
    if (main) main.scrollTop = Math.min(120, Math.max(0, main.scrollHeight - main.clientHeight));
    const filters = {};
    document.querySelectorAll('[data-filter-key]').forEach((el) => {
      const key = el.getAttribute('data-filter-key');
      const selected = el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-pressed') === 'true';
      if (selected) filters[key] = el.getAttribute('data-filter-value') || '';
    });
    return {
      scrollY: window.scrollY || 0,
      docTop: document.scrollingElement?.scrollTop || 0,
      mainTop: main?.scrollTop || 0,
      filters,
      panelPressed: panel
        ? document.querySelector(`[data-filter-key="analyticsPanel"][data-filter-value="${panel}"]`)?.getAttribute('aria-pressed')
        : null
    };
  }, spec.panel || null);
  row.before = before;
  await page.screenshot({ path: join(PROOF_DIR, `r025_transversal_${spec.id}_before.png`) }).catch(() => {});
  let navigations = 0;
  const onNav = (f) => {
    if (f === page.mainFrame()) navigations += 1;
  };
  page.on('framenavigated', onNav);
  const opened = await openEntry(page);
  row.open = opened;
  await page.waitForSelector('[data-testid="atm-overlay-host"] [data-testid="atmosphere-lab-root"]', { timeout: 90000 });
  await page.locator('[data-testid="atm-overlay-host"]').hover().catch(() => {});
  const iface = page.locator('[data-testid="atm-overlay-host"] button', { hasText: 'Interface' });
  if (await iface.first().isVisible().catch(() => false)) {
    await iface.first().click({ timeout: 8000 });
    row.used = 'interface-toggle';
  } else {
    await page.locator('[data-testid="atm-overlay-host"]').hover();
    await iface.first().click({ force: true, timeout: 8000 });
    row.used = 'interface-toggle-force';
  }
  await page.locator('[data-testid="atm-overlay-host"] .atm-lab-exit').click({ timeout: 8000 }).catch(async () => {
    await page.locator('[data-testid="atm-overlay-host"] .atm-lab-exit').click({ force: true });
    row.exitClick = 'force';
  });
  await page.waitForSelector('[data-testid="atm-overlay-host"]', { state: 'detached', timeout: 20000 });
  page.off('framenavigated', onNav);
  await page.waitForTimeout(400);
  const back = await page.evaluate((panel) => {
    const filters = {};
    document.querySelectorAll('[data-filter-key]').forEach((el) => {
      const key = el.getAttribute('data-filter-key');
      const selected = el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-pressed') === 'true';
      if (selected) filters[key] = el.getAttribute('data-filter-value') || '';
    });
    const sub = document.querySelector('[data-filter-key="sportSubTab"][aria-selected="true"]');
    return {
      scrollY: window.scrollY || 0,
      docTop: document.scrollingElement?.scrollTop || 0,
      mainTop: document.querySelector('main')?.scrollTop || 0,
      filters,
      subTab: sub?.getAttribute('data-filter-value') || null,
      panelPressed: panel
        ? document.querySelector(`[data-filter-key="analyticsPanel"][data-filter-value="${panel}"]`)?.getAttribute('aria-pressed')
        : null,
      proof: window.__ATM_OVERLAY_PROOF__ || null,
      handoff: sessionStorage.getItem('momentum.atmosphere.unlockHandoff'),
      auth: Boolean(window.__P8_AUTH__?.isAuthenticated),
      url: location.href
    };
  }, spec.panel || null);
  row.back = back;
  row.navigations = navigations;
  row.tabExact = back.subTab === spec.tab;
  row.scrollExact = Math.abs(back.scrollY - before.scrollY) <= 2 && Math.abs(back.docTop - before.docTop) <= 2;
  row.filtersExact = JSON.stringify(back.filters) === JSON.stringify(before.filters);
  row.panelExact = spec.panel ? back.panelPressed === 'true' && back.filters.analyticsPanel === spec.panel : true;
  row.noHandoff = back.handoff == null;
  row.noPageNavigation = navigations === 0 && !back.url.includes('atmosphereLab=1');
  row.authUnchanged = back.auth === true;
  row.ok = row.tabExact && row.scrollExact && row.filtersExact && row.panelExact && row.noHandoff && row.noPageNavigation && row.authUnchanged;
  await page.screenshot({ path: join(PROOF_DIR, `r025_transversal_${spec.id}_after.png`) }).catch(() => {});
  return row;
}

const origin = await probeOrigin();
const userDataDir = mkdtempSync(join(tmpdir(), 'r025-transversal-'));
const proof = {
  mission: 'R025-TRANSVERSAL',
  origin,
  authMode: null,
  personalAccount: false,
  overlay: true,
  remount: false,
  handoffGrantsAuth: false,
  journeys: [],
  blockers: [],
  at: new Date().toISOString()
};

const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1280, height: 800 },
  args: ['--disable-dev-shm-usage']
});
const page = ctx.pages()[0] || (await ctx.newPage());
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
  window.__P8_RECIPE_ENABLE__ = true;
});

try {
  await page.goto(`${origin}/?atmosphereTransversal=1`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  const ident = await seed(page);
  proof.identity = ident;
  proof.authMode = ident.authMode || null;
  if (!ident.ok) {
    proof.blockers.push({ what: 'identity', error: ident.error || 'register+login' });
  } else {
    for (const spec of [
      { id: 'sport', tab: 'today' },
      { id: 'analyse', tab: 'sport-analytics', panel: 'predictions' }
    ]) {
      try {
        const row = await journey(page, spec);
        proof.journeys.push(row);
        if (!row.ok) proof.blockers.push({ what: spec.id, error: 'retour inexact', row });
      } catch (e) {
        const error = String(e?.message || e).slice(0, 500);
        proof.journeys.push({ id: spec.id, ok: false, error });
        proof.blockers.push({ what: spec.id, error });
      }
    }
  }
} catch (e) {
  proof.blockers.push({ what: 'runner', error: String(e?.message || e).slice(0, 500) });
} finally {
  await ctx.close().catch(() => {});
}

proof.passed = proof.journeys.filter((j) => j.ok).length;
proof.failed = proof.journeys.filter((j) => !j.ok).length;
proof.ok = proof.passed === 2 && proof.blockers.length === 0;
writeFileSync(PROOF, JSON.stringify(proof, null, 2));
console.log(JSON.stringify({ wrote: PROOF, origin, passed: proof.passed, failed: proof.failed, blockers: proof.blockers.map((b) => b.what) }));
process.exit(proof.ok ? 0 : 1);
