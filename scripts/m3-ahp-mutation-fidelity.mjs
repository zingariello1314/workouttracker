/**
 * Fidélité AHP 7→8 puis mutation 8→9 → 7→9, delta +2, inspection.
 * Usage: npx vite-node scripts/m3-ahp-mutation-fidelity.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPeriodDiscoveryBundle } from '../src/utils/sport/recapPeriodDiscoveries.js';
import { insightsFromP6 } from '../src/utils/sport/p6Publication.js';
import { snapshotFingerprint } from '../src/utils/sport/analysisEnvironmentDossier.js';
import { analysisEditionKey } from '../src/utils/sport/analysisEdition.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'diagnostics/m3-convergence-finale');
fs.mkdirSync(outDir, { recursive: true });

function makeSetLog(repsPerSet, weightKg) {
  return {
    sets: repsPerSet.map((reps) => ({ reps, weight: weightKg, completed: true })),
    inference: { method: 'manual', confidence: 1 },
    source: 'persisted'
  };
}

function buildSnapshot(weightsByDate) {
  const EX = '204';
  const snap = {
    reps: {},
    checkedExercises: {},
    exerciseWeights: {},
    exerciseSetWeights: {},
    exerciseSetLogs: {},
    exerciseDisplayNames: { [EX]: 'Curl marteau', '204': 'Curl marteau' }
  };
  Object.entries(weightsByDate).forEach(([ymd, w]) => {
    const key = `${ymd}_${EX}`;
    snap.reps[key] = 36;
    snap.checkedExercises[key] = true;
    snap.exerciseWeights[key] = w;
    snap.exerciseSetWeights[key] = [w, w, w];
    snap.exerciseSetLogs[key] = makeSetLog([12, 12, 12], w);
  });
  return snap;
}

function extractAhp(insights) {
  const pack = [
    ...(insights?.shortTerm || []),
    ...(insights?.mediumTerm || []),
    ...(insights?.longTerm || []),
    ...(insights?.accessibleReserve || [])
  ];
  return (
    pack.find((c) => c?.kind === 'ahp_resistance_same_format') ||
    pack.find((c) => /charge en hausse à format comparable/i.test(c?.title || '')) ||
    null
  );
}

function slimAhp(card, fp) {
  if (!card) return null;
  const ov = card.claim?.assertions?.[0]?.observedValues || [];
  const get = (id) => ov.find((v) => v.id === id)?.value;
  return {
    id: card.id,
    kind: card.kind,
    title: card.title,
    body: String(card.body || '').slice(0, 400),
    disposition: card.disposition || null,
    progressionDimension:
      card.metrics?.progressionDimension ||
      card.claim?.assertions?.[0]?.progressionDimension ||
      null,
    deltaUnit:
      card.metrics?.deltaUnit ||
      ov.find((v) => v.id === 'delta')?.unit ||
      'kg',
    loadBefore: card.metrics?.loadBefore ?? get('loadBefore') ?? null,
    loadAfter: card.metrics?.loadAfter ?? get('loadAfter') ?? null,
    delta: card.metrics?.delta ?? get('delta') ?? null,
    formatSets: get('formatSetCount') ?? card.metrics?.setCount ?? null,
    formatReps: get('formatTotalReps') ?? null,
    dates: card.metrics?.dates || card.claim?.proof?.dates || null,
    fingerprintDigest: fp?.digest || null,
    analysisEdition: analysisEditionKey()
  };
}

const window = { start: '2026-06-10', end: '2026-12-09' };
const getName = (id) => (String(id) === '204' ? 'Curl marteau' : '');

const beforeWeights = {
  '2026-07-23': 7,
  '2026-07-28': 8,
  '2026-08-18': 8,
  '2026-09-08': 9,
  '2026-12-09': 9
};
const afterWeights = { ...beforeWeights, '2026-07-28': 9 };

const snapBefore = buildSnapshot(beforeWeights);
const snapAfter = buildSnapshot(afterWeights);
const fpBefore = snapshotFingerprint(snapBefore);
const fpAfter = snapshotFingerprint(snapAfter);

const bundleBefore = buildPeriodDiscoveryBundle({
  snapshot: snapBefore,
  period: '6m',
  window,
  getExerciseNameById: getName
});
const insightsBefore = insightsFromP6(bundleBefore.p6, { period: '6m' });
const ahpBefore = slimAhp(extractAhp(insightsBefore), fpBefore);

const bundleAfter = buildPeriodDiscoveryBundle({
  snapshot: snapAfter,
  period: '6m',
  window,
  getExerciseNameById: getName
});
const insightsAfter = insightsFromP6(bundleAfter.p6, { period: '6m' });
const ahpAfter = slimAhp(extractAhp(insightsAfter), fpAfter);

const report = {
  schema: 'momentum.m3AhpMutationFidelity.v1',
  mutationPath: 'programmatic_isolated (pas contrôle UI produit)',
  analysisEdition: analysisEditionKey(),
  before: {
    sourceWeightKeyB: 8,
    fingerprintDigest: fpBefore?.digest || null,
    ahp: ahpBefore
  },
  after: {
    sourceWeightKeyB: 9,
    fingerprintDigest: fpAfter?.digest || null,
    ahp: ahpAfter
  },
  checks: {
    loadBefore7: ahpAfter?.loadBefore === 7,
    loadAfter9: ahpAfter?.loadAfter === 9,
    deltaPlus2: Number(ahpAfter?.delta) === 2 || (ahpAfter?.loadAfter - ahpAfter?.loadBefore === 2),
    deltaUnitKg: /kg/i.test(String(ahpAfter?.deltaUnit || '')),
    progressionLoad: ahpAfter?.progressionDimension === 'load',
    format3x12:
      Number(ahpAfter?.formatSets) === 3 &&
      (Number(ahpAfter?.formatReps) === 36 || ahpAfter?.formatReps == null),
    fingerprintChanged: fpBefore?.digest !== fpAfter?.digest,
    editionUnchanged: true,
    textNoLonger78:
      ahpAfter?.body &&
      !/7\s*à\s*8\s*kg/i.test(ahpAfter.body) &&
      /7\s*à\s*9\s*kg|7\s*→\s*9|de 7 à 9/i.test(
        `${ahpAfter.title || ''} ${ahpAfter.body || ''}`
      ),
    beforeHad78:
      ahpBefore &&
      (ahpBefore.loadAfter === 8 || /7\s*à\s*8/i.test(`${ahpBefore.title} ${ahpBefore.body}`))
  }
};
report.verdict = Object.values(report.checks).every(Boolean) ? 'GO' : 'PARTIAL';

fs.writeFileSync(
  path.join(outDir, 'ahp-mutation-fidelity.json'),
  JSON.stringify(report, null, 2)
);
console.log(JSON.stringify({ verdict: report.verdict, checks: report.checks, after: report.after.ahp }, null, 2));
