/**
 * R029 PERF court (3 min) — long tasks + métriques boot Lab. Pas un soak 30 min.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R029_ORIGIN || 'http://127.0.0.1:3001';
const MINUTES = Number(process.env.R029_PERF_MIN || 3);
mkdirSync(PROOF, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const started = Date.now();
await page.addInitScript(() => {
  window.__R029_PERF__ = { longTasks: [] };
  try {
    const po = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (e.duration >= 50) {
          window.__R029_PERF__.longTasks.push({
            duration: Math.round(e.duration),
            start: Math.round(e.startTime)
          });
        }
      }
    });
    po.observe({ type: 'longtask', buffered: true });
  } catch {
    /* ignore */
  }
});
await page.goto(`${ORIGIN}/index.html?atmosphereLab=1`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
const samples = [];
const until = started + MINUTES * 60_000;
while (Date.now() < until) {
  await page.waitForTimeout(15000);
  samples.push(
    await page.evaluate(() => {
      const lt = window.__R029_PERF__?.longTasks || [];
      const nav = performance.getEntriesByType('navigation')[0];
      return {
        at: Date.now(),
        longTasks: lt.length,
        longMax: lt.reduce((m, x) => Math.max(m, x.duration || 0), 0),
        mem: performance.memory
          ? Math.round(performance.memory.usedJSHeapSize / 1048576)
          : null,
        boot: window.__ATM_LOADING_METRICS__ || null,
        garmin: window.__ATM_SPORT_BUNDLE__?.coverage || null,
        sportMode: window.__ATM_SPORT_BUNDLE__?.mode || null
      };
    })
  );
}
const report = {
  round: 'R029',
  url: `${ORIGIN}/index.html?atmosphereLab=1`,
  likelyHmr: ORIGIN.includes(':3001'),
  minutes: MINUTES,
  samples,
  note: 'Mesure courte comparable, pas recette 30 min immersive. Garmin : une invalidation seulement si cache non vide.'
};
writeFileSync(join(PROOF, 'r029_perf_short.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ samples: samples.length, last: samples.at(-1) }, null, 2));
await browser.close();
process.exit(0);
