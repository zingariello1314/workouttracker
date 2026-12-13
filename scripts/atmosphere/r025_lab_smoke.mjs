import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R025_ORIGIN || 'http://localhost:3012';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
page.on('console', (m) => console.log('CONSOLE', m.type(), m.text().slice(0, 300)));
page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 500)));
page.on('response', (r) => {
  const u = r.url();
  if (/main\.jsx|AtmosphereLabRoot|authIndexedDB|App\.jsx/.test(u)) {
    console.log('RESP', r.status(), u.replace(ORIGIN, '').slice(0, 120));
  }
});

await page.goto(`${ORIGIN}/?atmosphereLab=1`, { waitUntil: 'commit', timeout: 30_000 });
const t0 = Date.now();
while (Date.now() - t0 < 120_000) {
  const snap = await page.evaluate(() => ({
    boot: window.__MOMENTUM_BOOT__ || null,
    lab: Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')),
    rootLen: (document.getElementById('root')?.innerHTML || '').length,
    readyState: document.readyState
  }));
  console.log(`T+${Math.round((Date.now() - t0) / 1000)}s`, JSON.stringify(snap));
  if (snap.lab || snap.boot?.phase === 'lab-mounted' || snap.boot?.phase === 'lab-failed') {
    writeFileSync(join(PROOF, 'r025_lab_smoke.json'), JSON.stringify(snap, null, 2));
    break;
  }
  await page.waitForTimeout(3000);
}
await browser.close();
