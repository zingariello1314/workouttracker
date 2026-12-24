import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  addDaysYmd,
  bootIsolated,
  clickDay,
  ensureDir,
  justifyViaDom,
  launchProfile,
  openCalendar,
  readWorkoutJustifications,
  ymdLocal
} from './shared_browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, '.local', 'csc-1', 'dumps');
const PROFILE = path.join(ROOT, '.local', 'csc-1', 'browser-profile-empty-reload');
const USER = { username: `csc1em_${Date.now().toString(36)}`, password: 'Csc1Iso!99' };
const DAY = addDaysYmd(ymdLocal(), -2);

async function main() {
  ensureDir(OUT);
  fs.rmSync(PROFILE, { recursive: true, force: true });
  const context = await launchProfile(PROFILE);
  const page = context.pages()[0] || (await context.newPage());
  await bootIsolated(page, USER, { enableJustificationStore: false });
  await openCalendar(page);
  await clickDay(page, DAY);
  await justifyViaDom(page, { reasonLabel: 'Maladie', note: 'empty-heritage' });
  await page.waitForFunction(
    (day) => Boolean(window.__P8_RECIPE__?.getDataSnapshot?.()?.dayJustifications?.[day]),
    DAY,
    { timeout: 15000 }
  );
  const before = await readWorkoutJustifications(page);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await bootIsolated(page, USER, { enableJustificationStore: false });
  await page.waitForFunction(
    (day) => Boolean(window.__P8_RECIPE__?.getDataSnapshot?.()?.dayJustifications?.[day]),
    DAY,
    { timeout: 20000 }
  ).catch(() => {});
  const after = await readWorkoutJustifications(page);
  await context.close();
  const report = {
    flag: 'off',
    before: { memory: before.memory?.[DAY] || null, idb: before.idb?.[DAY] || null },
    after: { memory: after.memory?.[DAY] || null, idb: after.idb?.[DAY] || null }
  };
  fs.writeFileSync(path.join(OUT, 'POST_FIX_EMPTY_RELOAD.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
