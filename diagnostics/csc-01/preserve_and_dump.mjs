/**
 * CSC-0.1 — préservation brute + dump lecture seule.
 * N'ouvre pas l'application React. N'écrit pas dans le profil Chrome réel.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const RAW = path.join(ROOT, '.local', 'csc-01', 'raw');
const OUT = path.join(ROOT, '.local', 'csc-01', 'dumps');
const CHROME_DEFAULT = path.join(
  process.env.LOCALAPPDATA,
  'Google',
  'Chrome',
  'User Data',
  'Default'
);

const ORIGINS = [
  { origin: 'http://localhost:3001', folder: 'http_localhost_3001' },
  { origin: 'http://127.0.0.1:3001', folder: 'http_127.0.0.1_3001' },
  { origin: 'http://127.0.0.1:4173', folder: 'http_127.0.0.1_4173' },
  { origin: 'http://127.0.0.1:5173', folder: 'http_127.0.0.1_5173' },
  { origin: 'http://localhost:3002', folder: 'http_localhost_3002' },
  { origin: 'http://localhost:3012', folder: 'http_localhost_3012' },
  { origin: 'http://127.0.0.1:3010', folder: 'http_127.0.0.1_3010' },
  { origin: 'http://127.0.0.1:3011', folder: 'http_127.0.0.1_3011' },
  { origin: 'http://127.0.0.1:3012', folder: 'http_127.0.0.1_3012' },
  { origin: 'http://127.0.0.1:3014', folder: 'http_127.0.0.1_3014' },
  { origin: 'http://127.0.0.1:3027', folder: 'http_127.0.0.1_3027' }
];

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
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

function dirStats(dir) {
  let files = 0;
  let bytes = 0;
  const walk = (d) => {
    if (!fs.existsSync(d)) return;
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, entry.name);
      if (entry.isDirectory()) walk(p);
      else {
        files += 1;
        bytes += fs.statSync(p).size;
      }
    }
  };
  walk(dir);
  return { files, bytes };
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
  for (const rel of files) {
    hash.update(rel);
    hash.update(fs.readFileSync(path.join(dir, rel)));
  }
  return { sha256: hash.digest('hex'), fileCount: files.length };
}

function preserve() {
  fs.mkdirSync(RAW, { recursive: true });
  const capturedAt = new Date().toISOString();
  const manifest = {
    capturedAt,
    chromeProfile: CHROME_DEFAULT,
    chromeRunningDuringCopy: true,
    copyMethod: 'fs.copyFileSync of IndexedDB/Local Storage while Chrome is running — snapshot may be slightly inconsistent',
    sources: []
  };

  const idbRoot = path.join(CHROME_DEFAULT, 'IndexedDB');
  for (const item of ORIGINS) {
    for (const suffix of ['.indexeddb.leveldb', '.indexeddb.blob']) {
      const src = path.join(idbRoot, item.folder + suffix);
      if (!fs.existsSync(src)) continue;
      const dest = path.join(RAW, 'chrome-default', 'IndexedDB', item.folder + suffix);
      const stat = fs.statSync(src);
      if (stat.isDirectory()) copyDir(src, dest);
      else {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(src, dest);
      }
      const stats = stat.isDirectory() ? dirStats(dest) : { files: 1, bytes: fs.statSync(dest).size };
      const digest = stat.isDirectory() ? hashDir(dest) : { sha256: sha256File(dest), fileCount: 1 };
      manifest.sources.push({
        kind: 'indexeddb-files',
        originFolder: item.folder + suffix,
        origin: item.origin,
        dest,
        ...stats,
        ...digest
      });
    }
  }

  const lsSrc = path.join(CHROME_DEFAULT, 'Local Storage', 'leveldb');
  if (fs.existsSync(lsSrc)) {
    const dest = path.join(RAW, 'chrome-default', 'Local Storage', 'leveldb');
    copyDir(lsSrc, dest);
    manifest.sources.push({
      kind: 'localstorage-leveldb',
      origin: 'chrome-default-all-origins',
      dest,
      ...dirStats(dest),
      ...hashDir(dest)
    });
  }

  fs.writeFileSync(path.join(RAW, 'MANIFEST_RAW_FILES.json'), JSON.stringify(manifest, null, 2));
  return manifest;
}

async function dumpOrigin(origin) {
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
  const page = context.pages()[0] || (await context.newPage());
  const staticUrl = `${origin}/favicon.ico`;
  const nav = { origin, staticUrl, ok: false, error: null };
  try {
    const resp = await page.goto(staticUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
    nav.status = resp?.status() ?? null;
    nav.finalUrl = page.url();
    nav.ok = true;
  } catch (e) {
    nav.error = String(e?.message || e);
    await context.close();
    return { nav, dump: null };
  }

  const dump = await page.evaluate(async () => {
    const databases = indexedDB.databases ? await indexedDB.databases() : [];
    const lsKeys = [];
    for (let i = 0; i < localStorage.length; i += 1) lsKeys.push(localStorage.key(i));

    const openDb = (name, version) =>
      new Promise((resolve, reject) => {
        const req = version ? indexedDB.open(name, version) : indexedDB.open(name);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve(req.result);
      });

    const readStore = (db, storeName) =>
      new Promise((resolve, reject) => {
        if (![...db.objectStoreNames].includes(storeName)) {
          resolve({ missing: true, records: [] });
          return;
        }
        const tx = db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const req = store.getAll();
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve({ missing: false, records: req.result || [] });
      });

    const summarizeWorkoutRow = (row) => {
      const data = row?.data && typeof row.data === 'object' ? row.data : row;
      const just = data?.dayJustifications && typeof data.dayJustifications === 'object' ? data.dayJustifications : {};
      const justEntries = Object.entries(just).map(([date, j]) => ({
        date,
        reason: j?.reason ?? null,
        hasNote: Boolean(j?.note),
        noteLength: j?.note ? String(j.note).length : 0,
        hasCreatedAt: Boolean(j?.createdAt),
        createdAtValid: j?.createdAt ? !Number.isNaN(new Date(j.createdAt).getTime()) : false,
        hasUpdatedAt: Boolean(j?.updatedAt),
        extraKeys: j && typeof j === 'object' ? Object.keys(j).filter((k) => !['reason', 'note', 'createdAt', 'updatedAt'].includes(k)) : []
      }));
      const checked = data?.checkedExercises || {};
      const reps = data?.reps || {};
      const dates = new Set();
      Object.keys(checked).forEach((k) => {
        if (checked[k]) dates.add(String(k).slice(0, 10));
      });
      Object.keys(reps).forEach((k) => {
        const n = parseInt(String(reps[k]), 10);
        if (Number.isFinite(n) && n > 0) dates.add(String(k).slice(0, 10));
      });
      let totalReps = 0;
      Object.values(reps).forEach((v) => {
        const n = parseInt(String(v), 10);
        if (Number.isFinite(n) && n > 0) totalReps += n;
      });
      const gtgDays = data?.enduranceData?.gtg?.days;
      return {
        rowId: row?.id ?? null,
        topKeys: row && typeof row === 'object' ? Object.keys(row) : [],
        dataKeys: data && typeof data === 'object' ? Object.keys(data) : [],
        justificationCount: justEntries.length,
        justifications: justEntries,
        restDaySwapPrograms: data?.restDaySwaps ? Object.keys(data.restDaySwaps) : [],
        restDaySwapWeeks: data?.restDaySwaps
          ? Object.values(data.restDaySwaps).reduce((n, weeks) => n + (weeks && typeof weeks === 'object' ? Object.keys(weeks).length : 0), 0)
          : 0,
        dayPlanSnapshots: data?.calendarDayPlanSnapshots ? Object.keys(data.calendarDayPlanSnapshots).length : 0,
        monthPlanSnapshots: data?.calendarMonthPlanSnapshots ? Object.keys(data.calendarMonthPlanSnapshots).length : 0,
        sessionFeedbacks: data?.sessionFeedbacks ? Object.keys(data.sessionFeedbacks).length : 0,
        checkedTrue: Object.values(checked).filter(Boolean).length,
        repsKeys: Object.keys(reps).length,
        totalReps,
        trainingDatesFromMaps: dates.size,
        gtgDayCount: gtgDays && typeof gtgDays === 'object' ? Object.keys(gtgDays).length : 0,
        dayJustificationsVersion: data?.dayJustificationsVersion ?? null
      };
    };

    const dbDumps = [];
    for (const info of databases) {
      if (!info?.name) continue;
      try {
        const db = await openDb(info.name);
        const stores = [...db.objectStoreNames];
        const storeSummaries = {};
        for (const storeName of stores) {
          const { records } = await readStore(db, storeName);
          storeSummaries[storeName] = {
            count: records.length,
            ids: records.map((r) => r?.id ?? r?.key ?? null).slice(0, 50)
          };
          if (info.name === 'WorkoutTrackerDB' && storeName === 'workouts') {
            storeSummaries[storeName].workoutRows = records.map(summarizeWorkoutRow);
          }
          if (info.name === 'WorkoutTrackerDB' && storeName === 'workoutSessions') {
            storeSummaries[storeName].sessionCount = records.length;
            storeSummaries[storeName].sessionDates = records.map((r) => r?.dateStr || r?.id).slice(0, 20);
            storeSummaries[storeName].sessionDatesAllCount = records.length;
          }
        }
        dbDumps.push({
          name: info.name,
          version: db.version,
          stores,
          storeSummaries
        });
        db.close();
      } catch (e) {
        dbDumps.push({ name: info.name, error: String(e?.message || e) });
      }
    }

    const backupKeys = lsKeys.filter((k) =>
      /workoutData_backup|workoutData_lastSaved|workoutData_preImport|USE_REMOTE_API_TODAY|storageKey/i.test(k || '')
    );
    const backupMeta = backupKeys.map((k) => {
      const raw = localStorage.getItem(k);
      let parsed = null;
      let justificationCount = null;
      try {
        parsed = JSON.parse(raw);
        const data = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed;
        if (data?.dayJustifications && typeof data.dayJustifications === 'object') {
          justificationCount = Object.keys(data.dayJustifications).length;
        }
      } catch {
        parsed = null;
      }
      return {
        key: k,
        length: raw ? raw.length : 0,
        justificationCount,
        looksJson: Boolean(parsed)
      };
    });

    return {
      href: location.href,
      databases,
      dbDumps,
      localStorageKeyCount: lsKeys.length,
      backupMeta
    };
  });

  await context.close();
  return { nav, dump };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const manifest = preserve();
  const dumps = [];
  for (const origin of ['http://localhost:3001', 'http://127.0.0.1:3001', 'http://127.0.0.1:4173']) {
    dumps.push(await dumpOrigin(origin));
  }
  const result = {
    capturedAt: new Date().toISOString(),
    gitHead: process.env.CSC_GIT_HEAD || null,
    manifestSources: manifest.sources.map((s) => ({
      kind: s.kind,
      origin: s.origin,
      originFolder: s.originFolder || null,
      files: s.files,
      bytes: s.bytes,
      sha256: s.sha256
    })),
    dumps
  };
  fs.writeFileSync(path.join(OUT, 'DUMP_READONLY.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify({
    sources: result.manifestSources.length,
    dumps: dumps.map((d) => ({
      origin: d.nav.origin,
      navOk: d.nav.ok,
      status: d.nav.status,
      error: d.nav.error,
      dbCount: d.dump?.databases?.length ?? 0,
      workoutRows: d.dump?.dbDumps?.find((x) => x.name === 'WorkoutTrackerDB')?.storeSummaries?.workouts?.count ?? null,
      justifications: d.dump?.dbDumps?.find((x) => x.name === 'WorkoutTrackerDB')?.storeSummaries?.workouts?.workoutRows?.map((r) => ({
        id: r.rowId,
        n: r.justificationCount
      })) ?? null
    }))
  }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
