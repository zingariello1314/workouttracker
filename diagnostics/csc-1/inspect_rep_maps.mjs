/**
 * Compteurs non nominatifs des cartes reps / checked.
 */
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const profile = process.argv[2];

const context = await chromium.launchPersistentContext(profile, {
  channel: 'chrome',
  headless: true,
  args: ['--disable-extensions']
});
const page = context.pages()[0] || (await context.newPage());
await page.goto('http://localhost:3001/favicon.ico', { waitUntil: 'domcontentloaded', timeout: 15000 });
const counts = await page.evaluate(async () => {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open('WorkoutTrackerDB');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
  const row = await new Promise((resolve, reject) => {
    const tx = db.transaction('workouts', 'readonly');
    const req = tx.objectStore('workouts').get('main');
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
  const sessions = await new Promise((resolve, reject) => {
    const tx = db.transaction('workoutSessions', 'readonly');
    const req = tx.objectStore('workoutSessions').getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
  db.close();
  const data = row?.data && typeof row.data === 'object' ? row.data : row || {};
  const reps = data.reps || {};
  const checked = data.checkedExercises || {};
  let totalReps = 0;
  let repsPositive = 0;
  for (const value of Object.values(reps)) {
    const n = parseInt(String(value ?? ''), 10);
    if (Number.isFinite(n) && n > 0) {
      totalReps += n;
      repsPositive += 1;
    }
  }
  return {
    lastSaved: data.lastSaved || null,
    repsKeys: Object.keys(reps).length,
    repsPositive,
    totalReps,
    checkedTrue: Object.values(checked).filter((v) => v === true).length,
    checkedKeys: Object.keys(checked).length,
    sessions: sessions.length,
    monthSnapshots: data.calendarMonthPlanSnapshots ? Object.keys(data.calendarMonthPlanSnapshots).length : 0
  };
});
await context.close();
console.log(JSON.stringify({ profile, ...counts }, null, 2));
