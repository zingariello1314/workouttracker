/**
 * CSC-1 — lecture seule des compteurs protégés (clés uniquement).
 * N'ouvre pas le profil Chrome réel. Peut ouvrir une copie dump déjà isolée.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, '.local', 'csc-1', 'dumps', 'PROTECTED_COUNTS.json');
const profile = process.argv[2] || path.join(ROOT, '.local', 'csc-1', 'chrome-dump-profile');

async function main() {
  const context = await chromium.launchPersistentContext(profile, {
    channel: 'chrome',
    headless: true,
    args: ['--disable-extensions']
  });
  const page = context.pages()[0] || (await context.newPage());
  await page.goto('http://localhost:3001/favicon.ico', { waitUntil: 'domcontentloaded', timeout: 15000 });
  const logical = await page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('WorkoutTrackerDB');
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve(req.result);
    });
    const readAll = (store) => new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    const workouts = db.objectStoreNames.contains('workouts') ? await readAll('workouts') : [];
    const names = [...db.objectStoreNames];
    const version = db.version;
    db.close();
    const databases = indexedDB.databases ? await indexedDB.databases() : [];
    const row = workouts[0] || null;
    const data = row?.data && typeof row.data === 'object' ? row.data : row || {};
    const month = data.calendarMonthPlanSnapshots && typeof data.calendarMonthPlanSnapshots === 'object'
      ? data.calendarMonthPlanSnapshots
      : null;
    const day = data.calendarDayPlanSnapshots && typeof data.calendarDayPlanSnapshots === 'object'
      ? data.calendarDayPlanSnapshots
      : null;
    return {
      version,
      stores: names,
      databases: databases.map((d) => ({ name: d.name, version: d.version })),
      workoutIds: workouts.map((w) => w?.id ?? null),
      lastSaved: data.lastSaved ?? row?.lastSaved ?? null,
      monthPlanSnapshotKeys: month ? Object.keys(month).sort() : [],
      monthPlanSnapshotsType: month ? 'object' : (data.calendarMonthPlanSnapshots == null ? 'absent' : typeof data.calendarMonthPlanSnapshots),
      dayPlanSnapshotKeys: day ? Object.keys(day).sort() : [],
      justificationCount: data.dayJustifications && typeof data.dayJustifications === 'object'
        ? Object.keys(data.dayJustifications).length
        : 0,
      restDaySwapPrograms: data.restDaySwaps ? Object.keys(data.restDaySwaps).length : 0,
      programRevisionLogPresent: Boolean(data.programRevisionLog),
      sportEventJournalEntries: Array.isArray(data.sportEventJournal?.entries)
        ? data.sportEventJournal.entries.length
        : 0,
      dedicatedDbPresent: databases.some((d) => d.name === 'MomentumDayJustificationDB')
    };
  });
  await context.close();
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const payload = { capturedAt: new Date().toISOString(), profile, ...logical };
  fs.writeFileSync(OUT, JSON.stringify(payload, null, 2));
  console.log(JSON.stringify(payload, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
