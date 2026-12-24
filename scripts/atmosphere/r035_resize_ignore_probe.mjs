import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://127.0.0.1:4173/index.html?atmosphereLab=1&atmosphereOrigin=keep', {
  waitUntil: 'domcontentloaded',
  timeout: 90_000
});
await page.waitForSelector('[data-testid="atmosphere-lab-root"]', { timeout: 90_000 });
await page.evaluate(() => window.__ATM_SET_EDIT_MODE__?.(true));
await page.waitForSelector('[data-testid="atmosphere-scene-studio"]');
await page.locator('.atm-tab', { hasText: 'Calques' }).click();
await page.locator('.atm-layer-row', { hasText: 'Lecteur' }).locator('.atm-layer-select').click();
await page.waitForTimeout(200);
const ySlider = page.locator('input.atm-range').nth(1);
if (await ySlider.count()) await ySlider.fill('55');
await page.waitForTimeout(200);

const before = await page.evaluate(() => {
  const el = document.querySelector('[data-item-id="player"]');
  return { w: el?.style.width, h: el?.style.height, handle: Boolean(el?.querySelector('.atm-handle-se')) };
});

await page.evaluate(async () => {
  const handle = document.querySelector('[data-item-id="player"] .atm-handle-se');
  const r = handle.getBoundingClientRect();
  const sx = r.x + r.width / 2;
  const sy = r.y + r.height / 2;
  const opts = (x, y) => ({
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    pointerId: 1,
    pointerType: 'mouse',
    button: 0,
    buttons: 1
  });
  handle.dispatchEvent(new PointerEvent('pointerdown', opts(sx, sy)));
  for (let i = 1; i <= 8; i += 1) {
    window.dispatchEvent(new PointerEvent('pointermove', opts(sx + i * 8, sy + i * 4)));
  }
  window.dispatchEvent(new PointerEvent('pointerup', { ...opts(sx + 64, sy + 32), buttons: 0 }));
});
await page.waitForTimeout(300);
const after = await page.evaluate(() => {
  const el = document.querySelector('[data-item-id="player"]');
  return { w: el?.style.width, h: el?.style.height, size: el?.querySelector('.atm-layer-size')?.textContent || null };
});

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
await page.evaluate(() => document.querySelector('.atm-collision-row .atm-chip')?.click());
await page.waitForTimeout(400);
await page.keyboard.press('Control+S');
await page.waitForTimeout(300);
const ignore = await page.evaluate(() => {
  const pack = JSON.parse(localStorage.getItem('momentum.atmosphere.scenes.v3') || 'null');
  const scene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
  return {
    ignored: scene.ignoredCollisionPairs || [],
    banner: document.querySelector('.atm-collision-banner')?.innerText || null
  };
});

console.log(JSON.stringify({ before, after, ignore }, null, 2));
await browser.close();
