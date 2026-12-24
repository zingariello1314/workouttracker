/**
 * CSC-1 — lecture des compteurs protégés depuis la copie brute CSC-0.1.
 * N'ouvre pas Chrome Default.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SRC = path.join(ROOT, '.local', 'csc-01', 'raw', 'chrome-default', 'IndexedDB');
const PROFILE = path.join(ROOT, '.local', 'csc-1', 'chrome-dump-profile-csc01');

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
}

fs.rmSync(PROFILE, { recursive: true, force: true });
fs.mkdirSync(path.join(PROFILE, 'Default', 'IndexedDB'), { recursive: true });
copyDir(
  path.join(SRC, 'http_localhost_3001.indexeddb.leveldb'),
  path.join(PROFILE, 'Default', 'IndexedDB', 'http_localhost_3001.indexeddb.leveldb')
);
const blob = path.join(SRC, 'http_localhost_3001.indexeddb.blob');
if (fs.existsSync(blob)) {
  copyDir(blob, path.join(PROFILE, 'Default', 'IndexedDB', 'http_localhost_3001.indexeddb.blob'));
}

const inspect = spawnSync(process.execPath, ['diagnostics/csc-1/inspect_protected_counts.mjs', PROFILE], {
  cwd: ROOT,
  encoding: 'utf8'
});
process.stdout.write(inspect.stdout || '');
process.stderr.write(inspect.stderr || '');
process.exit(inspect.status ?? 1);
