import { buildExerciseTrajectory } from '../src/utils/sport/exerciseTrajectoryAnalysis.js';
import { runExerciseFormatConsolidationShadow } from '../src/utils/sport/exerciseFormatConsolidation.js';
import { snapshotFingerprint } from '../src/utils/sport/analysisEnvironmentDossier.js';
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
  garminData: pack.garmin
};
const fp = snapshotFingerprint(snapshot, {
  activeProgram: pack.program,
  garminData: pack.garmin,
  nameMap: nameMapObj
});
const window = { start: '2026-09-11', end: '2026-12-11' };
const ids = ['305', '303']; // Oiseaux, militaire from probe
const getName = (id) => nameMapObj[id] || exerciseDatabase?.[id]?.name || id;

for (const id of ids) {
  const traj = buildExerciseTrajectory({
    snapshot,
    exerciseId: id,
    exerciseName: getName(id),
    window,
    mode: 'progress'
  });
  console.log(
    JSON.stringify(
      {
        id,
        name: getName(id),
        q05: traj.loadSeriesReps,
        volume: traj.volume,
        shape: traj.shape?.primaryStory
      },
      null,
      2
    )
  );
}

const shadow = runExerciseFormatConsolidationShadow({
  snapshot,
  window,
  period: '3m',
  getExerciseNameById: getName
});
const hits = (shadow.phenomena || []).filter((r) => ids.includes(String(r.exerciseId)));
const abst = (shadow.abstentions || []).filter((r) => ids.includes(String(r.exerciseId)));
console.log(
  JSON.stringify(
    {
      digest: fp?.digest,
      shadowHits: hits.map((h) => ({
        id: h.exerciseId,
        state: h.state,
        mechanism: h.mechanism,
        publish: h.publish,
        prose: h.prose,
        newPriorityCard: h.newPriorityCard
      })),
      shadowAbst: abst.map((h) => ({
        id: h.exerciseId,
        state: h.state,
        reason: h.publishReason || h.reason,
        limits: h.limits
      }))
    },
    null,
    2
  )
);
