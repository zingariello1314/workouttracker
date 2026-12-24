import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://127.0.0.1:4173/index.html?atmosphereLab=1&atmosphereOrigin=keep', {
  waitUntil: 'domcontentloaded',
  timeout: 90_000
});
await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
await page.evaluate(() => {
  const PACK_KEY = 'momentum.atmosphere.scenes.v3';
  const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
  const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
  const clock = scene.items.find((i) => i.type === 'clock');
  const date = scene.items.find((i) => i.type === 'date');
  date.x = clock.x;
  date.y = clock.y;
  date.w = clock.w;
  date.h = clock.h;
  date.anchor = clock.anchor;
  localStorage.setItem(PACK_KEY, JSON.stringify(pack));
});
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForSelector('[data-testid="atmosphere-lab-root"]');
await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
await page.waitForSelector('[data-testid="atmosphere-scene-studio"]');
const before = await page.evaluate(() => ({
  banner: Boolean(document.querySelector('.atm-collision-banner')),
  saveDisabled: document.querySelector('footer.atm-studio-foot .atm-btn-primary')?.disabled ?? null
}));
await page.locator('.atm-collision-row .atm-chip', { hasText: 'Ignorer' }).click();
await page.waitForTimeout(400);
const mid = await page.evaluate(() => ({
  banner: Boolean(document.querySelector('.atm-collision-banner')),
  saveDisabled: [...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === 'Enregistrer').map((b) => b.disabled)
}));
const saveBtn = page.locator('footer.atm-studio-foot button', { hasText: /^Enregistrer$/ });
if (await saveBtn.count()) await saveBtn.click();
await page.waitForTimeout(300);
const after = await page.evaluate(() => {
  const pack = JSON.parse(localStorage.getItem('momentum.atmosphere.scenes.v3') || 'null');
  const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
  return { ignored: scene.ignoredCollisionPairs || [], keys: Object.keys(scene) };
});
console.log(JSON.stringify({ before, mid, after }, null, 2));
await browser.close();
