/**
 * CSC-1.0 — baseline de performance avant correction, profil isolé.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  addDaysYmd,
  bootIsolated,
  clickDay,
  ensureDir,
  justifyViaDom,
  launchProfile,
  openCalendar,
  openRecap,
  ymdLocal
} from './shared_browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, '.local', 'csc-1', 'dumps');
const PROFILE = path.join(ROOT, '.local', 'csc-1', 'browser-profile-perf');
const USER = { username: `csc1perf_${Date.now().toString(36)}`, password: 'Csc1Iso!99' };
const TODAY = ymdLocal();
const DAY = addDaysYmd(TODAY, -2);
const DAY2 = addDaysYmd(TODAY, -3);

async function longTasks(page) {
  return page.evaluate(() => window.__CSC1_LONG_TASKS__ || []);
}

async function main() {
  ensureDir(OUT);
  fs.rmSync(PROFILE, { recursive: true, force: true });
  const context = await launchProfile(PROFILE);
  const page = context.pages()[0] || (await context.newPage());
  await page.addInitScript(() => {
    window.__CSC1_LONG_TASKS__ = [];
    try {
      const obs = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          window.__CSC1_LONG_TASKS__.push({ name: e.name, duration: e.duration, start: e.startTime });
        }
      });
      obs.observe({ type: 'longtask', buffered: true });
    } catch {
      /* ignore */
    }
  });

  const marks = {};
  let t0 = Date.now();
  await bootIsolated(page, USER);
  marks.bootMs = Date.now() - t0;

  t0 = Date.now();
  await openCalendar(page);
  marks.calendarLoadMs = Date.now() - t0;

  t0 = Date.now();
  const prev = page.locator('.calendar-scorebook-panel button[aria-label="Précédent"], .calendar-scorebook-panel button[aria-label="Mois précédent"]').first();
  const next = page.locator('.calendar-scorebook-panel button[aria-label="Suivant"], .calendar-scorebook-panel button[aria-label="Mois suivant"]').first();
  if (await prev.count() && await prev.isEnabled().catch(() => false)) await prev.click({ timeout: 5000 });
  await page.waitForFunction(() => /Novembre 2026|novembre 2026/i.test(document.body.innerText), null, { timeout: 8000 }).catch(() => {});
  if (await next.count() && await next.isEnabled().catch(() => false)) await next.click({ timeout: 5000 });
  await page.waitForFunction(() => /Décembre 2026|décembre 2026/i.test(document.body.innerText), null, { timeout: 8000 }).catch(() => {});
  marks.monthNavMs = Date.now() - t0;

  t0 = Date.now();
  await clickDay(page, DAY);
  marks.openDayMs = Date.now() - t0;

  t0 = Date.now();
  await justifyViaDom(page, { reasonLabel: 'Maladie', note: 'perf' });
  await page.waitForFunction(
    (day) => Boolean(window.__P8_RECIPE__?.getDataSnapshot?.()?.dayJustifications?.[day]),
    DAY,
    { timeout: 15000 }
  );
  marks.addJustificationMs = Date.now() - t0;

  t0 = Date.now();
  await clickDay(page, DAY);
  await justifyViaDom(page, { reasonLabel: 'Flemme', note: 'perf-mod' });
  await page.waitForFunction(
    (day) => window.__P8_RECIPE__?.getDataSnapshot?.()?.dayJustifications?.[day]?.reason === 'flemme',
    DAY,
    { timeout: 15000 }
  ).catch(() => {});
  marks.modifyJustificationMs = Date.now() - t0;

  t0 = Date.now();
  await openRecap(page);
  marks.recapNavMs = Date.now() - t0;

  const workers = await page.evaluate(() => performance.getEntriesByType('resource')
    .filter((e) => /worker/i.test(e.name))
    .map((e) => ({ name: e.name, duration: e.duration })));

  const tasks = await longTasks(page);
  const report = {
    capturedAt: new Date().toISOString(),
    conditions: {
      origin: 'http://localhost:3001',
      profile: PROFILE,
      viewport: '1440x960',
      headless: true,
      heritage: 'isolated empty + one fixture justification'
    },
    marks,
    longTaskCount: tasks.length,
    longTasksOver50: tasks.filter((t) => t.duration >= 50).length,
    maxLongTaskMs: tasks.reduce((m, t) => Math.max(m, t.duration || 0), 0),
    workerResources: workers
  };
  fs.writeFileSync(path.join(OUT, 'PERF_BASELINE.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await context.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
