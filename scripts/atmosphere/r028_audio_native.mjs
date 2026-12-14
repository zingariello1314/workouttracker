/**
 * R028 AUDIO-HIT + AUDIO-REAL — clic réel sans force:true.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R028_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
page.on('dialog', (d) => d.accept());
await page.goto(`${ORIGIN}/index.html?atmosphereLab=1`, {
  waitUntil: 'domcontentloaded',
  timeout: 45_000
});
const t0 = Date.now();
while (Date.now() - t0 < 90_000) {
  const lab = await page.evaluate(() =>
    Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]'))
  );
  if (lab) break;
  await page.waitForTimeout(1500);
}

const btn = page.locator('[data-testid="atm-audio-toggle"]');
let hit = { ok: false, error: 'no-button' };
try {
  await btn.waitFor({ state: 'visible', timeout: 15_000 });
  const lab = page.locator('[data-testid="atmosphere-lab-root"]');
  await lab.hover({ timeout: 4000 }).catch(() => {});
  const box = await btn.boundingBox();
  const probe = box
    ? await page.evaluate(({ x, y }) => {
        const el = document.elementFromPoint(x, y);
        return {
          tag: el?.tagName || null,
          testid: el?.getAttribute?.('data-testid') || null,
          className: (el?.className || '').toString().slice(0, 120),
          pe: el ? getComputedStyle(el).pointerEvents : null
        };
      }, { x: box.x + box.width / 2, y: box.y + box.height / 2 })
    : null;
  await btn.click({ force: false, timeout: 8000 });
  hit = { ok: true, force: false, probe };
} catch (e) {
  hit = { ok: false, force: false, error: String(e).slice(0, 280) };
}

await page.waitForTimeout(4000);
const api = await page.evaluate(async () => {
  try {
    const r = await fetch('http://127.0.0.1:8000/api/v1/atmosphere/audio/status');
    return r.json();
  } catch (err) {
    return { error: String(err) };
  }
});
const after = await page.evaluate(() => ({
  native: window.__ATM_AUDIO_NATIVE__ || null,
  edge: document.querySelector('[data-audio-source]')?.getAttribute('data-audio-source') || null,
  edgeLevel: document.querySelector('[data-audio-source]')?.getAttribute('data-level') || null,
  edgeSilence: document.querySelector('[data-audio-source]')?.getAttribute('data-silence') || null
}));

const report = {
  round: 'R028',
  origin: ORIGIN,
  hit,
  after,
  api: api && typeof api === 'object' ? api : { raw: api },
  nativeGo: Boolean(
    after.native?.sourceLabel === 'real' && after.native?.native?.fresh && !after.native?.sim
  )
};
writeFileSync(join(PROOF, 'r028_audio_native.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
process.exit(0);
