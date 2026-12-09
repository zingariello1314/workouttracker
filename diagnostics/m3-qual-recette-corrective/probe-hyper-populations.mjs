/**
 * Probe Hyperextension : populations 24 / 32 / 48 + absence « moins de séries ».
 */
import fs from 'fs';
import path from 'path';
import { buildExerciseTrajectory, renderExerciseTrajectoryCopy } from '../../src/utils/sport/exerciseTrajectoryAnalysis.js';
import { SET_INFERENCE_METHOD } from '../../src/utils/sport/exerciseSetInference.js';
import { buildComposedEvidenceFromTrajectory } from '../../src/utils/sport/recapComposedEvidence.js';
import { narrateFromComposedEvidence } from '../../src/utils/sport/recapComposedNarration.js';

const OUT = 'diagnostics/m3-qual-recette-corrective';
fs.mkdirSync(OUT, { recursive: true });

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

const beforeWrong =
  '2 séances récentes descendent vers ≈32 en moyenne d’arc (dernière : 24). Tu fais moins de séries (environ 4 → 3).';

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
  const body = String(narr.body || rendered.body || '');
  const main = String(traj.findings?.main?.text || '');
  out[mode] = {
    story: traj.shape?.primaryStory,
    populations: {
      habitual: traj.shape?.precedingPlateauMedian ?? traj.shape?.earlyMean,
      exceptionMean: traj.shape?.recentExceptionMean,
      exceptionValues: traj.shape?.recentExceptionValues,
      lateArcMean: traj.shape?.lateMean,
      lateArcHalfCount: traj.shape?.lateArcHalfCount,
      lastPerformance: traj.shape?.lastPerformance
    },
    setMechanism: {
      kind: traj.setMechanism?.kind,
      authority: traj.setMechanism?.authority,
      before: traj.setMechanism?.before,
      after: traj.setMechanism?.after
    },
    main,
    mechanism: traj.findings?.mechanism?.text || null,
    narratedBody: body,
    checks: {
      citesException24: /≈24|s’établissent à ≈24/.test(main + body),
      doesNotClaimDescendTo32: !/descendent vers ≈32/.test(main + body),
      mayCiteLateMean32AsMixed: /≈32/.test(main + body),
      noFewerSetsAssertive: !/Tu fais moins de séries|moins de séries \(environ 4/.test(main + body + (traj.findings?.mechanism?.text || ''))
    }
  };
}

const payload = {
  schema: 'momentum.m3HyperPopulationsRecette.v1',
  beforeWrongProse: beforeWrong,
  after: out,
  verdict: Object.values(out).every(
    (m) => m.checks.citesException24 && m.checks.doesNotClaimDescendTo32 && m.checks.noFewerSetsAssertive
  )
    ? 'PASS'
    : 'FAIL'
};

fs.writeFileSync(path.join(OUT, 'hyper-populations-before-after.json'), JSON.stringify(payload, null, 2));
console.log(JSON.stringify({ verdict: payload.verdict, progress: out.progress?.checks, populations: out.progress?.populations }, null, 2));
