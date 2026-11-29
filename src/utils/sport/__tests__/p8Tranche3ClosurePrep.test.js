import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { ANALYSIS_EDITION_PARTS } from '../analysisEdition';
import {
  resolveP8RecapInvalidation,
  buildEightPeriodWindows,
  EIGHT_PERIODS,
  P8_ACHIEVED_CALC_LEVEL,
  P8_CALC_LEVEL
} from '../p8RecapInvalidation';
import {
  attachP8MutationsToPayload,
  emitP8MutationEvent,
  P8_PRODUCT_EVENT,
  MUTATION_KIND,
  detectRepMutations
} from '../p8ProductBridge';
import {
  runEightHorizonEquivalence,
  simulateOutOfOrderPublication
} from '../p8MultiHorizonEquivalence';
import {
  getHypothesisPlannerRoadmap,
  HYPOTHESIS_PLANNER_STATUS
} from '../p8HypothesisPlannerRoadmap';
import { buildSportObjectivePrefsPatch } from '../p7SportObjective';
import {
  clearRecapMetricsCache,
  invalidateRecapMetricsCacheForP8
} from '../../../hooks/useRecapTabMetrics';

function fixture(reps) {
  const checkedExercises = {};
  const all = { ...reps };
  // Historique compact (évite timeout sur 8× bundle lourd)
  const days = [
    '2026-10-05',
    '2026-10-12',
    '2026-10-20',
    '2026-10-27',
    '2026-11-03',
    '2026-11-10',
    '2026-11-17',
    '2026-11-24'
  ];
  for (const d of days) {
    const ka = `${d}_exA`;
    const kb = `${d}_exB`;
    if (all[ka] == null) all[ka] = 24;
    if (all[kb] == null) all[kb] = 16;
  }
  for (const [k, v] of Object.entries(all)) {
    if (Number(v) > 0) checkedExercises[k] = true;
  }
  return { reps: all, checkedExercises, trainingPrefs: {} };
}

describe('P8 tranche 3 — intégration finale / préparation clôture', () => {
  beforeEach(() => {
    clearRecapMetricsCache();
  });

  it('édition p8-open-v3 · niveau calcul L1 documenté', () => {
    expect(ANALYSIS_EDITION_PARTS.editorial).toBe('p8-open-v3');
    expect(ANALYSIS_EDITION_PARTS.p8).toMatch(/v3/);
    expect(P8_ACHIEVED_CALC_LEVEL).toBe(P8_CALC_LEVEL.L1_PERIOD_INVALIDATION);
    expect(P8_ACHIEVED_CALC_LEVEL).toBeLessThan(P8_CALC_LEVEL.L3_FINE_DEPENDENCY);
  });

  it('8 fenêtres + comparateurs previous/habit', () => {
    const wins = buildEightPeriodWindows('2026-11-28');
    for (const p of EIGHT_PERIODS) {
      expect(wins[p].end).toBe('2026-11-28');
      if (p === 'all') {
        // « Toujours » : start null = couverture réelle, pas plafond 3650.
        expect(wins[p].start).toBeNull();
        expect(wins[p].coversAllHistory).toBe(true);
      } else {
        expect(wins[p].start).toBeTruthy();
        expect(wins[p].previous?.start).toBeTruthy();
      }
    }
  });

  // Écouteur : invalidation ciblée depuis événement post-save
  it('événement P8 post-save → plan d’invalidation + cache ciblé', () => {
    const before = fixture({ '2026-10-20_exA': 30 });
    const afterDraft = {
      ...before,
      reps: { ...before.reps, '2026-10-20_exA': 36 }
    };
    const { payload, mutations } = attachP8MutationsToPayload(before, afterDraft, {
      knownAt: '2026-11-05T12:00:00.000Z',
      source: 'updateData:session:2026-10-20'
    });
    expect(mutations[0].kind).toBe(MUTATION_KIND.HISTORICAL_SESSION_CORRECTION);

    const plan = resolveP8RecapInvalidation({
      mutations,
      endYmd: '2026-11-28'
    });
    expect(plan.invalidate).toBe(true);
    expect(plan.periods.length).toBeGreaterThan(0);
    expect(plan.calcLevel).toBe(1);
    expect(mutations[0].date).toBe('2026-10-20');
    expect(
      plan.skipped,
      JSON.stringify({
        periods: plan.periods,
        skipped: plan.skipped,
        reason: plan.reason,
        win7d: plan.periodWindows?.['7d'],
        reports: plan.reports?.map((r) => ({
          decision: r.decision,
          reason: r.reason,
          periods: r.periods
        }))
      })
    ).toEqual(expect.arrayContaining(['today', '7d']));

    // Simule bundles en cache
    // (harness minimal ci-dessous)
    const inv = invalidateRecapMetricsCacheForP8({
      periods: plan.periods,
      conservative: false
    });
    expect(['targeted', 'full']).toContain(inv.mode);

    const seen = [];
    const handler = (ev) => seen.push(ev.detail);
    window.addEventListener(P8_PRODUCT_EVENT, handler);
    emitP8MutationEvent({
      mutations,
      sessionDay: '2026-10-20',
      persistedAt: '2026-11-05T12:00:01.000Z',
      level: 'product_persistence',
      fingerprintAfter: 'x'
    });
    window.removeEventListener(P8_PRODUCT_EVENT, handler);
    expect(seen.length).toBe(1);
    expect(seen[0].level).toBe('product_persistence');
    expect(payload.sportEventJournal.entries[0].beforeValue).toBe(30);
  });

  // A correction — chemin updateData
  it('A — correction historique via attach (chemin updateData)', () => {
    const before = fixture({ '2026-10-20_exA': 30 });
    const after = { ...before, reps: { ...before.reps, '2026-10-20_exA': 36 } };
    const { mutations } = attachP8MutationsToPayload(before, after, {
      source: 'updateData:session:2026-10-20'
    });
    expect(mutations[0].isCorrection).toBe(true);
    expect(mutations[0].provenance.notSportEvolution).toBe(true);
  });

  // B nouvelle séance
  it('B — nouvelle séance NEW_SESSION', () => {
    const before = fixture({});
    const after = fixture({ '2026-11-20_exA': 40 });
    const { mutations } = detectRepMutations(before, after);
    expect(mutations[0].kind).toBe(MUTATION_KIND.NEW_SESSION);
  });

  // C suppression
  it('C — suppression DELETE_OR_CANCEL', () => {
    const before = fixture({ '2026-10-20_exA': 40 });
    const after = { ...before, reps: { ...before.reps } };
    delete after.reps['2026-10-20_exA'];
    delete after.checkedExercises['2026-10-20_exA'];
    const { mutations } = detectRepMutations(before, after);
    expect(mutations[0].kind).toBe(MUTATION_KIND.DELETE_OR_CANCEL);
  });

  // D objectif — chemin setSportObjectivePrefs → updateData
  it('D — objectif via buildSportObjectivePrefsPatch (Settings / WorkoutContext)', () => {
    const before = fixture({ '2026-10-20_exA': 40 });
    const patchedPrefs = buildSportObjectivePrefsPatch(before.trainingPrefs || {}, {
      value: 'hypertrophie',
      clear: false,
      asOf: '2026-11-01'
    });
    const after = { ...before, trainingPrefs: patchedPrefs };
    const { mutations, wroteJournal } = attachP8MutationsToPayload(before, after, {
      source: 'setSportObjectivePrefs'
    });
    expect(wroteJournal).toBe(false);
    expect(mutations.some((m) => m.kind === MUTATION_KIND.OBJECTIVE_CHANGE)).toBe(true);
    const plan = resolveP8RecapInvalidation({ mutations, endYmd: '2026-11-28' });
    expect(plan.periods).toEqual([...EIGHT_PERIODS]);
  });

  // Comparateur hors fenêtre
  it('correction hors fenêtre principale mais dans previous → horizon invalidé', () => {
    const plan = resolveP8RecapInvalidation({
      mutations: [
        {
          kind: MUTATION_KIND.HISTORICAL_SESSION_CORRECTION,
          date: '2026-10-10',
          exerciseId: 'exA'
        }
      ],
      endYmd: '2026-11-28'
    });
    // 30d principal ≈ 30 oct–28 nov ; previous ≈ 30 sep–29 oct → 10 oct touche via previous
    expect(plan.periods).toContain('30d');
    expect(plan.skipped).toEqual(expect.arrayContaining(['today', '7d']));
  });

  // Équivalence : plan sur 8 horizons ; référence froide = horizons invalidés (sémantique)
  it(
    'équivalence multi-horizons : chemin P8 L1 ≡ froid sur horizons invalidés',
    () => {
      const before = fixture({
        '2026-10-20_exA': 30,
        '2026-10-12_exA': 28,
        '2026-10-05_exA': 26
      });
      const planOnly = resolveP8RecapInvalidation({
        mutations: [
          {
            kind: MUTATION_KIND.HISTORICAL_SESSION_CORRECTION,
            date: '2026-10-20',
            exerciseId: 'exA'
          }
        ],
        endYmd: '2026-11-28'
      });
      expect(planOnly.periods.length + planOnly.skipped.length).toBe(8);
      expect(planOnly.skipped).toEqual(expect.arrayContaining(['today', '7d']));
      expect(planOnly.periods.length).toBeGreaterThanOrEqual(3);

      const result = runEightHorizonEquivalence({
        snapshotBefore: before,
        storageKey: '2026-10-20_exA',
        afterValue: 36,
        endYmd: '2026-11-28',
        getExerciseNameById: (id) =>
          id === 'exA' ? 'Pompes' : id === 'exB' ? 'Tractions' : String(id),
        fullReferencePeriods: planOnly.periods
      });
      expect(result.ok).toBe(true);
      expect(result.calcLevel).toBe(1);
      if (!result.equivalent) {
        expect(result.divergences).toEqual([]);
      }
      expect(result.equivalent).toBe(true);
      expect(result.performance.periodsInvalidated).toBe(result.plan.periods.length);
      expect(result.performance.fullMs).toBeGreaterThanOrEqual(0);
      expect(result.performance.incrementalMs).toBeGreaterThanOrEqual(0);
    },
    60000
  );

  // Cas discriminants ciblés
  it('homonyme : mutation exA n’impose pas invalidation seule de trajectoire exB (agrégats oui)', () => {
    const plan = resolveP8RecapInvalidation({
      mutations: [
        {
          kind: MUTATION_KIND.HISTORICAL_SESSION_CORRECTION,
          date: '2026-10-20',
          exerciseId: 'exA'
        }
      ],
      endYmd: '2026-11-28',
      discoveries: [
        {
          id: 'b',
          kind: 'disc_trajectory',
          title: 'exB',
          metrics: {
            exerciseId: 'exB',
            window: { start: '2026-10-01', end: '2026-10-30' }
          }
        }
      ]
    });
    // L’horizon 30d est touché (fenêtre) ; la découverte exB reste indépendante au niveau carte
    expect(plan.periods).toContain('30d');
  });

  it('concurrence A/B au point publication', () => {
    const sim = simulateOutOfOrderPublication();
    expect(sim.ok).toBe(true);
    expect(sim.rejectA.writeMemory).toBe(false);
  });

  it('HypothesisPlanner : vertical généralisé au pipeline (Mission 3 ≠ clôture P8)', () => {
    const road = getHypothesisPlannerRoadmap();
    expect(road.status).toBe(HYPOTHESIS_PLANNER_STATUS);
    expect(road.status).toBe('pipeline_generalized');
    expect(road.premierParcoursVertical.statut).toBe('pipeline_generalized');
    expect(road.pipelineHook).toMatch(/runAhpDiscoveryPass/);
    expect(Array.isArray(road.registreQuestions.candidates)).toBe(true);
    expect(road.registreQuestions.candidates.length).toBeGreaterThan(0);
  });

  it(
    'perf fixture : mesures chiffrées exposées (pas un % seul)',
    () => {
      const before = fixture({ '2026-10-20_exA': 30 });
      const result = runEightHorizonEquivalence({
        snapshotBefore: before,
        storageKey: '2026-10-20_exA',
        afterValue: 31,
        endYmd: '2026-11-28',
        getExerciseNameById: () => 'Pompes',
        fullReferencePeriods: ['30d', '3m', 'all']
      });
      const p = result.performance;
      expect(typeof p.incrementalMs).toBe('number');
      expect(typeof p.fullMs).toBe('number');
      expect(typeof p.periodsInvalidated).toBe('number');
      expect(typeof p.periodsPreserved).toBe('number');
      expect(p.note).toMatch(/Chemin P8|fixture/);
    },
    60000
  );
});
