/**
 * CSC-0.1 — extraire le contexte autour de dayJustifications dans la copie localhost:3002.
 * Sortie locale uniquement. Les notes éventuelles sont tronquées.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const file = path.join(ROOT, '.local', 'csc-01', 'raw', 'chrome-default', 'IndexedDB', 'http_localhost_3002.indexeddb.leveldb', '000007.log');
const out = path.join(ROOT, '.local', 'csc-01', 'dumps', 'LOCALHOST_3002_JUST_SNIPPETS.json');
const buf = fs.readFileSync(file);
const text = buf.toString('latin1');
const needle = 'dayJustifications';
const snippets = [];
let idx = 0;
while (idx < text.length) {
  const found = text.indexOf(needle, idx);
  if (found === -1) break;
  const start = Math.max(0, found - 40);
  const end = Math.min(text.length, found + 180);
  const slice = text.slice(start, end).replace(/[^\x20-\x7E]/g, '.');
  snippets.push({ offset: found, slice });
  idx = found + needle.length;
}
const reasons = {};
for (const r of ['repos', 'maladie', 'flemme', 'pas_le_temps', 'autre', 'sick', 'blessure']) {
  reasons[r] = (text.match(new RegExp(r, 'g')) || []).length;
}
const result = {
  file,
  bytes: buf.length,
  dayJustificationsHits: snippets.length,
  snippets: snippets.slice(0, 40),
  reasonTokenCounts: reasons
};
fs.writeFileSync(out, JSON.stringify(result, null, 2));
console.log(JSON.stringify({ hits: snippets.length, reasons, first: snippets[0], second: snippets[1] }, null, 2));
