import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  addDaysYmd,
  bootIsolated,
  ensureDir,
  launchProfile,
  openCalendar,
  ymdLocal
} from './shared_browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, '.local', 'csc-1', 'dumps');
const PROFILE = path.join(ROOT, '.local', 'csc-1', 'browser-profile-debug-day');
const USER = { username: `csc1day_${Date.now().toString(36)}`, password: 'Csc1Iso!99' };
const DAY = addDaysYmd(ymdLocal(), -2);

async function main() {
  ensureDir(OUT);
  fs.rmSync(PROFILE, { recursive: true, force: true });
  const context = await launchProfile(PROFILE);
  const page = context.pages()[0] || (await context.newPage());
  await bootIsolated(page, USER);
  await openCalendar(page);
  const probe = await page.evaluate((day) => {
    const cells = [...document.querySelectorAll(`[data-testid="calendar-day-${day}"]`)].map((el) => ({
      view: el.getAttribute('data-calendar-view'),
      className: el.className,
      visible: el.getClientRects().length > 0,
      parent: el.parentElement?.className || ''
    }));
    return {
      scorebook: Boolean(document.querySelector('.calendar-scorebook-panel[data-testid="calendar-month-grid"]')),
      cells
    };
  }, DAY);
  const cell = page.locator(`.calendar-scorebook-panel [data-testid="calendar-day-${DAY}"]`).first();
  await cell.scrollIntoViewIfNeeded();
  await cell.click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(OUT, 'debug-after-day-click.png') });
  const after = await page.evaluate(() => ({
    text: document.body.innerText.slice(0, 2500),
    buttons: [...document.querySelectorAll('button')]
      .filter((b) => b.getClientRects().length > 0)
      .map((b) => (b.textContent || '').replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .slice(0, 80)
  }));
  await context.close();
  const report = { day: DAY, probe, after };
  fs.writeFileSync(path.join(OUT, 'DEBUG_DAY.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
