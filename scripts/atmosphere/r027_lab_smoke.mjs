/**
 * R027 MOD-01 — smoke Chromium Lab monté (Vite :3001).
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
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e).slice(0, 400)));

const urls = [`${ORIGIN}/?atmosphereLab=1`, `${ORIGIN}/index.html?atmosphereLab=1`];
let used = urls[0];
let last = null;
for (const url of urls) {
  used = url;
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45_000 });
  } catch (e) {
    last = { url, error: String(e) };
    continue;
  }
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    last = await page.evaluate(() => ({
      lab: Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')),
      rootLen: (document.getElementById('root')?.innerHTML || '').length,
      boot: window.__MOMENTUM_BOOT__ || null,
      readyState: document.readyState,
      cal: Boolean(document.querySelector('[data-testid="atm-calendar-widget"]')),
      sport: window.__ATM_SPORT_BUNDLE__ || null
    }));
    if (last.lab) break;
    await page.waitForTimeout(2000);
  }
  if (last?.lab) break;
}

if (last?.lab) {
  await page.screenshot({ path: join(PROOF, 'r027_lab_smoke.png'), fullPage: false });
}

const report = {
  round: 'R027',
  origin: ORIGIN,
  url: used,
  ok: Boolean(last?.lab),
  errors: errors.slice(0, 8),
  snap: last
};
writeFileSync(join(PROOF, 'r027_lab_smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
process.exit(report.ok ? 0 : 1);
