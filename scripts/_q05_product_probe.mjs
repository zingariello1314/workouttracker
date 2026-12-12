/**
 * Sonde produit Q05 — même construction de snapshot que le rejeu 8 horizons.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildExerciseTrajectory } from '../src/utils/sport/exerciseTrajectoryAnalysis.js';
import { snapshotFingerprint } from '../src/utils/sport/analysisEnvironmentDossier.js';
import { exerciseDatabase } from '../src/data/exerciseDatabase.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'diagnostics/qualite-convergence-2026-12-10/q05-charge-series-reps');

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
  challenges: enduranceBase.challenges,
  sessionDurations: sources.sessionDurations || {},
  activeProgram: pack.program,
  garminData: pack.garmin,
  nameMap: nameMapObj,
  exerciseDisplayNames: nameMapObj
};

const fp = snapshotFingerprint(snapshot, {
  activeProgram: pack.program,
  garminData: pack.garmin,
  nameMap: nameMapObj
});

const weights = snapshot.exerciseWeights || {};
const byEx = new Map();
for (const [k, raw] of Object.entries(weights)) {
  if (!/^\d{4}-\d{2}-\d{2}_/.test(k)) continue;
  const date = k.slice(0, 10);
  const id = k.slice(11);
  const n = parseFloat(String(raw).replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0) continue;
  if (!byEx.has(id)) byEx.set(id, []);
  byEx.get(id).push({ date, value: n });
}

const candidates = [...byEx.entries()]
  .map(([id, rows]) => {
    rows.sort((a, b) => a.date.localeCompare(b.date));
    const values = [...new Set(rows.map((r) => r.value))];
    return { id, n: rows.length, values, first: rows[0], last: rows[rows.length - 1] };
  })
  .filter((c) => c.n >= 4 && c.values.length >= 2)
  .sort((a, b) => b.n - a.n)
  .slice(0, 15);

const window = { start: '2026-09-11', end: '2026-12-11' };
const results = [];
for (const c of candidates) {
  const name = nameMapObj[c.id] || exerciseDatabase?.[c.id]?.name || `ex:${c.id}`;
  const traj = buildExerciseTrajectory({
    snapshot,
    exerciseId: c.id,
    exerciseName: name,
    window,
    mode: 'progress'
  });
  results.push({
    id: c.id,
    name,
    weightSpan: c.values,
    ok: traj.ok,
    reading: traj.loadSeriesReps?.primaryReading || null,
    mayClaimGlobalProgress: traj.loadSeriesReps?.mayClaimGlobalProgress === true,
    proseHint: traj.loadSeriesReps?.proseHint || null,
    setMech: traj.setMechanism?.available ? traj.setMechanism.kind : null,
    hasQ05Position: (traj.findings?.positions || []).some((p) => p.claim === 'q05_load_series_reps')
  });
}

const report = {
  schema: 'momentum.q05.productProbe.v1',
  fingerprintDigest: fp?.digest || null,
  end: window.end,
  candidates: results.length,
  withReading: results.filter((r) => r.reading).length,
  withProgressClaim: results.filter((r) => r.mayClaimGlobalProgress).length,
  readings: results.reduce((acc, r) => {
    const k = r.reading || 'null';
    acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {}),
  sample: results
};

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'PRODUCT_PROBE.json'), JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    {
      digest: report.fingerprintDigest,
      readings: report.readings,
      n: results.length,
      progressClaims: report.withProgressClaim,
      sample: results.filter((r) => r.proseHint).slice(0, 6)
    },
    null,
    2
  )
);
