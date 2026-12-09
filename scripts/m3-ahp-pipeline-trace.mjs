/**
 * Trace la découverte AHP résistance à travers le pipeline période 6m.
 * Usage: npx vite-node scripts/m3-ahp-pipeline-trace.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPeriodDiscoveryBundle } from '../src/utils/sport/recapPeriodDiscoveries.js';
import { insightsFromP6 } from '../src/utils/sport/p6Publication.js';
import { buildAhpStructuralFacts } from '../src/utils/sport/ahpStructuralFacts.js';
import {
  formulateResistanceSameFormatQuestion,
  verifyResistanceSameFormatHypothesis
} from '../src/utils/sport/p8AnalyticalHypothesisPlanner.js';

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

const EX_ID = '204';
const keys = [
  ['2026-07-23', 7],
  ['2026-07-28', 8],
  ['2026-08-18', 8],
  ['2026-09-08', 9],
  ['2026-12-09', 9]
];
const snapshot = {
  reps: {},
  checkedExercises: {},
  exerciseWeights: {},
  exerciseSetWeights: {},
  exerciseSetLogs: {},
  exerciseDisplayNames: { [EX_ID]: 'Curl marteau', '204': 'Curl marteau' }
};
keys.forEach(([ymd, w]) => {
  const key = `${ymd}_${EX_ID}`;
  snapshot.reps[key] = 36;
  snapshot.checkedExercises[key] = true;
  snapshot.exerciseWeights[key] = w;
  snapshot.exerciseSetWeights[key] = [w, w, w];
  snapshot.exerciseSetLogs[key] = makeSetLog([12, 12, 12], w);
});

const window = { start: '2026-06-10', end: '2026-12-09' };
const getName = (id) => (String(id) === '204' ? 'Curl marteau' : '');

const facts = buildAhpStructuralFacts({
  snapshot,
  window,
  getExerciseNameById: getName,
  discoveries: []
});
const question = formulateResistanceSameFormatQuestion(facts.resistanceFacts || {});
const verified = verifyResistanceSameFormatHypothesis({
  question: question.question,
  facts: facts.resistanceFacts || {}
});

const bundle = buildPeriodDiscoveryBundle({
  snapshot,
  period: '6m',
  window,
  getExerciseNameById: getName,
  activeProgram: null,
  garminData: null
});
const all = bundle.all || [];
const selected = bundle.selected || [];
const dropped = bundle.dropped || [];
const p6 = bundle.p6 || null;
const insights = insightsFromP6(p6, { period: '6m' });
const accessible = [
  ...(insights?.shortTerm || []),
  ...(insights?.mediumTerm || []),
  ...(insights?.longTerm || []),
  ...(insights?.accessibleReserve || [])
];

const isAhp = (c) =>
  c?.kind === 'ahp_resistance_same_format' ||
  /charge en hausse à format comparable/i.test(`${c?.title || ''} ${c?.body || ''}`);

const ahpAll = all.filter(isAhp);
const ahpSelected = selected.filter(isAhp);
const ahpDropped = dropped.filter(
  (d) => isAhp(d) || isAhp(d?.discovery) || isAhp(d?.card)
);
const ahpAccessible = accessible.filter(isAhp);
const dispositions = (insights?.publicationDispositions || []).filter(
  (d) =>
    d.kind === 'ahp_resistance_same_format' ||
    /charge en hausse/i.test(d.title || '')
);

const report = {
  schema: 'momentum.m3AhpPipelineTrace.v1',
  window,
  factsMeta: facts.meta,
  verified: {
    decision: verified.decision,
    reason: verified.reason,
    publishable: verified.publishable,
    editorialDecision: verified.editorialDecision,
    analyticalVerdict: verified.analyticalVerdict,
    title: verified.discovery?.title || null,
    kind: verified.discovery?.kind || null,
    phenomenonId: verified.discovery?.phenomenonId || null,
    progressionDimension: verified.discovery?.metrics?.progressionDimension || null,
    loadBefore: verified.discovery?.metrics?.loadBefore ?? null,
    loadAfter: verified.discovery?.metrics?.loadAfter ?? null
  },
  pipeline: {
    allCount: all.length,
    selectedCount: selected.length,
    droppedCount: dropped.length,
    accessibleCount: accessible.length,
    ahpInAll: ahpAll.map(slim),
    ahpInSelected: ahpSelected.map(slim),
    ahpInDropped: ahpDropped.slice(0, 10).map((d) => ({
      reason: d.reason || d.selectionReason || d.dropReason || null,
      ...slim(d.discovery || d.card || d)
    })),
    ahpAccessible: ahpAccessible.map(slim),
    dispositions,
    priorityTitles: [
      ...(insights?.shortTerm || []),
      ...(insights?.mediumTerm || []),
      ...(insights?.longTerm || [])
    ]
      .map((c) => c.title)
      .slice(0, 15),
    reserveTitles: (insights?.accessibleReserve || []).map((c) => c.title).slice(0, 20)
  },
  verdict: ahpAccessible.length
    ? 'AHP accessible dans catalogue (priorité ou réserve)'
    : ahpAll.length
      ? 'AHP générée puis filtrée avant accessibilité — voir dropped/dispositions'
      : verified.publishable
        ? 'AHP publishable hors bundle mais absente de all[] — chemin runAhpDiscoveryPass'
        : 'AHP non publishable'
};

function slim(c) {
  if (!c) return null;
  return {
    id: c.id || c.occurrenceId || null,
    kind: c.kind || null,
    title: c.title || null,
    disposition: c.disposition || c.p6Disposition || null,
    collapsedInto: c.collapsedInto || null,
    phenomenonId: c.phenomenonId || null,
    claimId: c.claimId || c.claim?.id || null,
    progressionDimension: c.metrics?.progressionDimension || null,
    loadBefore: c.metrics?.loadBefore ?? null,
    loadAfter: c.metrics?.loadAfter ?? null,
    selectionReason: c.selectionReason || null
  };
}

fs.writeFileSync(path.join(outDir, 'ahp-pipeline-trace.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
