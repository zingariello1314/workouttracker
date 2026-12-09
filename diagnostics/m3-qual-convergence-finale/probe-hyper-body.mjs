import fs from 'fs';
import { buildExerciseTrajectory } from '../../src/utils/sport/exerciseTrajectoryAnalysis.js';
import { SET_INFERENCE_METHOD } from '../../src/utils/sport/exerciseSetInference.js';
import { buildComposedEvidenceFromTrajectory } from '../../src/utils/sport/recapComposedEvidence.js';
import { narrateFromComposedEvidence } from '../../src/utils/sport/recapComposedNarration.js';
import { renderExerciseTrajectoryCopy } from '../../src/utils/sport/exerciseTrajectoryAnalysis.js';

const dated = [
  { date: '2026-09-28', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
  { date: '2026-10-12', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
  { date: '2026-10-19', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
  { date: '2026-10-26', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
  { date: '2026-11-02', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
  { date: '2026-11-09', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
  { date: '2026-11-16', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
  { date: '2026-11-23', total: 24, sets: [12, 12], method: SET_INFERENCE_METHOD.HABIT },
  { date: '2026-11-30', total: 48, sets: [12, 12, 12, 12], method: SET_INFERENCE_METHOD.PRESCRIPTION },
  { date: '2026-12-07', total: 24, sets: [12, 12], method: SET_INFERENCE_METHOD.HABIT }
];
const checked = {};
const reps = {};
const logs = {};
for (const s of dated) {
  const k = `${s.date}_703294235`;
  checked[k] = true;
  reps[k] = String(s.total);
  logs[k] = { sets: s.sets.map((r) => ({ reps: r })), inference: { method: s.method } };
}
const snapshot = { checkedExercises: checked, reps, exerciseSetLogs: logs };

const beforeBody =
  '10 séances sur 70 jours. Volume sans tendance early→late claire, avec variabilité entre séances. Le recul reste localisé: mollets debout (autour de 100 répétitions par séance) restent du même ordre. Ce n’est donc pas une baisse générale de la famille legs.';

const out = {};
for (const mode of ['emergence', 'progress']) {
  const traj = buildExerciseTrajectory({
    snapshot,
    exerciseId: '703294235',
    exerciseName: 'Hyperextension',
    window: { start: '2026-09-01', end: '2026-12-08' },
    mode
  });
  const rendered = renderExerciseTrajectoryCopy(traj, {
    legacyBits: { title: 'Hyperextension', body: 'legacy', evidence: 'ev' }
  });
  const composed = buildComposedEvidenceFromTrajectory(traj);
  const narr = narrateFromComposedEvidence(composed, {
    title: traj.findings?.titleHint,
    metrics: {
      composedEvidence: composed,
      exerciseId: '703294235',
      name: 'Hyperextension',
      trajectoryPrimaryStory: traj.shape?.primaryStory
    }
  });
  out[mode] = {
    story: traj.shape?.primaryStory,
    titleHint: traj.findings?.titleHint,
    main: traj.findings?.main?.text,
    continuity: composed.continuity,
    renderedTitle: rendered.title,
    renderedBody: rendered.body,
    narratedTitle: narr.title,
    narratedBody: narr.body,
    dilutedGone: !String(narr.body || rendered.body || '').includes('sans tendance early')
  };
}

const payload = {
  schema: 'momentum.m3HyperBodyConvergence.v1',
  beforePublishedBody: beforeBody,
  after: out
};
fs.writeFileSync('diagnostics/m3-qual-convergence-finale/hyper-body-before-after.json', JSON.stringify(payload, null, 2));
console.log(JSON.stringify(payload, null, 2));
