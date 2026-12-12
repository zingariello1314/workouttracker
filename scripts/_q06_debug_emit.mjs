import { buildPeriodDiscoveryBundle } from '../src/utils/sport/recapPeriodDiscoveries.js';
import { buildExerciseTrajectory } from '../src/utils/sport/exerciseTrajectoryAnalysis.js';

const mkSets = (reps) => ({
  sets: reps.map((n) => ({ reps: n })),
  inference: { method: 'manual' }
});
const snapshot = {
  checkedExercises: {
    '2026-10-01_601': true,
    '2026-10-08_601': true,
    '2026-10-15_601': true,
    '2026-10-22_601': true
  },
  reps: {
    '2026-10-01_601': 45,
    '2026-10-08_601': 45,
    '2026-10-15_601': 45,
    '2026-10-22_601': 45
  },
  exerciseWeights: {
    '2026-10-01_601': '3.5',
    '2026-10-08_601': '3.5',
    '2026-10-15_601': '4',
    '2026-10-22_601': '4'
  },
  exerciseSetLogs: {
    '2026-10-01_601': mkSets([15, 15, 15]),
    '2026-10-08_601': mkSets([15, 15, 15]),
    '2026-10-15_601': mkSets([15, 15, 15]),
    '2026-10-22_601': mkSets([15, 15, 15])
  },
  nameMap: { 601: 'Oiseaux synthétiques' }
};

const traj = buildExerciseTrajectory({
  snapshot,
  exerciseId: '601',
  exerciseName: 'Oiseaux synthétiques',
  window: { start: '2026-10-01', end: '2026-10-22' },
  mode: 'progress'
});
console.log(
  'traj',
  JSON.stringify(
    {
      ok: traj.ok,
      win: traj.volume?.windowSessionCount,
      q05: traj.loadSeriesReps
    },
    null,
    2
  )
);

const bundle = buildPeriodDiscoveryBundle({
  snapshot,
  period: '6m',
  window: { start: '2026-10-01', end: '2026-10-22' },
  getExerciseNameById: (id) => (id === '601' ? 'Oiseaux synthétiques' : String(id))
});

const all = bundle.all || [];
const selected = bundle.selected || [];
const hitsAll = all.filter(
  (d) =>
    d.metrics?.q06LoadDimensional === true ||
    String(d.metrics?.exerciseId) === '601' ||
    /charge en hausse/i.test(d.title || '')
);
const hitsSel = selected.filter(
  (d) =>
    d.metrics?.q06LoadDimensional === true ||
    String(d.metrics?.exerciseId) === '601' ||
    /charge en hausse/i.test(d.title || '')
);
console.log(
  JSON.stringify(
    {
      allN: all.length,
      selectedN: selected.length,
      hitsAll: hitsAll.map((h) => ({
        title: h.title,
        kind: h.kind,
        q06: h.metrics?.q06LoadDimensional,
        id: h.metrics?.exerciseId,
        reading: h.metrics?.loadSeriesReps?.primaryReading
      })),
      hitsSel: hitsSel.map((h) => ({ title: h.title, kind: h.kind }))
    },
    null,
    2
  )
);
