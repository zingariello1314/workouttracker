import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto('http://127.0.0.1:4173/index.html?atmosphereLab=1&atmosphereBoot=1&atmosphereOrigin=keep', {
  waitUntil: 'domcontentloaded',
  timeout: 90_000
});
const samples = [];
for (let i = 0; i < 20; i += 1) {
  samples.push(
    await page.evaluate(() => ({
      href: location.href,
      boot: Boolean(document.querySelector('[data-boot="1"]')),
      loading: Boolean(document.querySelector('[data-testid="atm-boot-loading"]')),
      lab: Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')),
      html: document.body?.innerText?.slice(0, 80) || ''
    }))
  );
  await page.waitForTimeout(100);
}
console.log(JSON.stringify(samples, null, 2));
await browser.close();
