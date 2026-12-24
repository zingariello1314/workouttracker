import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { bootIsolated, ensureDir, launchProfile } from './shared_browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, '.local', 'csc-1', 'dumps');
const PROFILE = path.join(ROOT, '.local', 'csc-1', 'browser-profile-debug-nav');
const USER = { username: `csc1nav_${Date.now().toString(36)}`, password: 'Csc1Iso!99' };

async function main() {
  ensureDir(OUT);
  fs.rmSync(PROFILE, { recursive: true, force: true });
  const context = await launchProfile(PROFILE);
  const page = context.pages()[0] || (await context.newPage());
  await bootIsolated(page, USER);
  const before = await page.evaluate(() => ({
    text: document.body.innerText.slice(0, 800),
    buttons: [...document.querySelectorAll('button, a, [role="button"]')]
      .slice(0, 80)
      .map((el) => ({
        text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80),
        visible: el.getClientRects().length > 0
      }))
  }));
  await page.screenshot({ path: path.join(OUT, 'debug-after-boot.png') });
  await page.locator('button, a, [role="button"]').filter({ hasText: /Sport/i }).first().click().catch(() => {});
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.__P8_RECIPE__?.setActiveTab?.('calendar'));
  await page.waitForTimeout(2000);
  const after = await page.evaluate(() => ({
    text: document.body.innerText.slice(0, 1200),
    calendarGrid: Boolean(document.querySelector('[data-testid="calendar-month-grid"]')),
    calendarDays: document.querySelectorAll('[data-testid^="calendar-day-"]').length,
    chargement: /CHARGEMENT/i.test(document.body.innerText || '')
  }));
  await page.screenshot({ path: path.join(OUT, 'debug-after-calendar.png') });
  await context.close();
  const report = { before, after };
  fs.writeFileSync(path.join(OUT, 'DEBUG_NAV.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
