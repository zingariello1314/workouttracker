import fs from 'fs';
import * as baselines from '../src/utils/sport/recapPersonalBaselines.js';
import { detectRecapMilestones } from '../src/utils/sport/recapMilestoneEngine.js';
import { exerciseDatabase } from '../src/data/exerciseDatabase.js';

console.log('baseline exports', Object.keys(baselines).filter((k) => /catalog|Catalog|session/i.test(k)));
const build =
  baselines.buildSessionCatalog ||
  baselines.buildSessionCatalogUncached ||
  baselines.default?.buildSessionCatalog;
if (!build) {
  console.error('no buildSessionCatalog');
  process.exit(2);
}
const pack = JSON.parse(
  fs.readFileSync('diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json', 'utf8')
);
const sources = pack.sources || {};
const enduranceBase =
  sources.enduranceData && typeof sources.enduranceData === 'object'
    ? { ...sources.enduranceData }
    : {};
const bak = JSON.parse(
  fs.readFileSync('diagnostics/l1e-backup-2026-12-09-ro/momentum-sport-backup-2026-12-09.json', 'utf8')
);
enduranceBase.challenges = bak?.data?.enduranceData?.challenges;
const snapshot = {
  reps: sources.reps || {},
  checkedExercises: sources.checkedExercises || {},
  exerciseWeights: sources.exerciseWeights || {},
  exerciseSetLogs: sources.exerciseSetLogs || {},
  enduranceData: enduranceBase,
  challenges: enduranceBase.challenges,
  sessionDurations: sources.sessionDurations || {},
  activeProgram: pack.program,
  garminData: pack.garmin,
  nameMap: pack.identities?.nameMap || {}
};
const getName = (id) => pack.identities?.nameMap?.[id] || exerciseDatabase?.[id]?.name || '';
const catalog = build({
  snapshot,
  getExerciseNameById: getName,
  garminData: pack.garmin,
  endYmd: '2026-12-10'
});
const withMin = catalog.filter((s) => (s.minutes || 0) > 0);
const sumMin = catalog.reduce((a, s) => a + (Number(s.minutes) || 0), 0);
console.log({
  sessions: catalog.length,
  withMin: withMin.length,
  sumMin,
  sumHours: +(sumMin / 60).toFixed(2)
});
const ms = detectRecapMilestones({
  snapshot,
  window: { start: '2025-01-01', end: '2026-12-10' },
  catalog,
  voiceKey: 'year',
  getExerciseNameById: getName,
  garminData: pack.garmin
});
console.log(
  'hours',
  (ms || [])
    .filter((m) => m.kind === 'disc_ms_hours')
    .map((c) => ({
      title: c.title,
      cumul: c.metrics?.cumulHours,
      cov: c.metrics?.durationCoverageOk,
      op: c.metrics?.operator
    }))
);
