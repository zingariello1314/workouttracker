/**
 * Baseline navigateur MA3-A verify — situations A/B (assistant désactivé).
 * 3 runs individuels ; pas de percentile inventé.
 * Ne reconstruit pas une révision historique pré-MA3-A (modifs locales mixtes).
 */
import { test, expect } from '@playwright/test';
import { measureLongTasks, writeJson } from './helpers.js';

const RUNS = 3;

async function oneRun(page, label) {
  const t0 = Date.now();
  await page.addInitScript(() => {
    localStorage.setItem(
      'mi.assistant.lifecycle.v1',
      JSON.stringify({
        schemaVersion: 1,
        enabled: false,
        startMode: 'manual',
        startWithWindows: false,
        preloadModel: false,
        localOnly: true,
        baseUrl: 'http://127.0.0.1:18766',
      })
    );
    localStorage.removeItem('mi.ma3a.devBridge');
    sessionStorage.removeItem('mi.assistant.sessionToken');
  });

  const navStart = Date.now();
  const resp = await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 120000 });
  const domMs = Date.now() - navStart;

  await page.waitForTimeout(800);
  const ttiApprox = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    return nav
      ? {
          domInteractive: nav.domInteractive,
          domContentLoaded: nav.domContentLoadedEventEnd,
          loadEvent: nav.loadEventEnd,
        }
      : null;
  });

  // Navigation onglets (sélecteurs robustes / fallback)
  const tabClicks = [];
  for (const name of ['Sport', 'Intelligence', 'Sport']) {
    const t = Date.now();
    const loc = page.getByRole('button', { name }).or(page.getByText(name, { exact: true })).first();
    try {
      if (await loc.count()) {
        await loc.click({ timeout: 5000 });
        await page.waitForTimeout(300);
        tabClicks.push({ name, ms: Date.now() - t, ok: true });
      } else {
        tabClicks.push({ name, ms: Date.now() - t, ok: false, reason: 'not_found' });
      }
    } catch (e) {
      tabClicks.push({ name, ms: Date.now() - t, ok: false, reason: String(e.message || e) });
    }
  }

  const longTasks = await measureLongTasks(page, 1500);

  // Détecter polling assistant
  const networkSpy = await page.evaluate(() => {
    return {
      sessionTokenPresent: Boolean(sessionStorage.getItem('mi.assistant.sessionToken')),
      lifecycle: (() => {
        try {
          return JSON.parse(localStorage.getItem('mi.assistant.lifecycle.v1') || '{}');
        } catch {
          return null;
        }
      })(),
      devBridge: localStorage.getItem('mi.ma3a.devBridge'),
    };
  });

  expect(resp?.ok() || resp?.status() < 500).toBeTruthy();

  return {
    label,
    totalMs: Date.now() - t0,
    domContentLoadedMs: domMs,
    ttiApprox,
    tabClicks,
    longTasks,
    longTaskCount: longTasks.length,
    longTaskMaxMs: longTasks.reduce((m, e) => Math.max(m, e.duration || 0), 0),
    networkSpy,
    httpStatus: resp?.status() ?? null,
  };
}

test.describe('MA3-A verify browser baseline A/B', () => {
  test('A/B — 3 runs assistant désactivé (référence contrôlée actuelle)', async ({ page, browserName }) => {
    test.setTimeout(300000);
    const runs = [];
    for (let i = 0; i < RUNS; i++) {
      runs.push(await oneRun(page, `A_disabled_run${i + 1}`));
      // B : même config — infrastructure présente dans le bundle mais désactivée
      // (impossible de retirer MA3-A du bundle sans checkout destructif)
      runs.push({
        ...(await oneRun(page, `B_infra_present_disabled_run${i + 1}`)),
        note: 'B ≡ A sur l’arbre actuel : modules runtime présents mais enabled=false, pas de session, pas de DevBridge',
      });
    }
    writeJson('browser-baseline-AB.json', {
      browserName,
      generatedAt: new Date().toISOString(),
      historicalBaselineReconstructed: false,
      historicalLimit:
        'HEAD+working tree contient P8 + MA3-A mélangés ; pas de checkout destructif. Référence = état actuel contrôlé.',
      playwrightReportOrigine:
        'playwright-report-perf modifié le 2026-11-29 ~20:38 lors du --list MA3-A (ne pas réutiliser ce dossier).',
      runs,
    });
    // Sanity : pas de session assistant
    for (const r of runs) {
      expect(r.networkSpy.sessionTokenPresent).toBe(false);
      expect(r.networkSpy.lifecycle?.enabled).toBe(false);
    }
  });
});
