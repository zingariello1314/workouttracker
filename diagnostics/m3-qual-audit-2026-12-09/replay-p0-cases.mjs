import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const dest = path.resolve('diagnostics/m3-qual-audit-2026-12-09');

// Vitest/babel not needed — import compiled? Use dynamic import of source via vite-node alternative:
// Direct path may fail on bare imports. Use vitest's environment via spawning instead.
const live = JSON.parse(fs.readFileSync(path.join(dest, 'replay/LIVE_INPUTS.json'), 'utf8'));
const chron = JSON.parse(fs.readFileSync(path.join(dest, 'case-chronologies.json'), 'utf8'));

const snapshot = {
  reps: live.sources.reps,
  checkedExercises: live.sources.checkedExercises,
  exerciseSetLogs: live.sources.exerciseSetLogs,
  exerciseWeights: live.sources.exerciseWeights,
  enduranceData: live.sources.enduranceData
};

fs.writeFileSync(
  path.join(dest, 'replay-snapshot-mini.json'),
  JSON.stringify(
    {
      note: 'Isolated copy for P0 replay — personal data not mutated in app stores',
      digest: live.fingerprints?.digest,
      cases: Object.fromEntries(
        Object.entries(chron.chronologies || {}).map(([k, v]) => [
          k,
          {
            exerciseId: v.exerciseId,
            sessionCount: v.sessionCount,
            recent: (v.rows || []).filter((r) => r.date >= '2026-07-01')
          }
        ])
      )
    },
    null,
    2
  )
);

console.log('wrote replay-snapshot-mini.json');
console.log('digest', live.fingerprints?.digest);
