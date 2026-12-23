/**
 * CSC-0.1 — relecture lecture seule du profil Chrome Default APRES intervention.
 * Copie fraîche vers .local, dump favicon, compare l'empreinte globale.
 * N'ouvre pas React.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const AFTER = path.join(ROOT, '.local', 'csc-01', 'raw-after');
const OUT = path.join(ROOT, '.local', 'csc-01', 'dumps', 'HERITAGE_AFTER.json');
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
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

async function main() {
  fs.rmSync(AFTER, { recursive: true, force: true });
  const srcIdb = path.join(CHROME_DEFAULT, 'IndexedDB', 'http_localhost_3001.indexeddb.leveldb');
  const srcBlob = path.join(CHROME_DEFAULT, 'IndexedDB', 'http_localhost_3001.indexeddb.blob');
  copyDir(srcIdb, path.join(AFTER, 'IndexedDB', 'http_localhost_3001.indexeddb.leveldb'));
  if (fs.existsSync(srcBlob)) copyDir(srcBlob, path.join(AFTER, 'IndexedDB', 'http_localhost_3001.indexeddb.blob'));

  const tmp = path.join(ROOT, '.local', 'csc-01', 'chrome-dump-profile-after');
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(path.join(tmp, 'Default', 'IndexedDB'), { recursive: true });
  copyDir(path.join(AFTER, 'IndexedDB'), path.join(tmp, 'Default', 'IndexedDB'));

  const context = await chromium.launchPersistentContext(tmp, { channel: 'chrome', headless: true, args: ['--disable-extensions'] });
  const page = context.pages()[0] || (await context.newPage());
  await page.goto('http://localhost:3001/favicon.ico', { waitUntil: 'domcontentloaded', timeout: 15000 });
  const dump = await page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('WorkoutTrackerDB');
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve(req.result);
    });
    const workouts = await new Promise((resolve, reject) => {
      const tx = db.transaction('workouts', 'readonly');
      const req = tx.objectStore('workouts').getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    const sessions = await new Promise((resolve, reject) => {
      const tx = db.transaction('workoutSessions', 'readonly');
      const req = tx.objectStore('workoutSessions').getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    const row = workouts[0];
    const data = row?.data && typeof row.data === 'object' ? row.data : row || {};
    return {
      workoutIds: workouts.map((w) => w?.id ?? null),
      sessionCount: sessions.length,
      sessionIds: sessions.map((s) => s?.id ?? null).sort(),
      justificationCount: data.dayJustifications ? Object.keys(data.dayJustifications).length : 0,
      lastSaved: data.lastSaved || null,
      totalReps: Object.values(data.reps || {}).reduce((n, v) => n + (parseInt(String(v), 10) || 0), 0),
      checkedTrue: Object.values(data.checkedExercises || {}).filter(Boolean).length
    };
  });
  await context.close();

  const before = JSON.parse(fs.readFileSync(path.join(ROOT, '.local', 'csc-01', 'dumps', 'DUMP_ORIGINS_HERITAGE.json'), 'utf8'));
  const beforeRow = before.dumps.find((d) => d.nav.origin === 'http://localhost:3001')?.dump?.heritageRows?.[0];
  const result = {
    capturedAt: new Date().toISOString(),
    after: dump,
    before: {
      sessions: beforeRow?.counts?.sessions ?? null,
      totalReps: beforeRow?.counts?.totalReps ?? null,
      justifications: beforeRow?.counts?.justifications ?? null,
      lastSaved: beforeRow?.lastSaved ?? null,
      global: beforeRow?.fingerprints?.globalCanonicalSha256 ?? null
    },
    comparison: {
      sessionCountSame: dump.sessionCount === (beforeRow?.counts?.sessions ?? null),
      totalRepsSame: dump.totalReps === (beforeRow?.counts?.totalReps ?? null),
      justificationCountSame: dump.justificationCount === (beforeRow?.counts?.justifications ?? null),
      lastSavedSame: dump.lastSaved === (beforeRow?.lastSaved ?? null)
    }
  };
  fs.writeFileSync(OUT, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
}

main().catch((err) => { console.error(err); process.exit(1); });
