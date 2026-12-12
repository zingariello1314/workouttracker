import { describe, expect, it, afterAll } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  collectSilentApeObservations,
  collectRevisionAndPlanningFacts,
  collectApeAnalyticalFacts,
  withApeDecisionMemory,
  emptyApeDecisionMemory,
  APE_FACT_FAMILIES
} from '../index.js';
import { withProgramRevisionLog, emptyProgramRevisionLog } from '../../../programRevisionJournalP34.js';

const A = 91001;
const B = 91002;

function program(seriesA = '4×5', seriesB = '4×5') {
  return {
    id: 'ape-s133r',
    schedule: {
      lundi: { exercises: [{ id: A, series: seriesA }, { id: B, series: seriesB }] },
      vendredi: { exercises: [{ id: A, series: seriesA }] }
    }
  };
}

/** [date, sets, repsPerSet, weight|null, slotId] */
function wd(sessions, id = A, base = null) {
  const data = base || { checkedExercises: {}, reps: {}, exerciseSetLogs: {} };
  for (const [date, sets, reps, weight, slot = 'slot:lundi|main'] of sessions) {
    const key = `${date}_${id}`;
    data.checkedExercises[key] = true;
    data.reps[key] = sets * reps;
    data.exerciseSetLogs[key] = {
      sets: Array.from({ length: sets }, () => ({
        reps,
        ...(weight != null ? { weight, weightMode: 'added' } : {})
      })),
      sourceSlotId: slot
    };
  }
  return data;
}

function journal(revs) {
  const log = emptyProgramRevisionLog('2026-09-01');
  log.revisions = revs;
  return log;
}

const fam = (facts, f) => facts.filter((x) => x.family === f);
const evidence = {};

describe('§13.3 — spécialisation pondérée sur plusieurs cycles', () => {
  it('pondère par slot (count/n) sur 3 cycles et signale la divergence de pratique', () => {
    const rows = [];
    // 3 cycles de 2 semaines : lundi lourd/court, vendredi léger/long, un écart lundi
    ['2026-10-05', '2026-10-12', '2026-10-19', '2026-10-26'].forEach((d, i) =>
      rows.push([d, 5, 3, 60, 'slot:lundi|main'].map((v, k) => (k === 1 && i === 3 ? 4 : v)))
    );
    ['2026-10-09', '2026-10-16', '2026-10-23'].forEach((d) => rows.push([d, 3, 12, 40, 'slot:vendredi|main']));
    const facts = collectSilentApeObservations({ workoutData: wd(rows), program: program() });
    const spec = fam(facts, APE_FACT_FAMILIES.SLOT_SPECIALIZATION)[0];
    expect(spec).toBeDefined();
    const lundi = spec.measures.bySlot.find((s) => s.slotId === 'slot:lundi|main');
    const ven = spec.measures.bySlot.find((s) => s.slotId === 'slot:vendredi|main');
    expect(lundi).toMatchObject({ count: 3, n: 4 }); // pondération 3/4
    expect(ven).toMatchObject({ count: 3, n: 3 }); // 3/3
    expect(spec.limitations).toContain('silent_observation');
    expect(spec.epistemic.isRecommendation).toBe(false);
    evidence.weighted_specialization = { bySlot: spec.measures.bySlot, counts: spec.counts };
  });
});

describe('§13.3 — trajectoires sur plusieurs révisions / programmes', () => {
  it('chaîne de 3 révisions (2 programmes) = trajectoire riche, 1 seule = insuffisant', () => {
    const revs = [
      { id: 'r1', programId: 'prog-A', effectiveFrom: '2026-09-01', at: '2026-09-01', origin: 'manual' },
      { id: 'r2', programId: 'prog-A', effectiveFrom: '2026-10-06', at: '2026-10-06', origin: 'ape_accept' },
      { id: 'r3', programId: 'prog-B', effectiveFrom: '2026-11-03', at: '2026-11-03', origin: 'manual' }
    ];
    const rich = collectRevisionAndPlanningFacts({
      workoutData: withProgramRevisionLog({}, journal(revs))
    });
    const t = fam(rich, APE_FACT_FAMILIES.PROGRAM_TRAJECTORIES)[0];
    expect(t.counts.revisions).toBe(3);
    expect(t.measures.richEnough).toBe(true);
    expect(t.measures.spanStart).toBe('2026-09-01');
    expect(t.measures.spanEnd).toBe('2026-11-03');
    expect(t.revisions.map((r) => r.origin)).toEqual(['manual', 'ape_accept', 'manual']);

    const thin = collectRevisionAndPlanningFacts({
      workoutData: withProgramRevisionLog({}, journal(revs.slice(0, 1)))
    });
    expect(fam(thin, APE_FACT_FAMILIES.PROGRAM_TRAJECTORIES)[0].measures.richEnough).toBe(false);
    evidence.trajectories = { revisions: t.revisions, span: [t.measures.spanStart, t.measures.spanEnd] };
  });
});

describe('§13.3 — progression au-delà séries/reps (résistance)', () => {
  it('résistance seule monte à format constant → stratégie « resistance » observée, pas de mécanisme sets/reps', () => {
    const data = wd([
      ['2026-10-05', 4, 5, 40],
      ['2026-10-12', 4, 5, 42.5],
      ['2026-10-19', 4, 5, 45],
      ['2026-10-26', 4, 5, 47.5],
      ['2026-11-02', 4, 5, 50]
    ]);
    const facts = collectSilentApeObservations({ workoutData: data, program: program() });
    const s = fam(facts, APE_FACT_FAMILIES.PROGRESSION_STRATEGIES)[0];
    expect(s).toBeDefined();
    const res = s.measures.strategies.find((x) => x.dimension === 'resistance');
    expect(res).toBeDefined();
    expect(res.steps).toBe(4);
    expect(s.measures.strategies.find((x) => x.dimension === 'reps')).toBeUndefined();
    expect(s.measures.epistemic).toBe('observed_behavior_not_preference');
    evidence.progression_resistance = { strategies: s.measures.strategies };
  });
});

describe('§13.3 — expérimentation partielle', () => {
  it('accept_trial + séance partielle (4×5 au lieu de 5×5) → partial, ni réalisé complet ni non réalisé', () => {
    const mem = emptyApeDecisionMemory();
    mem.decisions.t1 = {
      id: 't1',
      action: 'accept_trial',
      decidedAt: '2026-11-01T10:00:00.000Z',
      basisSignature: { kind: 'uniform_reps', sets: 5, repsPerSet: 5, total: 25, vector: [5, 5, 5, 5, 5], volumeMode: 'reps' },
      selectedTargets: [{ exerciseOccurrenceId: String(A), slotId: 'slot:lundi|main' }]
    };
    const data = withApeDecisionMemory(wd([['2026-11-03', 4, 5, null]]), mem);
    const facts = collectRevisionAndPlanningFacts({ workoutData: data, program: program() });
    const exp = fam(facts, APE_FACT_FAMILIES.EXPERIMENTATION).find((f) => f.measures.stage?.startsWith('accepted'));
    expect(exp.measures.realized).toBe(true);
    expect(exp.measures.partial).toBe(true);
    expect(exp.counts).toMatchObject({ eligible: 1, full: 0, partial: 1 });
    expect(exp.decisions[0].action).toBe('accept_trial');
    evidence.partial_experiment = { stage: exp.measures.stage, counts: exp.counts };
  });
});

describe('§13.3 — adoption par occurrence', () => {
  it('couverture par occurrence/slot : manquant ≠ échec, adoption complète vs partielle distinguées', () => {
    const after = { kind: 'uniform_reps', sets: 5, repsPerSet: 5, total: 25, vector: [5, 5, 5, 5, 5], volumeMode: 'reps' };
    const before = { kind: 'uniform_reps', sets: 4, repsPerSet: 5, total: 20, vector: [5, 5, 5, 5], volumeMode: 'reps' };
    const mem = emptyApeDecisionMemory();
    mem.followUps.fu1 = {
      id: 'fu1',
      revisionId: 'r2',
      targets: [{ exerciseOccurrenceId: String(A) }, { exerciseOccurrenceId: String(B) }],
      beforeSignature: before,
      afterSignature: after,
      effectiveFrom: '2026-10-20',
      status: 'following'
    };
    // A : 2 séances 5×5 (full) + 1 séance 4×5 (partielle) ; B : aucune séance après la révision
    let data = wd(
      [
        ['2026-10-21', 5, 5, null, 'slot:lundi|main'],
        ['2026-10-28', 5, 5, null, 'slot:lundi|main'],
        ['2026-11-04', 4, 5, null, 'slot:lundi|main']
      ],
      A
    );
    data = withApeDecisionMemory(data, mem);
    const f = fam(
      collectRevisionAndPlanningFacts({ workoutData: data, program: program() }),
      APE_FACT_FAMILIES.ADOPTION_AFTER_REVISION
    )[0];
    expect(f.counts).toMatchObject({ eligible: 3, full: 2, partial: 1, missingSlotsOrDates: 1 });
    expect(f.counts.coverageBySlot['slot:lundi|main']).toEqual({ eligible: 3, full: 2, partial: 1 });
    expect(f.measures.missingIsNotFailure).toBe(true);
    expect(f.occurrenceIds).toEqual([String(A), String(B)]);
    evidence.adoption_by_occurrence = f.counts;
  });
});

describe('§13.3 — interaction observée entre exercices', () => {
  it('un exo monte, l’autre baisse après révision → redistribution possible, sans causalité physiologique', () => {
    let data = wd(
      [
        ['2026-10-06', 4, 5, null],
        ['2026-10-13', 4, 5, null],
        ['2026-11-03', 5, 5, null],
        ['2026-11-10', 5, 5, null]
      ],
      A
    );
    data = wd(
      [
        ['2026-10-06', 4, 8, null],
        ['2026-10-13', 4, 8, null],
        ['2026-11-03', 3, 8, null],
        ['2026-11-10', 3, 8, null]
      ],
      B,
      data
    );
    data = withProgramRevisionLog(
      data,
      journal([{ id: 'r1', effectiveFrom: '2026-11-01', at: '2026-11-01', structure: { x: 1 } }])
    );
    const f = fam(
      collectRevisionAndPlanningFacts({ workoutData: data, program: program('4×5', '4×8') }),
      APE_FACT_FAMILIES.SESSION_CONTENT_INTERACTION
    )[0];
    expect(f.measures.pattern).toBe('redistribution_possible');
    expect(f.measures.noPhysiologicalCausality).toBe(true);
    expect(f.limitations).toContain('no_physiological_causality');
    evidence.interaction = { pattern: f.measures.pattern, counts: f.counts };
  });
});

describe('§13.3 — qualité de planification : écart avant/après', () => {
  const rev = [{ id: 'r1', effectiveFrom: '2026-11-01', at: '2026-11-01', structure: { x: 1 } }];

  it('POSITIF : la révision rapproche prévu/réalisé (écart 5 → 0)', () => {
    // programme révisé = 4×5 (20). Avant : pratique 3×5 (15, écart 5). Après : 4×5 (écart 0).
    const data = withProgramRevisionLog(
      wd([
        ['2026-10-06', 3, 5, null],
        ['2026-10-13', 3, 5, null],
        ['2026-11-03', 4, 5, null],
        ['2026-11-10', 4, 5, null]
      ]),
      journal(rev)
    );
    const pq = fam(
      collectRevisionAndPlanningFacts({ workoutData: data, program: program() }),
      APE_FACT_FAMILIES.PLANNING_QUALITY
    )[0];
    expect(pq.counts).toMatchObject({ beforeN: 2, afterN: 2, beforeMeanGap: 5, afterMeanGap: 0 });
    expect(pq.measures.programMoreRepresentative).toBe(true);
    expect(pq.measures.notSportProgressionClaim).toBe(true);
    evidence.planning_quality_positive = { ...pq.counts, improved: true, gapDelta: pq.counts.beforeMeanGap - pq.counts.afterMeanGap };
  });

  it('NÉGATIF : la révision n’améliore pas l’adéquation (écart 0 → 5)', () => {
    const data = withProgramRevisionLog(
      wd([
        ['2026-10-06', 4, 5, null],
        ['2026-10-13', 4, 5, null],
        ['2026-11-03', 3, 5, null],
        ['2026-11-10', 3, 5, null]
      ]),
      journal(rev)
    );
    const pq = fam(
      collectRevisionAndPlanningFacts({ workoutData: data, program: program() }),
      APE_FACT_FAMILIES.PLANNING_QUALITY
    )[0];
    expect(pq.counts).toMatchObject({ beforeMeanGap: 0, afterMeanGap: 5 });
    expect(pq.measures.programMoreRepresentative).toBe(false);
    evidence.planning_quality_negative = { ...pq.counts, improved: false };
  });

  it('NÉGATIF (égalité) : écart identique → pas d’amélioration revendiquée', () => {
    const data = withProgramRevisionLog(
      wd([
        ['2026-10-06', 3, 5, null],
        ['2026-11-03', 3, 5, null]
      ]),
      journal(rev)
    );
    const pq = fam(
      collectRevisionAndPlanningFacts({ workoutData: data, program: program() }),
      APE_FACT_FAMILIES.PLANNING_QUALITY
    )[0];
    expect(pq.measures.programMoreRepresentative).toBe(false);
  });
});

describe('§13.3 — dominance ≥60 %, ≥3 obs, n≥4 : contextualisée, pas une autorisation d’édition', () => {
  const dates = ['2026-10-05', '2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09'];
  const mk = (n5x5, total) =>
    wd(dates.slice(0, total).map((d, i) => [d, i < n5x5 ? 5 : 4, 5, null]));

  it('seuils : 4/6 (67 %) émet ; 3/6 (50 %) non ; 3/3 (n<4) non', () => {
    const prog = program();
    const mism = (d) =>
      fam(collectSilentApeObservations({ workoutData: d, program: prog }), APE_FACT_FAMILIES.PROGRAM_PRACTICE_MISMATCH);
    expect(mism(mk(4, 6))).toHaveLength(1);
    expect(mism(mk(3, 6))).toHaveLength(0);
    expect(mism(mk(3, 3))).toHaveLength(0);
  });

  it('le fait est un constat sportif : aucune recommandation, décision, révision ni mutation du programme', () => {
    const prog = program();
    const snapshot = JSON.stringify(prog);
    const data = mk(4, 6);
    const bundle = collectApeAnalyticalFacts(data, { program: prog });
    const m = bundle.facts.find((f) => f.family === APE_FACT_FAMILIES.PROGRAM_PRACTICE_MISMATCH);
    expect(m.counts).toMatchObject({ dominantCount: 4, eligible: 6, dominantShare: 0.67 });
    expect(m.epistemic).toMatchObject({
      isRecommendation: false,
      isSilentObservation: true,
      isDecision: false,
      isRevision: false
    });
    expect(m.limitations).toEqual(expect.arrayContaining(['silent_observation', 'no_recommendation']));
    expect(m.decisions).toEqual([]);
    expect(m.revisions).toEqual([]);
    // aucune proposition ni décision créée, programme intact : ce n'est pas une autorisation d'édition
    expect(JSON.stringify(prog)).toBe(snapshot);
    expect(Object.keys(data.apeDecisionMemory?.proposals || {})).toHaveLength(0);
    expect(Object.keys(data.apeDecisionMemory?.decisions || {})).toHaveLength(0);
    evidence.dominance_contextualized = { counts: m.counts, rule: m.measures.rule, epistemic: m.epistemic };
  });

  it('faits / décisions / propositions / révisions restent des catégories séparées', () => {
    const mem = emptyApeDecisionMemory();
    mem.decisions.d1 = { id: 'd1', action: 'accept_revision', decidedAt: '2026-11-04T10:00:00.000Z' }; // sans révision journal
    const data = withApeDecisionMemory(mk(4, 6), mem);
    const bundle = collectApeAnalyticalFacts(data, { program: program() });
    const decisionOnly = bundle.facts.find((f) => f.phenomenonId.startsWith('rev:decision-only'));
    expect(decisionOnly.measures).toMatchObject({ durable: false, decisionAlone: true });
    expect(decisionOnly.limitations).toContain('decision_is_not_durable_revision');
    expect(decisionOnly.epistemic.isDecision).toBe(true);
    expect(decisionOnly.epistemic.isRevision).toBe(false);
    const sport = bundle.facts.find((f) => f.family === APE_FACT_FAMILIES.PROGRAM_PRACTICE_MISMATCH);
    expect(sport.epistemic.isDecision).toBe(false); // le fait sportif ne dépend pas de la décision
  });
});

afterAll(() => {
  const dir = join(process.cwd(), 'diagnostics', 'ape-baseline', 'recette');
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, 'APE-SECTION-133-RESIDUAL-EVIDENCE.json'),
    JSON.stringify({ section: '13.3', generatedBy: 'apeSection133Residual.test.js', examples: evidence }, null, 2)
  );
});
