import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  addDaysYmd,
  bootIsolated,
  ensureDir,
  launchProfile,
  readWorkoutJustifications,
  seedLegacyJustification,
  ymdLocal
} from './shared_browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, '.local', 'csc-1', 'dumps');
const PROFILE = path.join(ROOT, '.local', 'csc-1', 'browser-profile-legacy');
const USER = { username: `csc1lg_${Date.now().toString(36)}`, password: 'Csc1Iso!99' };
const TODAY = ymdLocal();
const DAY_OK = addDaysYmd(TODAY, -2);
const DAY_NO = addDaysYmd(TODAY, -3);
const DAY_BAD = addDaysYmd(TODAY, -4);
const DAY_UNK = addDaysYmd(TODAY, -5);
const SEED = addDaysYmd(TODAY, -6);

async function main() {
  ensureDir(OUT);
  fs.rmSync(PROFILE, { recursive: true, force: true });
  const context = await launchProfile(PROFILE);
  const page = context.pages()[0] || (await context.newPage());
  await bootIsolated(page, USER, { enableJustificationStore: true });
  await page.evaluate(async (seed) => {
    const r = window.__P8_RECIPE__;
    await r.updateData((prev) => ({
      ...(prev || {}),
      checkedExercises: { [`${seed}_csc1seed`]: true },
      reps: { [`${seed}_csc1seed`]: 10 }
    }), { strict: true });
  }, SEED);
  await seedLegacyJustification(page, DAY_OK, {
    reason: 'repos',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z'
  });
  await seedLegacyJustification(page, DAY_NO, { reason: 'flemme' });
  await seedLegacyJustification(page, DAY_BAD, { reason: 'maladie', createdAt: 'not-a-date' });
  await seedLegacyJustification(page, DAY_UNK, { reason: 'blessure', note: 'keep' });
  const storageKey = await page.evaluate(() => window.__P8_RECIPE__?.storageKey);
  const mig = await page.evaluate(async ({ storageKey, DAY_OK, DAY_NO, DAY_BAD, DAY_UNK }) => {
    const svc = await import('/src/services/sport/dayJustificationService.js');
    const snap = window.__P8_RECIPE__.getDataSnapshot();
    return svc.migrateAggregateJustifications(storageKey, snap.dayJustifications || {});
  }, { storageKey, DAY_OK, DAY_NO, DAY_BAD, DAY_UNK });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await bootIsolated(page, USER, { enableJustificationStore: true });
  await page.waitForFunction(() => window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, { timeout: 60000 });
  const after = await readWorkoutJustifications(page);
  const swap = await page.evaluate(async (day) => {
    const r = window.__P8_RECIPE__;
    const current = r.getDataSnapshot();
    const kept = {
      ...(current.dayJustifications?.[day] || { reason: 'repos' }),
      conflict: { type: 'rest-swap' }
    };
    const svc = await import('/src/services/sport/dayJustificationService.js');
    await svc.upsertDayJustification(r.storageKey, day, kept);
    const projection = await svc.projectDayJustifications(r.storageKey);
    await r.updateData({ ...current, dayJustifications: projection }, { strict: true });
    return projection[day] || null;
  }, DAY_OK);
  await context.close();
  const report = {
    migration: mig,
    afterReload: {
      ok: after.memory?.[DAY_OK] || after.idb?.[DAY_OK] || null,
      noCreatedAt: after.memory?.[DAY_NO] || after.idb?.[DAY_NO] || null,
      invalidCreatedAt: after.memory?.[DAY_BAD] || after.idb?.[DAY_BAD] || null,
      unknownReason: after.memory?.[DAY_UNK] || after.idb?.[DAY_UNK] || null,
      dedicated: after.dedicated
    },
    swapKept: swap
  };
  fs.writeFileSync(path.join(OUT, 'POST_FIX_LEGACY.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
