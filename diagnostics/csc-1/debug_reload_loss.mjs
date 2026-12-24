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
  ymdLocal
} from './shared_browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, '.local', 'csc-1', 'dumps');
const PROFILE = path.join(ROOT, '.local', 'csc-1', 'browser-profile-reload-loss');
const USER = { username: `csc1rl_${Date.now().toString(36)}`, password: 'Csc1Iso!99' };
const DAY = addDaysYmd(ymdLocal(), -2);
const SEED = addDaysYmd(ymdLocal(), -6);

async function dump(page, label) {
  return page.evaluate(async (label) => {
    const r = window.__P8_RECIPE__;
    const snap = r?.getDataSnapshot?.() || {};
    const databases = indexedDB.databases ? await indexedDB.databases() : [];
    let rows = [];
    if (databases.some((d) => d.name === 'WorkoutTrackerDB')) {
      const db = await new Promise((resolve, reject) => {
        const req = indexedDB.open('WorkoutTrackerDB');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve(req.result);
      });
      rows = await new Promise((resolve, reject) => {
        const tx = db.transaction('workouts', 'readonly');
        const req = tx.objectStore('workouts').getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
      db.close();
    }
    return {
      label,
      userId: r?.userId || null,
      storageKey: r?.storageKey || null,
      isAuthenticated: r?.isAuthenticated || false,
      loading: r?.isWorkoutDataLoading,
      justKeys: Object.keys(snap.dayJustifications || {}),
      checkedKeys: Object.keys(snap.checkedExercises || {}),
      workoutRows: rows.map((row) => {
        const payload = row?.data && typeof row.data === 'object' ? row.data : row;
        return {
          id: row?.id ?? null,
          keys: payload && typeof payload === 'object' ? Object.keys(payload).slice(0, 20) : [],
          justKeys: Object.keys(payload?.dayJustifications || {}),
          checkedKeys: Object.keys(payload?.checkedExercises || {}),
          lastSaved: payload?.lastSaved || row?.timestamp || null
        };
      })
    };
  }, label);
}

async function main() {
  ensureDir(OUT);
  fs.rmSync(PROFILE, { recursive: true, force: true });
  const context = await launchProfile(PROFILE);
  const page = context.pages()[0] || (await context.newPage());
  await bootIsolated(page, USER);
  await page.evaluate(async (seed) => {
    const r = window.__P8_RECIPE__;
    await r.updateData((prev) => ({
      ...(prev || {}),
      checkedExercises: { [`${seed}_csc1seed`]: true },
      reps: { [`${seed}_csc1seed`]: 10 }
    }), { strict: true });
  }, SEED);
  await openCalendar(page);
  await clickDay(page, DAY);
  await justifyViaDom(page, { reasonLabel: 'Maladie', note: 'reload-loss' });
  await page.waitForTimeout(1500);
  const before = await dump(page, 'before-reload');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await bootIsolated(page, USER);
  await page.waitForTimeout(1500);
  const after = await dump(page, 'after-reload');
  await context.close();
  const report = { before, after };
  fs.writeFileSync(path.join(OUT, 'DEBUG_RELOAD_LOSS.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
