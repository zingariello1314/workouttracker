import { chromium } from '@playwright/test';

const ORIGIN = 'http://127.0.0.1:4173';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`${ORIGIN}/index.html?atmosphereLab=1&atmosphereOrigin=keep`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
await page.waitForSelector('[data-testid="atmosphere-scene-studio"]');
await page.locator('.atm-tab', { hasText: 'Scènes' }).click();
const before = await page.evaluate(() => ({
  buttons: [...document.querySelectorAll('button.atm-style-tile[data-preset]')].map((b) => b.getAttribute('data-preset')),
  cards: document.querySelectorAll('.atm-scene-card').length,
  html: document.querySelector('[data-catalog="presets"]')?.outerHTML?.slice(0, 400) || null
}));
await page.locator('button.atm-style-tile[data-preset="music"]').first().click({ timeout: 5000 }).catch((e) => ({ clickError: String(e) }));
await page.waitForTimeout(400);
const after = await page.evaluate(() => ({
  cards: document.querySelectorAll('.atm-scene-card').length,
  names: [...document.querySelectorAll('.atm-scene-card')].map((c) => c.innerText.slice(0, 40))
}));
console.log(JSON.stringify({ before, after }, null, 2));
await browser.close();
