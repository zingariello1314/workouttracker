/**
 * CSC-0.1 — scan binaire des copies brutes.
 * Lecture seule. N'ouvre pas Chrome. N'écrit que dans .local/csc-01.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const RAW = path.join(ROOT, '.local', 'csc-01', 'raw', 'chrome-default');
const OUT = path.join(ROOT, '.local', 'csc-01', 'dumps', 'RAW_STRING_SCAN.json');

const NEEDLES = [
  'dayJustifications',
  'dayJustificationsVersion',
  'createdAt',
  '"reason":"repos"',
  '"reason":"maladie"',
  '"reason":"flemme"',
  '"reason":"pas_le_temps"',
  '"reason":"autre"',
  'pas_le_temps',
  'workoutData_backup',
  'workoutData_preImport_backup',
  'restDaySwaps'
];

function walkFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(p, acc);
    else acc.push(p);
  }
  return acc;
}

function countNeedle(buf, needle) {
  const n = Buffer.from(needle, 'utf8');
  let count = 0;
  let idx = 0;
  while (idx <= buf.length - n.length) {
    const found = buf.indexOf(n, idx);
    if (found === -1) break;
    count += 1;
    idx = found + n.length;
  }
  return count;
}

function scanDir(dir) {
  const files = walkFiles(dir);
  const totals = Object.fromEntries(NEEDLES.map((n) => [n, 0]));
  const perFileHits = [];
  for (const file of files) {
    const buf = fs.readFileSync(file);
    const hits = {};
    let any = false;
    for (const needle of NEEDLES) {
      const c = countNeedle(buf, needle);
      if (c) {
        hits[needle] = c;
        totals[needle] += c;
        any = true;
      }
    }
    if (any) {
      perFileHits.push({
        file: path.relative(RAW, file).replace(/\\/g, '/'),
        bytes: buf.length,
        hits
      });
    }
  }
  return { files: files.length, totals, perFileHits };
}

const result = {
  capturedAt: new Date().toISOString(),
  method: 'utf8 substring scan of copied IndexedDB/LocalStorage files; counts are occurrences, not parsed records',
  limits: [
    'LevelDB compression or encoding can hide strings',
    'A hit does not prove a currently live record',
    'Absence of a hit does not prove historical absence if data was compacted away'
  ],
  indexeddb: scanDir(path.join(RAW, 'IndexedDB')),
  localStorage: scanDir(path.join(RAW, 'Local Storage'))
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(result, null, 2));
console.log(JSON.stringify({
  idbFiles: result.indexeddb.files,
  lsFiles: result.localStorage.files,
  idbTotals: result.indexeddb.totals,
  lsTotals: result.localStorage.totals,
  idbHitFiles: result.indexeddb.perFileHits.length,
  lsHitFiles: result.localStorage.perFileHits.length
}, null, 2));
