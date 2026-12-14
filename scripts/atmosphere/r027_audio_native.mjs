/**
 * R027 AXE3 — Audio ON → features natives (pas sim). confirm() auto-accepté.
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
page.on('dialog', (d) => d.accept());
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

const before = await page.evaluate(() => window.__ATM_AUDIO_NATIVE__ || null);
const audioBtn = page.locator('button:has-text("Audio"), [data-testid="atm-audio-toggle"]');
let clicked = false;
if (await audioBtn.count()) {
  await audioBtn.first().click({ force: true, timeout: 8000 });
  clicked = true;
} else {
  clicked = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button')];
    const b = btns.find((el) => /audio/i.test(el.textContent || '') || /capture/i.test(el.textContent || ''));
    if (!b) return false;
    b.click();
    return true;
  });
}

await page.waitForTimeout(3500);
const after = await page.evaluate(() => ({
  native: window.__ATM_AUDIO_NATIVE__ || null,
  edge: document.querySelector('[data-audio-source]')?.getAttribute('data-audio-source') || null,
  edgeLevel: document.querySelector('canvas.atm-edge, [data-audio-source]') ? true : false
}));

const src = after.native?.sourceLabel;
const fresh = Boolean(after.native?.native?.fresh);
const report = {
  round: 'R027',
  origin: ORIGIN,
  clicked,
  before,
  after,
  realMeansNative: src === 'real' ? fresh : null,
  ok: Boolean(after.native),
  nativeGo: src === 'real' && fresh && !after.native?.sim,
  notes: [
    'sourceLabel=real uniquement si features WASAPI fraîches',
    'simAudio interdit pour GO natif'
  ]
};
writeFileSync(join(PROOF, 'r027_audio_native.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
process.exit(0);
