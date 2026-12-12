import { runExerciseFormatConsolidationShadow } from '../src/utils/sport/exerciseFormatConsolidation.js';
import { buildExerciseTrajectory } from '../src/utils/sport/exerciseTrajectoryAnalysis.js';
import { exerciseDatabase } from '../src/data/exerciseDatabase.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
const nameMapObj = pack.identities?.nameMap || {};
const snapshot = {
  reps: sources.reps || {},
  checkedExercises: sources.checkedExercises || {},
  exerciseWeights: sources.exerciseWeights || {},
  exerciseWeightPerArm: sources.exerciseWeightPerArm || {},
  exerciseSetLogs: sources.exerciseSetLogs || {},
  enduranceData: { ...(sources.enduranceData || {}), challenges: bak?.data?.enduranceData?.challenges },
  nameMap: nameMapObj,
  activeProgram: pack.program,
  garminData: pack.garmin
};
const getName = (id) => nameMapObj[id] || exerciseDatabase?.[id]?.name || id;
const window = { start: '2026-06-12', end: '2026-12-11' };

for (const id of ['305', '303']) {
  const traj = buildExerciseTrajectory({
    snapshot,
    exerciseId: id,
    exerciseName: getName(id),
    window,
    mode: 'progress'
  });
  console.log(
    JSON.stringify({
      id,
      name: getName(id),
      win: traj.volume?.windowSessionCount,
      q05: traj.loadSeriesReps?.primaryReading,
      may: traj.loadSeriesReps?.mayClaimGlobalProgress,
      prose: traj.loadSeriesReps?.proseHint
    })
  );
}

const shadow = runExerciseFormatConsolidationShadow({
  snapshot,
  window,
  period: '6m',
  getExerciseNameById: getName
});
const hits = (shadow.phenomena || []).filter((r) => ['305', '303'].includes(String(r.exerciseId)));
const abst = (shadow.abstentions || []).filter((r) => ['305', '303'].includes(String(r.exerciseId)));
console.log(
  'phen',
  hits.map((h) => ({
    id: h.exerciseId,
    state: h.state,
    mech: h.mechanism,
    publish: h.publish,
    npc: h.newPriorityCard,
    prose: (h.prose || '').slice(0, 140)
  }))
);
console.log(
  'abst',
  abst.map((h) => ({
    id: h.exerciseId,
    state: h.state,
    reason: h.publishReason,
    limits: (h.limits || []).slice(0, 3)
  }))
);
