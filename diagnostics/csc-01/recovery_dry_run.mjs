/**
 * CSC-0.1 — simulation de récupération sur fixtures isolées.
 * Aucune écriture dans le stockage réel.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { cleanJustifications } from '../../src/utils/dayJustificationUtils.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, '.local', 'csc-01', 'dumps', 'RECOVERY_DRY_RUN.json');

const isolatedCopy = {
  '2026-12-01': { reason: 'repos', createdAt: '2026-12-01T08:00:00.000Z' },
  '2026-12-02': { reason: 'maladie' },
  '2026-12-03': { reason: 'sick', createdAt: '2026-12-03T08:00:00.000Z' },
  '2026-12-04': { reason: 'flemme', createdAt: 'not-a-date', note: 'legacy' }
};

function proposeRecovery(entry) {
  const missing = [];
  if (!entry.createdAt) missing.push('createdAt');
  if (entry.createdAt && Number.isNaN(new Date(entry.createdAt).getTime())) missing.push('createdAt_invalid');
  const known = ['repos', 'maladie', 'flemme', 'pas_le_temps', 'autre'];
  const reasonOk = known.includes(entry.reason);
  return {
    recoverable: reasonOk,
    proposed: reasonOk
      ? {
          reason: entry.reason,
          note: entry.note || '',
          createdAt: entry.createdAt && !Number.isNaN(new Date(entry.createdAt).getTime()) ? entry.createdAt : null,
          createdAtUnknown: !entry.createdAt || Number.isNaN(new Date(entry.createdAt).getTime()),
          provenance: 'dry-run-isolated-copy'
        }
      : null,
    missing,
    inventedCreatedAt: false
  };
}

const { cleaned, removed } = cleanJustifications(isolatedCopy);
const dry = Object.entries(isolatedCopy).map(([date, entry]) => ({
  date,
  before: entry,
  survivesCurrentClean: Boolean(cleaned[date]),
  recovery: proposeRecovery(entry)
}));

const realAccessible = {
  source: 'Chrome Default copy localhost:3001 workouts.main',
  rawJustifications: 0,
  recoverableFromAccessibleSources: 0
};

const result = {
  capturedAt: new Date().toISOString(),
  realAccessible,
  isolatedFixture: {
    beforeCount: Object.keys(isolatedCopy).length,
    afterCurrentCleanCount: Object.keys(cleaned).length,
    removedByCurrentClean: removed,
    rows: dry
  },
  note: 'Aucune restauration réelle. createdAt inconnu conservé comme inconnu.'
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
