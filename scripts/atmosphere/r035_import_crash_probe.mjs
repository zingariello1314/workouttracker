import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const fixture = {
  name: 'Historique R035',
  schemaVersion: 3,
  items: [
    { id: 'clock', type: 'clock', x: 0.12, y: 0.12, w: 0.3, h: 0.18, props: { showDate: true, model: 'apple' } },
    { id: 'lyrics', type: 'lyrics', x: 0.5, y: 0.55, w: 0.5, h: 0.22, props: { userOffsetMs: 0, model: 'flow' } }
  ]
};
const fixturePath = join(tmpdir(), 'r035_crash_import.json');
writeFileSync(fixturePath, JSON.stringify(fixture, null, 2));

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e?.stack || e)));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console:${m.text()}`);
});
await page.goto('http://127.0.0.1:4173/index.html?atmosphereLab=1&atmosphereOrigin=keep', {
  waitUntil: 'domcontentloaded',
  timeout: 90_000
});
await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
await page.waitForSelector('[data-testid="atmosphere-scene-studio"]');
await page.locator('[data-testid="atm-scene-import"]').setInputFiles(fixturePath);
await page.waitForTimeout(1500);
const state = await page.evaluate(() => ({
  url: location.href,
  lab: Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')),
  studio: Boolean(document.querySelector('[data-testid="atmosphere-scene-studio"]')),
  body: document.body?.innerText?.slice(0, 500) || '',
  htmlLen: document.body?.innerHTML?.length || 0
}));
console.log(JSON.stringify({ state, errors }, null, 2));
await browser.close();
