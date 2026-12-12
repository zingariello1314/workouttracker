import { buildSessionWorkProfiles } from '../src/utils/sport/sessionWorkProfile.js';
import { collectResistanceProgressions } from '../src/utils/sport/sessionDemandComparison.js';
import { readRecordedLoad } from '../src/utils/sport/recordedLoad.js';
import { readTrustedSessionSets } from '../src/utils/sport/exerciseTrajectoryAnalysis.js';

const sets = { sets: [{ reps: 5 }, { reps: 5 }, { reps: 5 }, { reps: 5 }] };
const snapshot = {
  exerciseDisplayNames: { 12: 'Dips', 14: 'Curl' },
  checkedExercises: {
    '2026-11-16_12': true,
    '2026-11-18_12': true,
    '2026-11-16_14': true,
    '2026-11-18_14': true
  },
  reps: {
    '2026-11-16_12': 20,
    '2026-11-18_12': 20,
    '2026-11-16_14': 20,
    '2026-11-18_14': 20
  },
  exerciseWeights: {
    '2026-11-16_12': '5',
    '2026-11-18_12': '10',
    '2026-11-16_14': '5',
    '2026-11-18_14': '10'
  },
  exerciseWeightPerArm: { '2026-11-16_14': true },
  exerciseSetLogs: {
    '2026-11-16_12': sets,
    '2026-11-18_12': sets,
    '2026-11-16_14': sets,
    '2026-11-18_14': sets
  }
};

console.log('load', readRecordedLoad(snapshot, '2026-11-16', '12'));
console.log('sets', readTrustedSessionSets(snapshot, '2026-11-16', '12', 20));
const work = buildSessionWorkProfiles(snapshot, { start: '2026-11-16', end: '2026-11-18' });
for (const d of work.days || []) {
  console.log(
    d.date,
    d.exercises.map((e) => ({
      id: e.id,
      standing: e.standing,
      setsRecorded: e.setsRecorded,
      setCount: e.setCount,
      load: e.load,
      name: e.name
    }))
  );
}
console.log('rises', collectResistanceProgressions(work.days));
