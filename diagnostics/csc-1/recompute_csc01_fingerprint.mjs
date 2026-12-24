/**
 * Recalcule l'empreinte CSC-0.1 sur le dump logique actuel pour comparer les méthodes.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const RAW = path.join(ROOT, '.local', 'csc-1', 'raw', 'IndexedDB');
const OUT = path.join(ROOT, '.local', 'csc-1', 'dumps', 'FINGERPRINT_METHOD_COMPARE.json');

function canonical(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
}
function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}
function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
}
function dateFromKey(key) {
  const m = String(key).match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : null;
}

function csc01Heritage(row, sessions) {
  const data = row?.data && typeof row.data === 'object' ? row.data : row || {};
  const checked = data.checkedExercises || {};
  const reps = data.reps || {};
  const weights = data.exerciseWeights || {};
  const setLogs = data.exerciseSetLogs || {};
  let occurrenceCount = 0;
  let setCount = 0;
  let totalReps = 0;
  const dayBuckets = {};
  const occurrencePrints = [];
  const keys = new Set([...Object.keys(checked), ...Object.keys(reps), ...Object.keys(setLogs)]);
  for (const key of [...keys].sort()) {
    const date = dateFromKey(key);
    const isChecked = checked[key] === true;
    const repVal = parseInt(String(reps[key] ?? ''), 10);
    const hasReps = Number.isFinite(repVal) && repVal > 0;
    const sets = Array.isArray(setLogs[key]?.sets) ? setLogs[key].sets : null;
    if (!isChecked && !hasReps && !sets) continue;
    occurrenceCount += 1;
    if (hasReps) totalReps += repVal;
    if (sets) setCount += sets.length;
    const w = parseFloat(String(weights[key] ?? '').replace(',', '.'));
    const occ = {
      key,
      checked: isChecked,
      reps: hasReps ? repVal : 0,
      weight: Number.isFinite(w) ? w : null,
      sets: sets ? sets.map((s) => ({ reps: s?.reps ?? null, weight: s?.weight ?? null, duration: s?.duration ?? s?.seconds ?? s?.holdSeconds ?? null })) : null
    };
    occurrencePrints.push({ key, sha256: sha256(canonical(occ)) });
    if (date) {
      if (!dayBuckets[date]) dayBuckets[date] = [];
      dayBuckets[date].push(occ);
    }
  }
  const sessionPrints = (sessions || []).map((s) => {
    const id = s?.id ?? null;
    const dateStr = s?.dateStr || (typeof id === 'string' && id.includes(':') ? id.split(':').slice(1).join(':') : null);
    const payload = {
      id,
      dateStr,
      checkedExercises: s?.checkedExercises || s?.data?.checkedExercises || null,
      reps: s?.reps || s?.data?.reps || null,
      exerciseSetLogs: s?.exerciseSetLogs || s?.data?.exerciseSetLogs || null
    };
    return { id, dateStr, sha256: sha256(canonical(payload)) };
  }).sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const dayPrints = Object.keys(dayBuckets).sort().map((date) => ({
    date,
    occurrences: dayBuckets[date].length,
    sha256: sha256(canonical(dayBuckets[date]))
  }));
  const heritageCore = {
    sessionIds: sessionPrints.map((s) => s.id),
    sessionPrints: sessionPrints.map((s) => s.sha256),
    dayPrints: dayPrints.map((d) => d.sha256),
    occurrencePrints: occurrencePrints.map((o) => o.sha256),
    totalReps,
    setCount,
    occurrenceCount
  };
  return sha256(canonical(heritageCore));
}

async function main() {
  const tmp = path.join(ROOT, '.local', 'csc-1', 'chrome-dump-profile-fp');
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(path.join(tmp, 'Default', 'IndexedDB'), { recursive: true });
  copyDir(RAW, path.join(tmp, 'Default', 'IndexedDB'));
  const context = await chromium.launchPersistentContext(tmp, { channel: 'chrome', headless: true, args: ['--disable-extensions'] });
  const page = context.pages()[0] || (await context.newPage());
  await page.goto('http://localhost:3001/favicon.ico', { waitUntil: 'domcontentloaded', timeout: 15000 });
  const logical = await page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('WorkoutTrackerDB');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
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
    return { workouts, sessions };
  });
  await context.close();
  const global = csc01Heritage(logical.workouts[0], logical.sessions);
  const result = {
    csc01Reported: 'd94eb918aa7a3926f0e08bfda80bd815251748322c850477412283e25d6e2f40',
    recomputedWithCsc01Method: global,
    match: global === 'd94eb918aa7a3926f0e08bfda80bd815251748322c850477412283e25d6e2f40'
  };
  fs.writeFileSync(OUT, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
}

main().catch((err) => { console.error(err); process.exit(1); });
