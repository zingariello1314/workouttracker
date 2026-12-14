/**
 * R027 AXE1 — CAL-33/34/35 Chromium (données canoniques si auth, sinon structure).
 * Pas de fixtures démo comme preuve de parité.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R027_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`${ORIGIN}/index.html?atmosphereLab=1`, {
  waitUntil: 'domcontentloaded',
  timeout: 45_000
});
const t0 = Date.now();
while (Date.now() - t0 < 90_000) {
  const lab = await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')));
  if (lab) break;
  await page.waitForTimeout(2000);
}

const modes = ['compact', 'standard', 'detailed'];
const shots = {};
const observations = [];

async function readCal() {
  return page.evaluate(() => {
    const el = document.querySelector('[data-testid="atm-calendar-widget"]');
    if (!el) return { present: false };
    const cells = [...el.querySelectorAll('.atm-cal-sport-cell')];
    const nums = cells.map((c) => c.querySelector('.atm-cal-daynum')?.textContent || '');
    const stripes = el.querySelectorAll('[class*="stripe"], .calendar-day-data-stripes, .atm-cal-markers *').length;
    const stats = el.querySelectorAll('[data-testid="atm-month-sport-stats"], .atm-cal-month-stats').length;
    const consult = Boolean(
      el.querySelector('[data-testid="atm-day-consult"], .atm-day-consult, .AtmosphereDayConsultPanel')
    );
    return {
      present: true,
      markers: el.getAttribute('data-markers'),
      markersMode: el.getAttribute('data-markers-mode'),
      header: el.getAttribute('data-header'),
      source: el.getAttribute('data-source'),
      months: el.querySelectorAll('[data-testid="atm-cal-month"]').length,
      cells: cells.length,
      daynums: nums.filter(Boolean).length,
      unreadable: nums.filter((n) => !n.trim()).length,
      stripeNodes: stripes,
      monthStats: stats,
      dayConsult: consult,
      sport: window.__ATM_SPORT_BUNDLE__ || null
    };
  });
}

for (const mode of modes) {
  const select = page.locator('[data-testid="atm-cal-markers-mode"]');
  if (await select.count()) {
    await select.selectOption(mode);
    await page.waitForTimeout(400);
  }
  const snap = await readCal();
  observations.push({ mode, ...snap });
  const path = join(PROOF, `r027_cal_markers_${mode}.png`);
  const cal = page.locator('[data-testid="atm-calendar-widget"]');
  if (await cal.count()) await cal.screenshot({ path });
  shots[mode] = path;
}

const headerSelect = page.locator('[data-testid="atm-cal-header-mode-inline"]');
let headerIndependence = null;
if (await headerSelect.count()) {
  const before = await readCal();
  await headerSelect.selectOption('compact');
  await page.waitForTimeout(300);
  const after = await readCal();
  headerIndependence = {
    markersBefore: before.markersMode,
    markersAfter: after.markersMode,
    headerAfter: after.header,
    independent: before.markersMode === after.markersMode
  };
}

const last = observations.at(-1) || {};
const canonical = last.source === 'canonical';
const report = {
  round: 'R027',
  origin: ORIGIN,
  canonical,
  notes: canonical
    ? 'marqueurs sur données canoniques (pas démo)'
    : 'structure UI seulement — bundle non canonique (auth / IDB)',
  observations,
  headerIndependence,
  shots,
  cal35_noDayConsult: observations.every((o) => !o.dayConsult),
  ok:
    observations.some((o) => o.present) &&
    observations.every((o) => !o.dayConsult) &&
    (!headerIndependence || headerIndependence.independent)
};
writeFileSync(join(PROOF, 'r027_calendar_markers.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
process.exit(report.ok ? 0 : 1);
