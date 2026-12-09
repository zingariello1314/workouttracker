import fs from 'fs';
import { buildExerciseTrajectory } from '../../src/utils/sport/exerciseTrajectoryAnalysis.js';
import { buildComposedEvidenceFromTrajectory } from '../../src/utils/sport/recapComposedEvidence.js';
import {
  titleFromComposedEvidence,
  narrateFromComposedEvidence
} from '../../src/utils/sport/recapComposedNarration.js';

const live = JSON.parse(
  fs.readFileSync('diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json', 'utf8')
);
const snapshot = {
  reps: live.sources.reps,
  checkedExercises: live.sources.checkedExercises,
  exerciseSetLogs: live.sources.exerciseSetLogs,
  exerciseWeights: live.sources.exerciseWeights
};
const cases = [
  { id: '306', name: 'Face pull' },
  { id: '304', name: 'Élévations latérales' },
  { id: '703294235', name: 'Hyperextension' },
  { id: '1979012181', name: 'Hyperextension' }
];
const out = {};
for (const c of cases) {
  const traj = buildExerciseTrajectory({
    snapshot,
    exerciseId: c.id,
    exerciseName: c.name,
    window: { start: '2025-12-09', end: '2026-12-08' },
    mode: 'progress'
  });
  const composed = buildComposedEvidenceFromTrajectory(traj);
  const title = titleFromComposedEvidence(composed, { name: c.name });
  const narr = narrateFromComposedEvidence(composed, {
    title: title || c.name,
    metrics: { name: c.name }
  });
  out[c.id] = {
    name: c.name,
    shape: traj.shape?.primaryStory,
    earlyMean: traj.shape?.earlyMean,
    lateMean: traj.shape?.lateMean,
    mech: traj.setMechanism?.kind,
    authority: traj.setMechanism?.authority,
    before: traj.setMechanism?.before,
    after: traj.setMechanism?.after,
    titleHint: traj.findings?.titleHint,
    composedTitle: title,
    body: narr?.body || null
  };
}
fs.writeFileSync(
  'diagnostics/m3-qual-audit-2026-12-09/after-correction-cases.json',
  JSON.stringify(out, null, 2)
);
console.log(
  JSON.stringify(
    Object.fromEntries(
      Object.entries(out).map(([k, v]) => [
        k,
        {
          title: v.composedTitle || v.titleHint,
          mech: v.mech,
          shape: v.shape,
          authority: v.authority,
          before: v.before && `${v.before.setCount}×${v.before.perSet}`,
          after: v.after && `${v.after.setCount}×${v.after.perSet}`
        }
      ])
    ),
    null,
    2
  )
);
