/**
 * CSC-1.8 — recapture lecture seule du patrimoine réel.
 * Copie fichiers vers un dossier distinct. N'ouvre pas React. N'écrit pas dans Chrome Default.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT_DIR = path.join(ROOT, '.local', 'csc-1');
const RAW = path.join(OUT_DIR, 'raw-closeout');
const PROFILE = path.join(OUT_DIR, 'chrome-dump-profile-closeout');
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

function main() {
  fs.mkdirSync(RAW, { recursive: true });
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
  fs.rmSync(PROFILE, { recursive: true, force: true });
  fs.mkdirSync(path.join(PROFILE, 'Default', 'IndexedDB'), { recursive: true });
  copyDir(path.join(RAW, 'IndexedDB'), path.join(PROFILE, 'Default', 'IndexedDB'));
  fs.writeFileSync(path.join(OUT_DIR, 'dumps', 'CLOSEOUT_PHYSICAL.json'), JSON.stringify({ capturedAt, physical }, null, 2));
  const inspect = spawnSync(process.execPath, ['diagnostics/csc-1/inspect_protected_counts.mjs', PROFILE], {
    cwd: ROOT,
    encoding: 'utf8'
  });
  process.stdout.write(inspect.stdout || '');
  process.stderr.write(inspect.stderr || '');
  process.exit(inspect.status ?? 1);
}

main();
