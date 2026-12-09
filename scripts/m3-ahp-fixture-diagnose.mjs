/**
 * Diagnostique pourquoi la fixture Curl marteau 7→8→9 ne produit pas AHP load.
 */
import { buildAhpStructuralFacts } from '../src/utils/sport/ahpStructuralFacts.js';
import {
  formulateResistanceSameFormatQuestion,
  verifyResistanceSameFormatHypothesis
} from '../src/utils/sport/p8AnalyticalHypothesisPlanner.js';
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'diagnostics/m3-p6-reassembly');
mkdirSync(outDir, { recursive: true });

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

const window = { start: '2026-06-09', end: '2026-12-09' };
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

const report = {
  meta: facts.meta,
  resistanceFacts: facts.resistanceFacts,
  question,
  verified: {
    decision: verified.decision,
    reason: verified.reason,
    analyticalVerdict: verified.analyticalVerdict,
    editorialDecision: verified.editorialDecision,
    publishable: verified.publishable,
    discoveryKind: verified.discovery?.kind || null,
    title: verified.discovery?.title || null,
    progressionDimension: verified.discovery?.metrics?.progressionDimension || null,
    loadBefore: verified.discovery?.metrics?.loadBefore ?? null,
    loadAfter: verified.discovery?.metrics?.loadAfter ?? null
  }
};

writeFileSync(path.join(outDir, 'ahp-fixture-diagnose.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
