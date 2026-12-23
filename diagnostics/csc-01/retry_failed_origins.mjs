/**
 * Relance le dump lecture seule des origines dont le serveur n'était pas actif.
 * Démarre un serveur statique AVANT la navigation.
 */
import fs from 'fs';
import path from 'path';
import http from 'http';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const RAW = path.join(ROOT, '.local', 'csc-01', 'raw');
const OUT = path.join(ROOT, '.local', 'csc-01', 'dumps', 'DUMP_RETRY_ORIGINS.json');
const ORIGINS = [
  'http://127.0.0.1:5173',
  'http://localhost:3012',
  'http://127.0.0.1:3010',
  'http://127.0.0.1:3011',
  'http://127.0.0.1:3012',
  'http://127.0.0.1:3014',
  'http://127.0.0.1:3027'
];

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
}

function startStaticServer(origin) {
  const url = new URL(origin);
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end('csc-01-readonly');
    });
    server.listen(Number(url.port), url.hostname, () => resolve(server));
    server.on('error', reject);
  });
}

async function dumpOrigin(origin, context) {
  const server = await startStaticServer(origin);
  const page = await context.newPage();
  const nav = { origin, ok: false, error: null };
  try {
    const resp = await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded', timeout: 10000 });
    nav.status = resp?.status() ?? null;
    nav.ok = true;
    const dump = await page.evaluate(async () => {
      const databases = indexedDB.databases ? await indexedDB.databases() : [];
      const openDb = (name) => new Promise((resolve, reject) => {
        const req = indexedDB.open(name);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve(req.result);
      });
      const readAll = (db, store) => new Promise((resolve, reject) => {
        if (![...db.objectStoreNames].includes(store)) { resolve([]); return; }
        const tx = db.transaction(store, 'readonly');
        const req = tx.objectStore(store).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
      let workouts = [];
      let sessions = [];
      let version = null;
      if (databases.some((d) => d.name === 'WorkoutTrackerDB')) {
        const db = await openDb('WorkoutTrackerDB');
        version = db.version;
        workouts = await readAll(db, 'workouts');
        sessions = await readAll(db, 'workoutSessions');
        db.close();
      }
      return {
        databases: databases.map((d) => ({ name: d.name, version: d.version })),
        workoutVersion: version,
        workoutIds: workouts.map((w) => w?.id ?? null),
        sessionCount: sessions.length,
        justifications: workouts.map((w) => {
          const data = w?.data && typeof w.data === 'object' ? w.data : w;
          const just = data?.dayJustifications && typeof data.dayJustifications === 'object' ? data.dayJustifications : {};
          return { id: w?.id ?? null, n: Object.keys(just).length, dates: Object.keys(just) };
        })
      };
    });
    await page.close();
    server.close();
    return { nav, dump };
  } catch (e) {
    nav.error = String(e?.message || e);
    await page.close();
    server.close();
    return { nav, dump: null };
  }
}

async function main() {
  const tmp = path.join(ROOT, '.local', 'csc-01', 'chrome-dump-profile-retry');
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(path.join(tmp, 'Default', 'IndexedDB'), { recursive: true });
  fs.mkdirSync(path.join(tmp, 'Default', 'Local Storage'), { recursive: true });
  copyDir(path.join(RAW, 'chrome-default', 'IndexedDB'), path.join(tmp, 'Default', 'IndexedDB'));
  copyDir(path.join(RAW, 'chrome-default', 'Local Storage', 'leveldb'), path.join(tmp, 'Default', 'Local Storage', 'leveldb'));
  const context = await chromium.launchPersistentContext(tmp, { channel: 'chrome', headless: true, args: ['--disable-extensions'] });
  const dumps = [];
  for (const origin of ORIGINS) dumps.push(await dumpOrigin(origin, context));
  await context.close();
  fs.writeFileSync(OUT, JSON.stringify({ capturedAt: new Date().toISOString(), dumps }, null, 2));
  console.log(JSON.stringify(dumps.map((d) => ({ origin: d.nav.origin, ok: d.nav.ok, error: d.nav.error, dump: d.dump })), null, 2));
}

main().catch((err) => { console.error(err); process.exit(1); });
