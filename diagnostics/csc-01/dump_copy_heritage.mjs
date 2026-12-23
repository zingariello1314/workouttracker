/**
 * CSC-0.1 — dump lecture seule de la copie déjà préservée.
 * N'ouvre pas l'app React. N'écrit pas dans le profil Chrome réel.
 * Ne recopie pas le profil live.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import http from 'http';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const RAW = path.join(ROOT, '.local', 'csc-01', 'raw');
const OUT = path.join(ROOT, '.local', 'csc-01', 'dumps');

const ORIGINS = [
  'http://localhost:3001',
  'http://127.0.0.1:3001',
  'http://127.0.0.1:4173',
  'http://127.0.0.1:5173',
  'http://localhost:3002',
  'http://localhost:3012',
  'http://127.0.0.1:3010',
  'http://127.0.0.1:3011',
  'http://127.0.0.1:3012',
  'http://127.0.0.1:3014',
  'http://127.0.0.1:3027'
];

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function canonical(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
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

function heritageFromRow(row, sessions) {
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
  const repsByExercise = {};
  const setsByExercise = {};
  const isometric = [];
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
    if (hasReps) {
      totalReps += repVal;
      repsByExercise[exerciseId] = (repsByExercise[exerciseId] || 0) + repVal;
    }
    if (sets) {
      setCount += sets.length;
      setsByExercise[exerciseId] = (setsByExercise[exerciseId] || 0) + sets.length;
      for (const s of sets) {
        if (s?.duration != null || s?.seconds != null || s?.holdSeconds != null) {
          isometric.push({
            key,
            duration: s.duration ?? s.seconds ?? s.holdSeconds ?? null
          });
        }
      }
    }
    const w = parseFloat(String(weights[key] ?? '').replace(',', '.'));
    if (Number.isFinite(w) && w > 0) weightedOccurrences += 1;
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
    return { id, dateStr, sha256: sha256(canonical(payload)), keys: s && typeof s === 'object' ? Object.keys(s).sort() : [] };
  }).sort((a, b) => String(a.id).localeCompare(String(b.id)));

  const dayPrints = Object.keys(dayBuckets).sort().map((date) => ({
    date,
    occurrences: dayBuckets[date].length,
    sha256: sha256(canonical(dayBuckets[date]))
  }));

  const justifications = Object.entries(just).map(([date, j]) => ({
    date,
    reason: j?.reason ?? null,
    hasNote: Boolean(j?.note),
    noteLength: j?.note ? String(j.note).length : 0,
    hasCreatedAt: Boolean(j?.createdAt),
    createdAtValid: j?.createdAt ? !Number.isNaN(new Date(j.createdAt).getTime()) : false,
    extraKeys: j && typeof j === 'object' ? Object.keys(j).filter((k) => !['reason', 'note', 'createdAt', 'updatedAt'].includes(k)) : []
  }));

  const gtgDays = data?.enduranceData?.gtg?.days;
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
    rowId: row?.id ?? null,
    lastSaved: data.lastSaved ?? row?.lastSaved ?? null,
    dataVersion: data.dataVersion ?? null,
    counts: {
      trainingDaysFromMaps: dates.size,
      sessions: sessionPrints.length,
      occurrences: occurrenceCount,
      distinctExercises: exercises.size,
      sets: setCount,
      totalReps,
      weightedOccurrences,
      isometricEntries: isometric.length,
      justifications: justifications.length,
      sessionFeedbacks: data.sessionFeedbacks ? Object.keys(data.sessionFeedbacks).length : 0,
      dayPlanSnapshots: data.calendarDayPlanSnapshots ? Object.keys(data.calendarDayPlanSnapshots).length : 0,
      monthPlanSnapshots: data.calendarMonthPlanSnapshots ? Object.keys(data.calendarMonthPlanSnapshots).length : 0,
      programRevisions: Array.isArray(data.programRevisionLog?.revisions)
        ? data.programRevisionLog.revisions.length
        : (data.programRevisionLog && typeof data.programRevisionLog === 'object' ? Object.keys(data.programRevisionLog).length : 0),
      restDaySwapPrograms: data.restDaySwaps ? Object.keys(data.restDaySwaps).length : 0,
      gtgDays: gtgDays && typeof gtgDays === 'object' ? Object.keys(gtgDays).length : 0,
      sportEventJournal: Array.isArray(data.sportEventJournal) ? data.sportEventJournal.length : (data.sportEventJournal && typeof data.sportEventJournal === 'object' ? Object.keys(data.sportEventJournal).length : 0)
    },
    repsByExercise,
    setsByExercise,
    sessionDates: sessionPrints.map((s) => s.dateStr).filter(Boolean).sort(),
    justifications,
    restDaySwaps: data.restDaySwaps || {},
    programRevisionMeta: data.programRevisionLog
      ? {
          keys: Object.keys(data.programRevisionLog),
          journalIntroducedAt: data.programRevisionLog.journalIntroducedAt || null,
          revisionCount: Array.isArray(data.programRevisionLog.revisions) ? data.programRevisionLog.revisions.length : null
        }
      : null,
    fingerprints: {
      globalCanonicalSha256: sha256(canonical(heritageCore)),
      days: dayPrints,
      sessions: sessionPrints,
      occurrences: occurrencePrints,
      excludedVolatileFields: ['lastSaved', 'progressPhotos', 'bodyTracking*', 'notes personnelles', 'garmin blobs']
    }
  };
}

function startStaticServer(origin) {
  const url = new URL(origin);
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'image/x-icon' });
      res.end('csc-01-readonly');
    });
    server.once('error', () => resolve(null));
    server.listen(Number(url.port), url.hostname, () => resolve(server));
  });
}

async function dumpOrigin(origin, context) {
  const page = context.pages()[0] || (await context.newPage());
  const staticUrl = `${origin}/favicon.ico`;
  const nav = { origin, staticUrl, ok: false, error: null, usedTempServer: false };
  let tempServer = null;
  try {
    const resp = await page.goto(staticUrl, { waitUntil: 'domcontentloaded', timeout: 8000 });
    nav.status = resp?.status() ?? null;
    nav.finalUrl = page.url();
    nav.ok = true;
  } catch (e) {
    tempServer = await startStaticServer(origin);
    if (!tempServer) {
      nav.error = String(e?.message || e);
      return { nav, dump: null, rawLocalOnly: null };
    }
    nav.usedTempServer = true;
    try {
      const resp = await page.goto(staticUrl, { waitUntil: 'domcontentloaded', timeout: 8000 });
      nav.status = resp?.status() ?? null;
      nav.finalUrl = page.url();
      nav.ok = true;
    } catch (e2) {
      nav.error = String(e2?.message || e2);
      tempServer.close();
      return { nav, dump: null, rawLocalOnly: null };
    }
  }

  const dump = await page.evaluate(async () => {
    const databases = indexedDB.databases ? await indexedDB.databases() : [];
    const lsKeys = [];
    for (let i = 0; i < localStorage.length; i += 1) lsKeys.push(localStorage.key(i));
    const openDb = (name) => new Promise((resolve, reject) => {
      const req = indexedDB.open(name);
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve(req.result);
    });
    const readStore = (db, storeName) => new Promise((resolve, reject) => {
      if (![...db.objectStoreNames].includes(storeName)) {
        resolve([]);
        return;
      }
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve(req.result || []);
    });

    const wtInfo = databases.find((d) => d.name === 'WorkoutTrackerDB');
    let workouts = [];
    let sessions = [];
    let savepoints = [];
    let version = null;
    let stores = [];
    if (wtInfo) {
      const db = await openDb('WorkoutTrackerDB');
      version = db.version;
      stores = [...db.objectStoreNames];
      workouts = await readStore(db, 'workouts');
      sessions = await readStore(db, 'workoutSessions');
      savepoints = db.objectStoreNames.contains('workoutSavepoints') ? await readStore(db, 'workoutSavepoints') : [];
      db.close();
    }

    const backup = {};
    for (const k of lsKeys) {
      if (!/workoutData_|dayJustification|storageKey/i.test(k || '')) continue;
      const raw = localStorage.getItem(k);
      let parsed = null;
      try { parsed = JSON.parse(raw); } catch { parsed = null; }
      const data = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed;
      backup[k] = {
        length: raw ? raw.length : 0,
        justificationCount: data?.dayJustifications && typeof data.dayJustifications === 'object'
          ? Object.keys(data.dayJustifications).length
          : null,
        workoutKeys: data && typeof data === 'object' ? Object.keys(data).slice(0, 80) : null
      };
    }

    return {
      href: location.href,
      databases,
      workoutTracker: { version, stores, workoutCount: workouts.length, sessionCount: sessions.length, savepointCount: savepoints.length },
      workouts,
      sessions,
      savepointsMeta: savepoints.map((s) => ({ id: s?.id ?? null, keys: s && typeof s === 'object' ? Object.keys(s) : [] })),
      localStorageKeyCount: lsKeys.length,
      backup
    };
  });

  if (tempServer) tempServer.close();

  const heritageRows = (dump.workouts || []).map((row) => heritageFromRow(row, dump.sessions || []));
  return {
    nav,
    dump: {
      href: dump.href,
      databases: dump.databases,
      workoutTracker: dump.workoutTracker,
      localStorageKeyCount: dump.localStorageKeyCount,
      backup: dump.backup,
      heritageRows,
      rawWorkoutIds: (dump.workouts || []).map((r) => r?.id ?? null),
      rawSessionIds: (dump.sessions || []).map((r) => r?.id ?? null)
    },
    rawLocalOnly: {
      workouts: dump.workouts,
      sessions: dump.sessions
    }
  };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const tmp = path.join(ROOT, '.local', 'csc-01', 'chrome-dump-profile');
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(path.join(tmp, 'Default', 'IndexedDB'), { recursive: true });
  fs.mkdirSync(path.join(tmp, 'Default', 'Local Storage'), { recursive: true });
  const rawIdb = path.join(RAW, 'chrome-default', 'IndexedDB');
  if (fs.existsSync(rawIdb)) copyDir(rawIdb, path.join(tmp, 'Default', 'IndexedDB'));
  const rawLs = path.join(RAW, 'chrome-default', 'Local Storage', 'leveldb');
  if (fs.existsSync(rawLs)) copyDir(rawLs, path.join(tmp, 'Default', 'Local Storage', 'leveldb'));

  const context = await chromium.launchPersistentContext(tmp, {
    channel: 'chrome',
    headless: true,
    args: ['--disable-extensions']
  });
  const dumps = [];
  for (const origin of ORIGINS) {
    dumps.push(await dumpOrigin(origin, context));
  }
  await context.close();

  const publicDump = {
    capturedAt: new Date().toISOString(),
    gitHead: process.env.CSC_GIT_HEAD || '796b55957289fe24da65132c52d36231582e5f39',
    source: 'copy of Chrome Default IndexedDB/LocalStorage captured earlier; React not loaded',
    dumps: dumps.map((d) => ({ nav: d.nav, dump: d.dump }))
  };
  fs.writeFileSync(path.join(OUT, 'DUMP_ORIGINS_HERITAGE.json'), JSON.stringify(publicDump, null, 2));

  const localRaw = {
    capturedAt: publicDump.capturedAt,
    dumps: dumps.map((d) => ({ origin: d.nav.origin, raw: d.rawLocalOnly }))
  };
  fs.writeFileSync(path.join(OUT, 'RAW_WORKOUT_RECORDS.local.json'), JSON.stringify(localRaw));

  const summary = dumps.map((d) => ({
    origin: d.nav.origin,
    navOk: d.nav.ok,
    error: d.nav.error,
    dbCount: d.dump?.databases?.length ?? 0,
    wtVersion: d.dump?.workoutTracker?.version ?? null,
    workouts: d.dump?.workoutTracker?.workoutCount ?? null,
    sessions: d.dump?.workoutTracker?.sessionCount ?? null,
    justifications: d.dump?.heritageRows?.map((r) => r.counts.justifications) ?? null,
    totalReps: d.dump?.heritageRows?.[0]?.counts?.totalReps ?? null,
    global: d.dump?.heritageRows?.[0]?.fingerprints?.globalCanonicalSha256 ?? null
  }));
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
