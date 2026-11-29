/**
 * P7 intégration produit — calendrier réel → behavioralContext → applyP7Layer / bundle.
 * Snapshots synthétiques au format Momentum (calendarDayPlanSnapshots), pas nov. 2026 perso.
 */
import { describe, expect, it } from 'vitest';
import { ANALYSIS_EDITION_PARTS } from '../analysisEdition';
import { applyP7Layer } from '../p7SportingLayer';
import {
  buildBehavioralContextFromProduct,
  qualifyProductCalendarWindow,
  buildConfirmedMissEpisode,
  readPostponementFlags
} from '../p7BehavioralContextFromProduct';
import {
  resolveSportObjective,
  buildSportObjectivePrefsPatch
} from '../p7SportObjective';
import {
  evolveBehavioralEpisodeMemory,
  behavioralEpisodeKey
} from '../p7BehavioralEpisodeMemory';
import { emptyAnalyticalMemory } from '../analyticalMemory';
import { buildP7NutritionImplication } from '../p7NutritionImplication';
import { getSportingKnowledgeRule, SPORTING_KNOWLEDGE_RULES } from '../sportingKnowledgeRules';
import { buildPeriodDiscoveryBundle } from '../recapPeriodDiscoveries';
import { PLAN_PROVENANCE } from '../plannedVsPerformedAssessment';

function ymd(base, offset) {
  const d = new Date(`${base}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

function frozenPlan(date, exerciseIds = [101], extras = {}) {
  return {
    dateStr: date,
    status: 'historical_frozen',
    frozen: true,
    provisional: false,
    planCompareEligible: true,
    applicabilityConfidence: 'proven',
    dayKind: 'planned_workout',
    programId: 'prog-test-1',
    programIdentity: 'prog-test-1',
    exercises: exerciseIds.map((id) => ({ id, name: `Exo ${id}`, muscleGroup: 'back' })),
    ...extras
  };
}

function markDone(checked, reps, date, id = 101, r = 40) {
  checked[`${date}_${id}`] = true;
  reps[`${date}_${id}`] = String(r);
}

describe('P7 v4 — édition', () => {
  it('editorial = p7-open-v5', () => {
    expect(ANALYSIS_EDITION_PARTS.editorial).toMatch(/^p[78]-open/);
    expect(ANALYSIS_EDITION_PARTS.p7).toMatch(/v5\.|human-language|closure|explanatory|product-integration/);
    expect(SPORTING_KNOWLEDGE_RULES.length).toBeGreaterThanOrEqual(9);
    expect(getSportingKnowledgeRule('sk.plan_proof_before_miss_claim')).toBeTruthy();
    expect(getSportingKnowledgeRule('sk.nutrition_coverage_abstention')).toBeTruthy();
  });
});

describe('Test 1 — Interruption avec preuve de plan', () => {
  it('qualifie une absence confirmée et publie une carte comportementale', () => {
    const start = '2025-03-01';
    const end = ymd(start, 20);
    const checked = {};
    const reps = {};
    const snaps = {};
    // 6 séances réalisées + 2 absences confirmées en fin de fenêtre
    for (let i = 0; i < 6; i += 1) {
      const d = ymd(start, i * 2);
      snaps[d] = frozenPlan(d);
      markDone(checked, reps, d);
    }
    const miss1 = ymd(start, 16);
    const miss2 = ymd(start, 18);
    snaps[miss1] = frozenPlan(miss1);
    snaps[miss2] = frozenPlan(miss2);
    // pas d’enregistrement sur miss1/miss2

    const snapshot = {
      checkedExercises: checked,
      reps,
      calendarDayPlanSnapshots: snaps,
      sessionFeedbacks: {},
      dailyVariations: {}
    };

    const built = buildBehavioralContextFromProduct({
      snapshot,
      window: { start, end },
      todayYmd: end,
      openEnd: false
    });
    expect(built.ok).toBe(true);
    expect(built.triggered).toBe(true);
    expect(built.plannedMissEvidence).toBe(true);
    expect(built.behavioralContext.episode?.missedCount).toBeGreaterThanOrEqual(1);

    const layer = applyP7Layer({
      discoveries: [],
      snapshot,
      window: { start, end },
      voiceKey: 'month',
      behavioralContext: built.behavioralContext,
      plannedMissEvidence: built.plannedMissEvidence,
      programHistoricallyReconstructible: built.programHistoricallyReconstructible
    });
    expect(layer.meta.behavioralAttached).toBe(true);
  });
});

describe('Test 2 — Journée vide sans preuve', () => {
  it('n’invente pas d’absence sans plan frozen compare-eligible', () => {
    const start = '2025-04-01';
    const end = ymd(start, 10);
    const checked = {};
    const reps = {};
    // Activité enregistrée sans plan historique
    markDone(checked, reps, ymd(start, 2));
    markDone(checked, reps, ymd(start, 5));

    const built = buildBehavioralContextFromProduct({
      snapshot: {
        checkedExercises: checked,
        reps,
        calendarDayPlanSnapshots: {},
        sessionFeedbacks: {}
      },
      window: { start, end },
      openEnd: false
    });
    expect(built.plannedMissEvidence).toBe(false);
    expect(built.behavioralContext?.episode).toBeFalsy();
    const qual = qualifyProductCalendarWindow({
      snapshot: {
        checkedExercises: checked,
        reps,
        calendarDayPlanSnapshots: {}
      },
      window: { start, end }
    });
    expect(qual.summary.mayInterpretMissed).toBe(false);
    expect(
      qual.qualifiedEvents.every(
        (e) =>
          e.qualification === 'plan_not_reconstructible' ||
          e.qualification === 'off_program_session' ||
          e.qualification === 'no_record' ||
          e.qualification === 'unknown_coverage' ||
          e.qualification === 'open_day'
      )
    ).toBe(true);
  });
});

describe('Test 3 — Report puis réalisation', () => {
  it('lit les flags dailyVariations et ne compte pas comme absence nette', () => {
    const date = '2025-05-10';
    const target = '2025-05-12';
    const snapshot = {
      checkedExercises: { [`${target}_101`]: true },
      reps: { [`${target}_101`]: '30' },
      dailyVariations: {
        [date]: { postponed: true, postponedTo: target }
      },
      calendarDayPlanSnapshots: {
        [date]: frozenPlan(date)
      }
    };
    const flags = readPostponementFlags(snapshot, date);
    expect(flags.documented).toBe(true);
    expect(flags.postponedRealized).toBe(true);

    const q = qualifyProductCalendarWindow({
      snapshot,
      window: { start: date, end: target }
    });
    expect(q.summary.hasPostponedRealized).toBe(true);
    expect(q.summary.mayInterpretMissed).toBe(false);
  });
});

describe('Test 4 — Changement de programme', () => {
  it('programChanged évite une lecture pure d’adhérence', () => {
    const end = '2025-06-30';
    // Historique assez long pour identity.ready (lookback ~18 semaines)
    const start = ymd(end, -120);
    const checked = {};
    const reps = {};
    const snaps = {};
    for (let i = 0; i < 40; i += 1) {
      const d = ymd(start, i * 3);
      if (d > end) break;
      snaps[d] = frozenPlan(d);
      markDone(checked, reps, d);
    }
    const layer = applyP7Layer({
      discoveries: [],
      snapshot: { checkedExercises: checked, reps, calendarDayPlanSnapshots: snaps },
      window: { start: ymd(end, -27), end },
      voiceKey: 'month',
      programChanged: true,
      plannedMissEvidence: true
    });
    const reg = layer.extras.find((e) => e.kind === 'disc_p7_adaptive_regularity');
    expect(reg?.metrics?.p7?.case || layer.meta.regularityCase).toBe('D');
  });
});

describe('Test 5 — Reprise et obsolescence', () => {
  it('évolue emergence → resolution et déclasse les conseils de prolongation', () => {
    const startAfter = '2025-07-01';
    const mem0 = emptyAnalyticalMemory();
    const step1 = evolveBehavioralEpisodeMemory({
      priorMemory: mem0,
      episode: { startAfter, missedCount: 1, dates: [startAfter], status: 'open' },
      resumeObserved: false,
      asOf: startAfter
    });
    expect(step1.state).toBe('emergence');
    expect(step1.transition).toBe('new');

    const step2 = evolveBehavioralEpisodeMemory({
      priorMemory: step1.memory,
      episode: {
        startAfter,
        missedCount: 3,
        dates: [startAfter, ymd(startAfter, 2), ymd(startAfter, 4)],
        status: 'open'
      },
      resumeObserved: false,
      asOf: ymd(startAfter, 4)
    });
    expect(step2.state).toBe('aggravation');
    expect(step2.transition).toBe('aggravation');

    const step3 = evolveBehavioralEpisodeMemory({
      priorMemory: step2.memory,
      episode: {
        startAfter,
        missedCount: 3,
        dates: [startAfter, ymd(startAfter, 2), ymd(startAfter, 4)],
        status: 'closed'
      },
      resumeObserved: true,
      asOf: ymd(startAfter, 7)
    });
    expect(step3.state).toBe('resolved_resume');
    expect(step3.transition).toBe('resolution');
    expect(step3.obsoleteAdviceCodes.length).toBeGreaterThan(0);
    expect(behavioralEpisodeKey({ startAfter })).toMatch(/^beh:/);
  });
});

describe('Test 6 — Deux historiques opposés via pipeline produit', () => {
  it('même absences immédiates, footprints/pathTags distincts via contexte', () => {
    // Couvert déjà en v3 ; ici on vérifie que l’adaptateur produit fournit episode + qualification
    const end = '2025-08-20';
    const start = '2025-08-01';
    const checked = {};
    const reps = {};
    const snaps = {};
    for (let i = 0; i < 5; i += 1) {
      const d = ymd(start, i * 2);
      snaps[d] = frozenPlan(d);
      markDone(checked, reps, d);
    }
    const m1 = ymd(start, 14);
    const m2 = ymd(start, 16);
    snaps[m1] = frozenPlan(m1);
    snaps[m2] = frozenPlan(m2);
    const built = buildBehavioralContextFromProduct({
      snapshot: { checkedExercises: checked, reps, calendarDayPlanSnapshots: snaps },
      window: { start, end },
      openEnd: false
    });
    expect(built.behavioralContext.qualifiedEvents.some((e) => e.mayInterpretAsMissedBehavior)).toBe(
      true
    );
    const ep = buildConfirmedMissEpisode(built.behavioralContext.qualifiedEvents, {
      endYmd: end
    });
    expect(ep.episode.missedCount).toBeGreaterThanOrEqual(1);
  });
});

describe('Test 7 — Objectif enregistré', () => {
  it('persistance trainingPrefs + consommation / absence non bloquante', () => {
    const cleared = resolveSportObjective({
      trainingPrefs: buildSportObjectivePrefsPatch({}, { clear: true })
    });
    expect(cleared.known).toBe(false);

    const set = resolveSportObjective({
      trainingPrefs: buildSportObjectivePrefsPatch({}, { value: 'hypertrophy' })
    });
    expect(set.known).toBe(true);
    expect(set.value).toBe('hypertrophy');

    const quizOnly = resolveSportObjective(
      { trainingPrefs: {} },
      { profileQuestionnaireRaw: { answers: { goalPhysique: 'muscular_defined' } } }
    );
    expect(quizOnly.known).toBe(false);
    expect(quizOnly.quizGoalAvailable).toBe('muscular_defined');

    const quizConfirmed = resolveSportObjective(
      {
        trainingPrefs: { useQuizGoalAsSportObjective: true },
        profileQuestionnaire: { answers: { goalPhysique: 'muscular_defined' } }
      },
      {}
    );
    expect(quizConfirmed.known).toBe(true);
    expect(quizConfirmed.value).toBe('hypertrophy');
  });
});

describe('Test 8 — Horizons / voiceKey via bundle', () => {
  it('buildPeriodDiscoveryBundle branche l’adaptateur sans injecter behavioralContext à la main', () => {
    const start = '2025-09-01';
    const end = ymd(start, 27);
    const checked = {};
    const reps = {};
    const snaps = {};
    for (let i = 0; i < 8; i += 1) {
      const d = ymd(start, i * 3);
      snaps[d] = frozenPlan(d, [201]);
      markDone(checked, reps, d, 201);
    }
    const miss = ymd(start, 24);
    snaps[miss] = frozenPlan(miss, [201]);

    const bundle = buildPeriodDiscoveryBundle({
      snapshot: {
        checkedExercises: checked,
        reps,
        calendarDayPlanSnapshots: snaps,
        sessionFeedbacks: {},
        dailyVariations: {},
        trainingPrefs: {
          sportObjective: { value: 'regularity', appliedAt: '2025-09-01', disabled: false }
        }
      },
      window: { start, end },
      todayYmd: end,
      period: '30d',
      getExerciseNameById: () => 'Pompes',
      insightHistory: null,
      analyticalMemory: emptyAnalyticalMemory()
    });

    expect(bundle).toBeTruthy();
    expect(bundle.p7?.meta?.productBehavioral).toBeTruthy();
    // Soit carte publiée, soit abstention classifiée — pas « silencieux sans raison »
    const pb = bundle.p7.meta.productBehavioral;
    expect(
      pb.triggered === true ||
        pb.abstainClass === 'aucune_conclusion_justifiee' ||
        pb.abstainClass === 'plan_historique_absent' ||
        pb.coverage
    ).toBe(true);
  });
});

describe('Nutrition et couverture', () => {
  it('s’abstient sans inventer de carence', () => {
    const r = buildP7NutritionImplication({
      snapshot: {},
      window: { start: '2025-01-01', end: '2025-01-28' }
    });
    expect(r.abstained).toBe(true);
    expect(r.abstainReason).toBe('nutrition_sources_absent');
    expect(String(r.limits.join(' '))).toMatch(/carence/i);
  });

  it('coches de plan → implication d’adhésion sans macros', () => {
    const npc = {};
    for (let i = 0; i < 5; i += 1) {
      const d = ymd('2025-01-01', i * 2);
      npc[d] = { mealA: { checked: true } };
    }
    const r = buildP7NutritionImplication({
      snapshot: { nutritionPlanChecks: npc },
      window: { start: '2025-01-01', end: '2025-01-14' },
      userObjective: 'hypertrophy'
    });
    expect(r.abstained).toBe(false);
    expect(r.implication.code).toBe('nutrition_plan_check_adherence_only');
    expect(r.implication.text).toMatch(/Aucune conclusion sur protéines/i);
    expect(r.implication.text).not.toMatch(/tu (as|présentes) une carence|protéine insuffisante/i);
  });
});

describe('Sanity provenance', () => {
  it('HISTORICAL seulement si compare-eligible', () => {
    const date = '2025-10-01';
    const snapLive = {
      ...frozenPlan(date),
      planCompareEligible: false,
      applicabilityConfidence: 'candidate'
    };
    const q = qualifyProductCalendarWindow({
      snapshot: {
        checkedExercises: {},
        reps: {},
        calendarDayPlanSnapshots: { [date]: snapLive }
      },
      window: { start: date, end: date }
    });
    // Sans preuve compare-eligible → pas d’absence confirmée
    expect(q.summary.mayInterpretMissed).toBe(false);
    expect(q.qualifiedEvents[0].planProvenance).not.toBe(PLAN_PROVENANCE.HISTORICAL);
  });
});
