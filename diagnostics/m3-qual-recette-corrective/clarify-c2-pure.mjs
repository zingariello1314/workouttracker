/**
 * Clarification C-2 sans vite-node (lecture pure des artefacts existants).
 */
import fs from 'fs';
import path from 'path';

const ROOT = 'diagnostics/m3-qual-live-post-corrections';
const OUT = 'diagnostics/m3-qual-recette-corrective';
fs.mkdirSync(OUT, { recursive: true });

const audit = JSON.parse(fs.readFileSync(path.join(ROOT, 'ANALYTICAL_AUDIT.json'), 'utf8'));
const gameC = fs.existsSync(path.join(ROOT, 'game-C.json'))
  ? JSON.parse(fs.readFileSync(path.join(ROOT, 'game-C.json'), 'utf8'))
  : null;
const c2Prev = fs.existsSync('diagnostics/m3-p6-reassembly/c2-detail.json')
  ? JSON.parse(fs.readFileSync('diagnostics/m3-p6-reassembly/c2-detail.json', 'utf8'))
  : {};
const convC2 = fs.existsSync('diagnostics/m3-qual-convergence-finale/chatgpt-pack/c2-report.json')
  ? JSON.parse(fs.readFileSync('diagnostics/m3-qual-convergence-finale/chatgpt-pack/c2-report.json', 'utf8'))
  : null;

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
        d.reason === 'verified_parent_child' ||
        /collective_support/i.test(JSON.stringify(d.equivalence || {}))
    ).length;
    return {
      parentId,
      absorbedCount: kids.length,
      withProof,
      triggersNegativeC2: withProof < Math.ceil(kids.length * 0.5),
      sampleTitles: kids.slice(0, 6).map((k) => k.title)
    };
  });

const cases = gameC?.cases || convC2?.gameCCases || [];
const negativeCases = cases.filter(
  (c) =>
    c.obtained?.issue === 'parent_absorbs_many_without_proofs' ||
    c.issue === 'parent_absorbs_many_without_proofs' ||
    /absorbs_many|without_proof/i.test(String(c.justification || c.issue || ''))
);

const recipeStatus = largeAbsorptions.some((a) => a.triggersNegativeC2)
  ? 'C-2_NEGATIF_DECLENCHE'
  : withCollectiveSupport.length > 0 || deepenings.length > 0
    ? 'C-2_NEGATIF_ABSENT__DEEPENINGS_CONFORMES_PRESENTES'
    : 'C-2_SCENARIO_LIVE_VIDE_OU_NON_BRANCHÉ';

const report = {
  schema: 'momentum.m3C2Clarification.v1',
  specificationScenario:
    'C-2 (évaluateur) = parent collectif absorbe ≥8 enfants avec preuves insuffisantes (<50%). Distinct de deepenings justifiés collective_support_not_interchangeable.',
  previousParentId: c2Prev.parentId || convC2?.parentId || null,
  live: {
    deepeningCount: deepenings.length,
    withCollectiveSupport: withCollectiveSupport.length,
    largeAbsorptions,
    negativeScenarioTriggeredInLiveAudit: largeAbsorptions.some((a) => a.triggersNegativeC2),
    gameCPass: gameC?.pass ?? convC2?.gameCPass ?? null,
    gameCCaseIds: cases.map((c) => ({
      id: c.id,
      status: c.status,
      issue: c.obtained?.issue || c.issue || null
    })),
    negativeC2Cases: negativeCases,
    convergenceNote: convC2?.note || null
  },
  interpretation: {
    gameCCasesEmptyMeans:
      cases.length === 0
        ? 'Aucun incident collectif détecté — scénario négatif C-2 non déclenché (≠ démonstration positive complète).'
        : 'Des cas C existent ; voir negativeC2Cases.',
    deepeningsPresentMeans:
      'Approfondissements collectifs accessibles avec preuve de support non interchangeable = comportement conforme, pas un FAIL C-2.',
    recipeStatus,
    doNotDeclare:
      'Ne pas appeler cela une recette live C-2 complète PASS sans scénario parent≥8 sans preuves rejoué.'
  }
};

fs.writeFileSync(path.join(OUT, 'c2-clarification.json'), JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    {
      recipeStatus,
      deepenings: deepenings.length,
      collectiveSupport: withCollectiveSupport.length,
      largeAbsorptions: largeAbsorptions.length,
      gameCCases: cases.length,
      negativeC2: negativeCases.length
    },
    null,
    2
  )
);
