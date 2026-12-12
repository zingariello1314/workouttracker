import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { windowFor } from '../src/utils/sport/evaluation/incrementalP6Replay.js';
import { buildPeriodDiscoveryBundle } from '../src/utils/sport/recapPeriodDiscoveries.js';
import { exerciseDatabase } from '../src/data/exerciseDatabase.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pack = JSON.parse(
  fs.readFileSync(path.join(root, 'diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json'), 'utf8')
);
const bak = JSON.parse(
  fs.readFileSync(
    path.join(root, 'diagnostics/l1e-backup-2026-12-09-ro/momentum-sport-backup-2026-12-09.json'),
    'utf8'
  )
);
const sources = pack.sources || {};
const enduranceBase = { ...(sources.enduranceData || {}) };
enduranceBase.challenges = bak?.data?.enduranceData?.challenges;
const nameMapObj = pack.identities?.nameMap || {};
const snapshot = {
  reps: sources.reps || {},
  checkedExercises: sources.checkedExercises || {},
  exerciseWeights: sources.exerciseWeights || {},
  exerciseWeightPerArm: sources.exerciseWeightPerArm || {},
  exerciseSetLogs: sources.exerciseSetLogs || {},
  enduranceData: enduranceBase,
  nameMap: nameMapObj,
  activeProgram: pack.program,
  garminData: pack.garmin,
  analyticalMemory: pack.memoryInitial || null
};
const getName = (id) => nameMapObj[id] || exerciseDatabase?.[id]?.name || '';
const end = '2026-12-11';
const window = windowFor('6m', end, '2026-01-05');
const bundle = buildPeriodDiscoveryBundle({
  snapshot,
  period: '6m',
  window,
  getExerciseNameById: getName,
  activeProgram: pack.program,
  garminData: pack.garmin
});
const p6 = bundle.p6 || {};
const priority = p6.priority || [];
const reserve = p6.reserve || [];
const deferred = bundle.accessibleCatalog?.deferred || [];
const selected = bundle.selected || [];
const find = (rows, label) =>
  (rows || [])
    .map((d, i) => ({ i, title: d.title, kind: d.kind, id: d.metrics?.exerciseId, q06: d.metrics?.q06LoadDimensional, iv: d.informativeValue ?? d.weight ?? d.score }))
    .filter((r) => ['305', '303'].includes(String(r.id)) || /charge en hausse/i.test(r.title || ''));

console.log(
  JSON.stringify(
    {
      selectedN: selected.length,
      priorityN: priority.length,
      reserveN: reserve.length,
      deferredN: deferred.length,
      inSelected: find(selected, 'selected'),
      inPriority: find(priority, 'priority'),
      inReserve: find(reserve, 'reserve'),
      inDeferred: find(deferred, 'deferred'),
      priorityTop5: priority.slice(0, 5).map((d) => d.title)
    },
    null,
    2
  )
);
