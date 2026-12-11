import { describe, expect, it } from 'vitest';
import {
  collectSilentApeObservations,
  collectRevisionAndPlanningFacts,
  buildApeAnalyseEnrichment,
  makeEvidence,
  makeUniformSets,
  bodyweightLoad,
  addedLoad,
  withApeDecisionMemory,
  emptyApeDecisionMemory,
  APE_FACT_FAMILIES,
  APE_MEMORY_KEY
} from '../index.js';
import { withProgramRevisionLog, emptyProgramRevisionLog } from '../../../programRevisionJournalP34.js';

function programMonFri(series = '4×5') {
  return {
    id: 'ape-s13',
    schedule: {
      lundi: { exercises: [{ id: 91001, series }] },
      vendredi: { exercises: [{ id: 91001, series }] }
    }
  };
}

function workoutFromRows(rows) {
  const checkedExercises = {};
  const reps = {};
  const exerciseSetLogs = {};
  for (const row of rows) {
    const key = `${row.date}_91001`;
    checkedExercises[key] = true;
    reps[key] = row.signature?.total ?? row.sets?.reduce((s, n) => s + n, 0) ?? 0;
    if (row.sets) {
      exerciseSetLogs[key] = {
        sets: row.sets.map((repsN) => ({ reps: repsN })),
        sourceSlotId: row.slotId || null
      };
    }
  }
  return { checkedExercises, reps, exerciseSetLogs, id: 'ape-s13-wd' };
}

describe('§13.3.1 inadéquation dominante malgré concordance ponctuelle', () => {
  it('reconnaît 5×5 dominant avec 5/6 malgré 1×4×5', () => {
    const dates = [
      '2026-10-06',
      '2026-10-13',
      '2026-10-20',
      '2026-10-27',
      '2026-11-03',
      '2026-11-10'
    ];
    const rows = dates.map((date, i) => {
      const sets = i === 2 ? makeUniformSets(4, 5) : makeUniformSets(5, 5);
      return {
        date,
        sets,
        slotId: 'slot:lundi|main',
        signature: { total: sets.reduce((s, n) => s + n, 0), sets: sets.length, repsPerSet: sets[0] }
      };
    });
    // Utiliser makeEvidence + collect via workoutData réel
    const wd = { checkedExercises: {}, reps: {}, exerciseSetLogs: {} };
    for (const date of dates) {
      const key = `${date}_91001`;
      const isPlan = date === '2026-10-20';
      const sets = isPlan ? makeUniformSets(4, 5) : makeUniformSets(5, 5);
      wd.checkedExercises[key] = true;
      wd.reps[key] = sets.reduce((s, n) => s + n, 0);
      wd.exerciseSetLogs[key] = {
        sets: sets.map((reps) => ({ reps })),
        sourceSlotId: 'slot:lundi|main'
      };
    }
    const facts = collectSilentApeObservations({
      workoutData: wd,
      program: programMonFri('4×5')
    });
    const mismatch = facts.filter((f) => f.family === APE_FACT_FAMILIES.PROGRAM_PRACTICE_MISMATCH);
    expect(mismatch.length).toBeGreaterThanOrEqual(1);
    expect(mismatch[0].counts.planRespectCount).toBeGreaterThanOrEqual(1);
    expect(mismatch[0].counts.dominantCount).toBeGreaterThanOrEqual(3);
    expect(mismatch[0].measures.rule).toBe('dominant_share_not_requiring_zero_concordance');
  });

  it('n’émet pas d’inadéquation pour un seul outlier', () => {
    const wd = { checkedExercises: {}, reps: {}, exerciseSetLogs: {} };
    const dates = ['2026-10-06', '2026-10-13', '2026-10-20', '2026-10-27'];
    dates.forEach((date, i) => {
      const key = `${date}_91001`;
      const sets = i === 3 ? makeUniformSets(5, 5) : makeUniformSets(4, 5);
      wd.checkedExercises[key] = true;
      wd.reps[key] = sets.reduce((s, n) => s + n, 0);
      wd.exerciseSetLogs[key] = {
        sets: sets.map((reps) => ({ reps })),
        sourceSlotId: 'slot:lundi|main'
      };
    });
    const facts = collectSilentApeObservations({
      workoutData: wd,
      program: programMonFri('4×5')
    });
    const mismatch = facts.filter((f) => f.family === APE_FACT_FAMILIES.PROGRAM_PRACTICE_MISMATCH);
    expect(mismatch.length).toBe(0);
  });
});

describe('§13.3.2 PROGRESSION_MECHANISM indépendant des décisions', () => {
  it('mêmes faits silencieux avec accept ou refuse', () => {
    const wdBase = { checkedExercises: {}, reps: {}, exerciseSetLogs: {} };
    for (const date of ['2026-10-06', '2026-10-13', '2026-10-20', '2026-10-27', '2026-11-03']) {
      const key = `${date}_91001`;
      const sets = makeUniformSets(5, 5);
      wdBase.checkedExercises[key] = true;
      wdBase.reps[key] = 25;
      wdBase.exerciseSetLogs[key] = {
        sets: sets.map((reps) => ({ reps })),
        sourceSlotId: 'slot:lundi|main'
      };
    }
    const program = programMonFri('4×5');
    const acceptMem = emptyApeDecisionMemory();
    acceptMem.decisions.d1 = {
      id: 'd1',
      action: 'accept_revision',
      decidedAt: '2026-11-04T10:00:00.000Z',
      resultingRevisionId: 'rev-1'
    };
    const refuseMem = emptyApeDecisionMemory();
    refuseMem.decisions.d2 = {
      id: 'd2',
      action: 'decline',
      decidedAt: '2026-11-04T10:00:00.000Z'
    };
    const acceptData = withApeDecisionMemory({ ...wdBase }, acceptMem);
    const refuseData = withApeDecisionMemory({ ...wdBase }, refuseMem);
    const a = collectSilentApeObservations({ workoutData: acceptData, program });
    const b = collectSilentApeObservations({ workoutData: refuseData, program });
    const progA = a.filter((f) => f.family === APE_FACT_FAMILIES.PROGRESSION_MECHANISM);
    const progB = b.filter((f) => f.family === APE_FACT_FAMILIES.PROGRESSION_MECHANISM);
    expect(progA.length).toBe(progB.length);
    expect(progA[0]?.measures?.independentOfDecisions).toBe(true);
    expect(JSON.stringify(progA.map((f) => f.counts))).toBe(JSON.stringify(progB.map((f) => f.counts)));
  });
});

describe('§13.3.6 expérimentation ≠ réalisation', () => {
  it('accept_trial sans séance ne marque pas realized', () => {
    const mem = emptyApeDecisionMemory();
    mem.decisions.t1 = {
      id: 't1',
      action: 'accept_trial',
      decidedAt: '2026-11-10T12:00:00.000Z',
      selectedTargets: [{ exerciseOccurrenceId: '91001', slotId: 'slot:lundi|main' }]
    };
    const data = withApeDecisionMemory({}, mem);
    const facts = collectRevisionAndPlanningFacts({ workoutData: data, program: programMonFri() });
    const exp = facts.filter((f) => f.family === APE_FACT_FAMILIES.EXPERIMENTATION);
    expect(exp.some((f) => f.measures?.stage === 'accepted_not_realized')).toBe(true);
    expect(exp.every((f) => f.limitations?.includes('accept_trial_is_not_realization') || f.measures?.realized === false || f.measures?.stage === 'accepted_not_realized')).toBe(true);
  });
});

describe('§13.3.11 stratégies observées ≠ préférences', () => {
  it('détecte hausse de reps comme comportement observé', () => {
    const wd = { checkedExercises: {}, reps: {}, exerciseSetLogs: {} };
    const seq = [
      ['2026-10-06', 4, 5],
      ['2026-10-13', 4, 5],
      ['2026-10-20', 4, 6],
      ['2026-10-27', 4, 6],
      ['2026-11-03', 4, 7]
    ];
    seq.forEach(([date, sets, reps]) => {
      const key = `${date}_91001`;
      const vector = makeUniformSets(sets, reps);
      wd.checkedExercises[key] = true;
      wd.reps[key] = sets * reps;
      wd.exerciseSetLogs[key] = {
        sets: vector.map((r) => ({ reps: r })),
        sourceSlotId: 'slot:lundi|main'
      };
    });
    const facts = collectSilentApeObservations({
      workoutData: wd,
      program: programMonFri('4×5')
    });
    const strat = facts.filter((f) => f.family === APE_FACT_FAMILIES.PROGRESSION_STRATEGIES);
    expect(strat.length).toBeGreaterThanOrEqual(1);
    expect(strat[0].measures.epistemic).toBe('observed_behavior_not_preference');
    expect(strat[0].epistemic?.isPreference).toBe(false);
  });
});

describe('§13.3 enrichment — familles présentes sans forcer une carte', () => {
  it('expose silentFactCount et indépendance décisions', () => {
    const wd = { checkedExercises: {}, reps: {}, exerciseSetLogs: {} };
    for (const date of ['2026-10-06', '2026-10-13', '2026-10-20', '2026-10-27', '2026-11-03', '2026-11-10']) {
      const key = `${date}_91001`;
      wd.checkedExercises[key] = true;
      wd.reps[key] = 25;
      wd.exerciseSetLogs[key] = {
        sets: makeUniformSets(5, 5).map((reps) => ({ reps })),
        sourceSlotId: 'slot:lundi|main'
      };
    }
    const enrichment = buildApeAnalyseEnrichment(wd, {
      period: '30d',
      program: programMonFri('4×5')
    });
    expect(enrichment.silentFactCount).toBeGreaterThan(0);
    expect(enrichment.factBundle.facts.some((f) => f.family === APE_FACT_FAMILIES.PROGRAM_PRACTICE_MISMATCH)).toBe(
      true
    );
  });
});

describe('§13.3.13 qualité de planification', () => {
  it('abstient si pas d’ancre de révision', () => {
    const facts = collectRevisionAndPlanningFacts({
      workoutData: {},
      program: programMonFri()
    });
    const pq = facts.filter((f) => f.family === APE_FACT_FAMILIES.PLANNING_QUALITY);
    expect(pq[0]?.measures?.abstain).toBe(true);
    expect(pq[0]?.limitations).toContain('plan_proof_insufficient_is_abstention_not_family_result');
  });
});
