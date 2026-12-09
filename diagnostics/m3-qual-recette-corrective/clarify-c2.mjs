/**
 * Clarification C-2 : distinguer
 * - scénario négatif évaluateur (parent absorbe ≥8 sans preuves) → case issue parent_absorbs_many_without_proofs
 * - deepenings live avec collective_support_not_interchangeable (comportement conforme)
 * gameCCases=[] + deepenings ≠ « recette C-2 PASS complète » sans rejeu du scénario négatif.
 */
import fs from 'fs';
import path from 'path';
import { insightsFromP6 } from '../../src/utils/sport/p6Publication.js';
import { runGameCCollective } from '../../src/utils/sport/evaluation/gameCCollective.js';
import { structureGameCReport } from '../../src/utils/sport/evaluation/structuredEvalReports.js';

const ROOT = 'diagnostics/m3-qual-live-post-corrections';
const OUT = 'diagnostics/m3-qual-recette-corrective';
fs.mkdirSync(OUT, { recursive: true });

const audit = JSON.parse(fs.readFileSync(path.join(ROOT, 'ANALYTICAL_AUDIT.json'), 'utf8'));
const eight = JSON.parse(fs.readFileSync(path.join(ROOT, 'eight-period-export.json'), 'utf8'));
const c2Prev = fs.existsSync('diagnostics/m3-p6-reassembly/c2-detail.json')
  ? JSON.parse(fs.readFileSync('diagnostics/m3-p6-reassembly/c2-detail.json', 'utf8'))
  : {};

const dispos = [];
for (const [period, block] of Object.entries(audit.dispositionsByPeriod || {})) {
  for (const d of block || []) dispos.push({ ...d, _period: period });
}

const deepenings = dispos.filter(
  (d) =>
    d.disposition === 'deepening_of_collective' ||
    d.disposition === 'deepening_accessible' ||
    /deepening/i.test(String(d.reason || ''))
);

const withCollectiveSupport = deepenings.filter((d) =>
  /collective_support_not_interchangeable/i.test(
    JSON.stringify(d.equivalence || {}) + String(d.reason || '') + String(d.groupingKind || '')
  )
);

const absorbByParent = new Map();
dispos.forEach((d) => {
  if (
    d.collapsedInto &&
    (d.disposition === 'source_retained' || d.disposition === 'deepening_of_collective')
  ) {
    const list = absorbByParent.get(d.collapsedInto) || [];
    list.push(d);
    absorbByParent.set(d.collapsedInto, list);
  }
});

const largeAbsorptions = [...absorbByParent.entries()]
  .filter(([, kids]) => kids.length >= 8)
  .map(([parentId, kids]) => {
    const withProof = kids.filter(
      (d) =>
        d.equivalence?.proof ||
        d.equivalence?.reason === 'verified_parent_child' ||
        d.reason === 'verified_parent_child'
    ).length;
    return {
      parentId,
      absorbedCount: kids.length,
      withProof,
      triggersNegativeC2: withProof < Math.ceil(kids.length * 0.5),
      sampleTitles: kids.slice(0, 6).map((k) => k.title)
    };
  });

function packFromPeriod(period) {
  const block = eight.periods?.[period] || eight?.[period];
  if (!block) return null;
  const p6 = block.p6 || block.publication || null;
  const insights = block.insights || (p6 ? insightsFromP6(p6, { period }) : null);
  return insights && p6 ? { period, insights, p6 } : null;
}

const periodPacks = ['7d', '30d', '3m'].map(packFromPeriod).filter(Boolean);
const gameC = periodPacks.length ? runGameCCollective({ periodPacks }) : null;
const structured = gameC ? structureGameCReport(gameC) : null;

const negativeCases = (structured?.cases || []).filter(
  (c) =>
    c.obtained?.issue === 'parent_absorbs_many_without_proofs' ||
    /absorbs_many|without_proof/i.test(String(c.justification || ''))
);

const report = {
  schema: 'momentum.m3C2Clarification.v1',
  specificationScenario:
    'C-2 (évaluateur) = parent collectif absorbe ≥8 enfants avec preuves insuffisantes (<50%). Distinct de la présence de deepenings justifiés collective_support_not_interchangeable.',
  previousParentId: c2Prev.parentId || null,
  live: {
    deepeningCount: deepenings.length,
    withCollectiveSupport: withCollectiveSupport.length,
    largeAbsorptions,
    negativeScenarioTriggeredInLiveAudit: largeAbsorptions.some((a) => a.triggersNegativeC2),
    gameCPass: structured?.pass ?? null,
    gameCCaseIds: (structured?.cases || []).map((c) => ({ id: c.id, status: c.status, issue: c.obtained?.issue || null })),
    negativeC2Cases: negativeCases
  },
  interpretation: {
    gameCCasesEmptyMeans:
      (structured?.cases || []).length === 0
        ? 'Aucun incident collectif détecté sur les paquets fournis — le scénario négatif C-2 n’est pas déclenché (≠ démonstration positive complète du cas C-2).'
        : 'Des cas C existent ; voir negativeC2Cases pour le scénario absorption sans preuves.',
    deepeningsPresentMeans:
      'Des approfondissements collectifs accessibles existent avec preuve de support non interchangeable — comportement conforme attendu, pas un FAIL C-2.',
    recipeStatus: largeAbsorptions.some((a) => a.triggersNegativeC2)
      ? 'C-2_NEGATIF_DECLENCHE'
      : withCollectiveSupport.length > 0 || deepenings.length > 0
        ? 'C-2_NEGATIF_ABSENT__DEEPENINGS_CONFORMES_PRESENTES'
        : 'C-2_SCENARIO_LIVE_VIDE_OU_NON_BRANCHÉ',
    doNotDeclare: 'Ne pas appeler cela une recette live C-2 complète PASS sans scénario parent≥8 sans preuves rejoué.'
  }
};

fs.writeFileSync(path.join(OUT, 'c2-clarification.json'), JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    {
      recipeStatus: report.interpretation.recipeStatus,
      deepenings: deepenings.length,
      collectiveSupport: withCollectiveSupport.length,
      largeAbsorptions: largeAbsorptions.length,
      gameCCases: report.live.gameCCaseIds.length,
      negativeC2: negativeCases.length
    },
    null,
    2
  )
);
