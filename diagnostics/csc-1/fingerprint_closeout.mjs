/**
 * Recalcule l'empreinte canonique CSC-1 sur une copie dump (lecture seule).
 */
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const profile = process.argv[2] || path.join(ROOT, '.local', 'csc-1', 'chrome-dump-profile-closeout');

function canonical(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
}
function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}
function dateFromKey(key) {
  const m = String(key).match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : null;
}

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
  const workouts = await readAll('workouts');
  const sessions = await readAll('workoutSessions');
  db.close();
  return { row: workouts[0] || null, sessions };
});
await context.close();

const data = logical.row?.data && typeof logical.row.data === 'object' ? logical.row.data : logical.row || {};
const checked = data.checkedExercises || {};
const reps = data.reps || {};
const weights = data.exerciseWeights || {};
const setLogs = data.exerciseSetLogs || {};
const dates = new Set();
let occurrenceCount = 0;
let setCount = 0;
let totalReps = 0;
const occurrencePrints = [];
const dayBuckets = {};
const keys = new Set([...Object.keys(checked), ...Object.keys(reps), ...Object.keys(setLogs)]);
for (const key of [...keys].sort()) {
  const date = dateFromKey(key);
  const isChecked = checked[key] === true;
  const repVal = parseInt(String(reps[key] ?? ''), 10);
  const hasReps = Number.isFinite(repVal) && repVal > 0;
  const sets = Array.isArray(setLogs[key]?.sets) ? setLogs[key].sets : null;
  if (!isChecked && !hasReps && !sets) continue;
  occurrenceCount += 1;
  if (date) dates.add(date);
  if (hasReps) totalReps += repVal;
  if (sets) setCount += sets.length;
  const w = parseFloat(String(weights[key] ?? '').replace(',', '.'));
  const occ = {
    key,
    checked: isChecked,
    reps: hasReps ? repVal : 0,
    weight: Number.isFinite(w) ? w : null,
    sets: sets ? sets.map((s) => ({ reps: s?.reps ?? null, weight: s?.weight ?? null })) : null
  };
  occurrencePrints.push(sha256(canonical(occ)));
  if (date) {
    if (!dayBuckets[date]) dayBuckets[date] = [];
    dayBuckets[date].push(occ);
  }
}
const sessionPrints = (logical.sessions || []).map((s) => {
  const id = s?.id ?? null;
  const dateStr = s?.dateStr || (typeof id === 'string' && id.includes(':') ? id.split(':').slice(1).join(':') : null);
  return {
    id,
    sha256: sha256(canonical({
      id,
      dateStr,
      checkedExercises: s?.checkedExercises || s?.data?.checkedExercises || null,
      reps: s?.reps || s?.data?.reps || null,
      exerciseSetLogs: s?.exerciseSetLogs || s?.data?.exerciseSetLogs || null
    }))
  };
}).sort((a, b) => String(a.id).localeCompare(String(b.id)));
const dayPrints = Object.keys(dayBuckets).sort().map((date) => sha256(canonical(dayBuckets[date])));
const heritageCore = {
  sessionIds: sessionPrints.map((s) => s.id),
  sessionPrints: sessionPrints.map((s) => s.sha256),
  dayPrints,
  occurrencePrints,
  totalReps,
  setCount,
  occurrenceCount
};
console.log(JSON.stringify({
  lastSaved: data.lastSaved || null,
  sessions: logical.sessions.length,
  totalReps,
  occurrenceCount,
  setCount,
  trainingDays: dates.size,
  globalCanonicalSha256: sha256(canonical(heritageCore)),
  monthSnapshots: data.calendarMonthPlanSnapshots ? Object.keys(data.calendarMonthPlanSnapshots).length : 0,
  daySnapshots: data.calendarDayPlanSnapshots ? Object.keys(data.calendarDayPlanSnapshots).length : 0,
  justifications: data.dayJustifications ? Object.keys(data.dayJustifications).length : 0
}, null, 2));
