/**
 * CSC-1.0 — nouvelle baseline lecture seule du patrimoine réel.
 * Copie fichiers + dump favicon. N'ouvre pas React. N'écrit pas dans Chrome Default.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT_DIR = path.join(ROOT, '.local', 'csc-1');
const RAW = path.join(OUT_DIR, 'raw');
const DUMPS = path.join(OUT_DIR, 'dumps');
const CHROME_DEFAULT = path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'User Data', 'Default');

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
}

function canonical(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function hashDir(dir) {
  const hash = crypto.createHash('sha256');
  const files = [];
  const walk = (d, rel = '') => {
    if (!fs.existsSync(d)) return;
    for (const entry of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = path.join(d, entry.name);
      const r = path.join(rel, entry.name);
      if (entry.isDirectory()) walk(p, r);
      else files.push(r.replace(/\\/g, '/'));
    }
  };
  walk(dir);
  let bytes = 0;
  for (const rel of files) {
    const buf = fs.readFileSync(path.join(dir, rel));
    bytes += buf.length;
    hash.update(rel);
    hash.update(buf);
  }
  return { sha256: hash.digest('hex'), fileCount: files.length, bytes };
}

function dateFromKey(key) {
  const m = String(key).match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : null;
}

function heritageFrom(row, sessions) {
  const data = row?.data && typeof row.data === 'object' ? row.data : row || {};
  const checked = data.checkedExercises || {};
  const reps = data.reps || {};
  const weights = data.exerciseWeights || {};
  const setLogs = data.exerciseSetLogs || {};
  const just = data.dayJustifications && typeof data.dayJustifications === 'object' ? data.dayJustifications : {};
  const dates = new Set();
  const exercises = new Set();
  let occurrenceCount = 0;
  let setCount = 0;
  let totalReps = 0;
  let weightedOccurrences = 0;
  const dayBuckets = {};
  const occurrencePrints = [];
  const keys = new Set([...Object.keys(checked), ...Object.keys(reps), ...Object.keys(setLogs)]);
  for (const key of [...keys].sort()) {
    const date = dateFromKey(key);
    const exerciseId = date ? key.slice(11) : key;
    const isChecked = checked[key] === true;
    const repVal = parseInt(String(reps[key] ?? ''), 10);
    const hasReps = Number.isFinite(repVal) && repVal > 0;
    const sets = Array.isArray(setLogs[key]?.sets) ? setLogs[key].sets : null;
    if (!isChecked && !hasReps && !sets) continue;
    occurrenceCount += 1;
    if (date) dates.add(date);
    if (exerciseId) exercises.add(exerciseId);
    if (hasReps) totalReps += repVal;
    if (sets) setCount += sets.length;
    const w = parseFloat(String(weights[key] ?? '').replace(',', '.'));
    if (Number.isFinite(w) && w > 0) weightedOccurrences += 1;
    const occ = {
      key,
      checked: isChecked,
      reps: hasReps ? repVal : 0,
      weight: Number.isFinite(w) ? w : null,
      sets: sets ? sets.map((s) => ({ reps: s?.reps ?? null, weight: s?.weight ?? null })) : null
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
    return {
      id,
      dateStr,
      sha256: sha256(canonical({
        id,
        dateStr,
        checkedExercises: s?.checkedExercises || s?.data?.checkedExercises || null,
        reps: s?.reps || s?.data?.reps || null,
        exerciseSetLogs: s?.exerciseSetLogs || s?.data?.exerciseSetLogs || null
      }))
    };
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
  return {
    lastSaved: data.lastSaved ?? row?.lastSaved ?? null,
    counts: {
      trainingDaysFromMaps: dates.size,
      sessions: sessionPrints.length,
      occurrences: occurrenceCount,
      distinctExercises: exercises.size,
      sets: setCount,
      totalReps,
      weightedOccurrences,
      justifications: Object.keys(just).length,
      sessionFeedbacks: data.sessionFeedbacks ? Object.keys(data.sessionFeedbacks).length : 0,
      dayPlanSnapshots: data.calendarDayPlanSnapshots ? Object.keys(data.calendarDayPlanSnapshots).length : 0,
      monthPlanSnapshots: data.calendarMonthPlanSnapshots ? Object.keys(data.calendarMonthPlanSnapshots).length : 0,
      programRevisions: data.programRevisionLog ? 1 : 0,
      restDaySwapPrograms: data.restDaySwaps ? Object.keys(data.restDaySwaps).length : 0,
      gtgDays: data?.enduranceData?.gtg?.days ? Object.keys(data.enduranceData.gtg.days).length : 0
    },
    sessionIds: sessionPrints.map((s) => s.id),
    sessionDates: sessionPrints.map((s) => s.dateStr).filter(Boolean).sort(),
    fingerprints: {
      globalCanonicalSha256: sha256(canonical(heritageCore)),
      days: dayPrints,
      sessions: sessionPrints,
      occurrences: occurrencePrints,
      excludedVolatileFields: ['lastSaved', 'progressPhotos', 'bodyTracking*', 'notes personnelles', 'garmin blobs']
    }
  };
}

async function main() {
  fs.mkdirSync(RAW, { recursive: true });
  fs.mkdirSync(DUMPS, { recursive: true });
  const capturedAt = new Date().toISOString();
  const srcLevel = path.join(CHROME_DEFAULT, 'IndexedDB', 'http_localhost_3001.indexeddb.leveldb');
  const srcBlob = path.join(CHROME_DEFAULT, 'IndexedDB', 'http_localhost_3001.indexeddb.blob');
  copyDir(srcLevel, path.join(RAW, 'IndexedDB', 'http_localhost_3001.indexeddb.leveldb'));
  if (fs.existsSync(srcBlob)) copyDir(srcBlob, path.join(RAW, 'IndexedDB', 'http_localhost_3001.indexeddb.blob'));
  const physical = {
    capturedAt,
    chromeRunningDuringCopy: true,
    copyMethod: 'hot file copy of LevelDB — not an atomic snapshot',
    localhost3001Leveldb: hashDir(path.join(RAW, 'IndexedDB', 'http_localhost_3001.indexeddb.leveldb')),
    localhost3001Blob: fs.existsSync(path.join(RAW, 'IndexedDB', 'http_localhost_3001.indexeddb.blob'))
      ? hashDir(path.join(RAW, 'IndexedDB', 'http_localhost_3001.indexeddb.blob'))
      : null
  };

  const tmp = path.join(OUT_DIR, 'chrome-dump-profile');
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(path.join(tmp, 'Default', 'IndexedDB'), { recursive: true });
  copyDir(path.join(RAW, 'IndexedDB'), path.join(tmp, 'Default', 'IndexedDB'));
  const context = await chromium.launchPersistentContext(tmp, {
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
    const sessions = db.objectStoreNames.contains('workoutSessions') ? await readAll('workoutSessions') : [];
    const version = db.version;
    const stores = [...db.objectStoreNames];
    db.close();
    return { version, stores, workouts, sessions };
  });
  await context.close();

  const row = logical.workouts[0] || null;
  const heritage = heritageFrom(row, logical.sessions);
  const publicBaseline = {
    capturedAt,
    gitHead: process.env.CSC_GIT_HEAD || null,
    origin: 'http://localhost:3001',
    dbVersion: logical.version,
    stores: logical.stores,
    workoutIds: logical.workouts.map((w) => w?.id ?? null),
    physical,
    logicalDumpCoherent: Boolean(row),
    heritage
  };
  fs.writeFileSync(path.join(DUMPS, 'BASELINE_PUBLIC.json'), JSON.stringify({
    ...publicBaseline,
    heritage: {
      ...heritage,
      fingerprints: {
        globalCanonicalSha256: heritage.fingerprints.globalCanonicalSha256,
        dayCount: heritage.fingerprints.days.length,
        sessionCount: heritage.fingerprints.sessions.length,
        occurrenceCount: heritage.fingerprints.occurrences.length,
        excludedVolatileFields: heritage.fingerprints.excludedVolatileFields
      }
    }
  }, null, 2));
  fs.writeFileSync(path.join(DUMPS, 'BASELINE_FINGERPRINTS.local.json'), JSON.stringify(publicBaseline, null, 2));
  console.log(JSON.stringify({
    capturedAt,
    lastSaved: heritage.lastSaved,
    counts: heritage.counts,
    global: heritage.fingerprints.globalCanonicalSha256,
    dbVersion: logical.version,
    physicalLeveldb: physical.localhost3001Leveldb
  }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
