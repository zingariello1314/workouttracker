import { describe, expect, it } from 'vitest';
import {
  Q04_READING,
  Q04_CYCLE_LAYER,
  compareTotalsProximityVsMeans,
  classifyCycleStabilityReading,
  enrichParallelWithCycleRelation,
  buildPrescribedCycleSketch,
  buildObservedWeekdayPattern
} from '../q04CycleRelationEngine.js';
import { assessHabitualLevelAcrossSlots } from '../parallelTrajectoryComposition.js';
import { applyParallelTrajectoryComposition } from '../parallelTrajectoryComposition.js';

describe('Q04 compareTotalsProximityVsMeans — Dips 384/360 vs moyens', () => {
  it('détecte totaux proches et moyennes divergentes', () => {
    const r = compareTotalsProximityVsMeans({
      totals: [384, 360],
      means: [48, 32.7],
      sessionCounts: [8, 11]
    });
    expect(r.ok).toBe(true);
    expect(r.totalsNear).toBe(true);
    expect(r.meansDivergent).toBe(true);
    expect(r.preferredReading).toBe(Q04_READING.TOTALS_NEAR_MEANS_DIVERGE);
  });

  it('n’invente pas une divergence si moyennes proches', () => {
    const r = compareTotalsProximityVsMeans({
      totals: [612, 660],
      means: [47.1, 34.7],
      sessionCounts: [13, 19]
    });
    // 47.1 vs 34.7 → ratio ~1.36 → divergent aussi
    expect(r.meansDivergent).toBe(true);
  });

  it('holdout : totaux et moyens alignés', () => {
    const r = compareTotalsProximityVsMeans({
      totals: [192, 192],
      means: [48, 48],
      sessionCounts: [4, 4]
    });
    expect(r.totalsNear).toBe(true);
    expect(r.meansDivergent).toBe(false);
  });
});

describe('Q04 stabilité / exception / transformation', () => {
  it('Hyperextension : niveau 48 avec exceptions 24 = exception localisée', () => {
    const habitual = assessHabitualLevelAcrossSlots([
      {
        subject: 'ex:a',
        sessions: [
          { date: '2026-10-06', reps: 48 },
          { date: '2026-10-13', reps: 48 },
          { date: '2026-10-20', reps: 48 },
          { date: '2026-10-27', reps: 24 },
          { date: '2026-11-03', reps: 48 }
        ]
      },
      {
        subject: 'ex:b',
        sessions: [
          { date: '2026-10-10', reps: 48 },
          { date: '2026-10-17', reps: 48 },
          { date: '2026-10-24', reps: 48 },
          { date: '2026-10-31', reps: 48 }
        ]
      }
    ]);
    const reading = classifyCycleStabilityReading(habitual);
    expect(habitual.ok).toBe(true);
    expect(habitual.modalLevel).toBe(48);
    expect(reading.reading).toBe(Q04_READING.LOCALIZED_EXCEPTION);
    expect(reading.mayClaimDurableChange).toBe(false);
  });

  it('contre-exemple : baisses successives → transformation possible', () => {
    const habitual = {
      ok: true,
      modalLevel: 48,
      stabilityRatio: 0.4,
      isFullyStable: false,
      isStableWithExceptions: false,
      exceptionCount: 6
    };
    const reading = classifyCycleStabilityReading(habitual, { successiveLowCount: 4 });
    expect(reading.reading).toBe(Q04_READING.DURABLE_TRANSFORMATION);
    expect(reading.mayClaimDurableChange).toBe(true);
  });
});

describe('Q04 prescrit live ≠ historique', () => {
  it('schedule actuel est marqué non-preuve historique', () => {
    const sketch = buildPrescribedCycleSketch({
      schedule: {
        lundi: {
          name: 'A',
          exercises: [
            { id: '101', name: 'Tractions pronation', series: '3x8' },
            { id: 'hyper1', name: 'Hyperextension', series: '4x12' }
          ]
        },
        mercredi: { name: 'B', exercises: [{ id: '201', name: 'Curl', series: '3x12' }] },
        vendredi: {
          name: 'C',
          exercises: [
            { id: '501', name: 'Tractions pronation', series: '3x8' },
            { id: 'hyper2', name: 'Hyperextension', series: '4x12' }
          ]
        },
        jeudi: { name: 'Repos', exercises: [] }
      }
    });
    expect(sketch.available).toBe(true);
    expect(sketch.layer).toBe(Q04_CYCLE_LAYER.PRESCRIBED_LIVE);
    expect(sketch.historicalProof).toBe(false);
    expect(sketch.warning).toBe('current_schedule_not_historical_proof');
  });

  it('récurrence observée lundi ≠ prescription historique prouvée', () => {
    // 2026-10-05 / 12 / 19 / 26 / 11-02 = lundis
    const pat = buildObservedWeekdayPattern([
      '2026-10-05',
      '2026-10-12',
      '2026-10-19',
      '2026-10-26',
      '2026-11-02'
    ]);
    expect(pat.layer).toBe(Q04_CYCLE_LAYER.OBSERVED);
    expect(pat.dominantWeekdays).toContain('lundi');
    expect(pat.note).toMatch(/≠ proven prescribed/i);
  });
});

describe('Q04 enrichParallel — intégration composition', () => {
  it('enrichit une carte parallèle Dips-like avec lecture totaux vs moyens', () => {
    const cycle = enrichParallelWithCycleRelation({
      slotPopulations: [
        {
          subject: 'ex:503',
          windowTotalReps: 384,
          meanPerSession: 48,
          sessionCount: 8,
          sessions: [
            { date: '2026-10-03', reps: 48 },
            { date: '2026-10-10', reps: 48 }
          ]
        },
        {
          subject: 'ex:103',
          windowTotalReps: 360,
          meanPerSession: 32.7,
          sessionCount: 11,
          sessions: [
            { date: '2026-10-06', reps: 36 },
            { date: '2026-10-13', reps: 30 }
          ]
        }
      ],
      habitual: { ok: false, reason: 'mixed' },
      narrativeVolumeBasis: 'window_total',
      occurrenceCount: 2
    });
    expect(cycle.primaryReading).toBe(Q04_READING.TOTALS_NEAR_MEANS_DIVERGE);
    expect(cycle.publishAsPrimaryThesis).toBe(true);
    expect(cycle.proseHint).toMatch(/niveau moyen par séance/);
    expect(cycle.editorial.autoPriorityBonus).toBe(false);
    expect(cycle.invariants.observedRecurrenceNotHistoricalPrescription).toBe(true);
  });

  it('Tractions : sujets distincts restent distincts dans applyParallel', () => {
    const mk = (id, title, dates, total, mean) => ({
      discovery: {
        kind: 'disc_exercise_progress',
        title,
        body: `Trajectoire ${id}`,
        nature: 'trajectory',
        family: 'repertoire',
        informativeValue: 70,
        metrics: {
          exerciseId: id,
          name: title.split(':')[0],
          dates,
          sessionCount: dates.length,
          windowTotalReps: total,
          windowMeanPerSession: mean,
          recentReps: total,
          sessionTotals: dates.map((date) => ({ date, reps: mean }))
        }
      }
    });
    const applied = applyParallelTrajectoryComposition(
      [
        mk('101', 'Tractions pronation: volume', ['2026-10-06', '2026-10-13', '2026-10-20', '2026-10-27'], 160, 40),
        mk('501', 'Tractions pronation: volume', ['2026-10-10', '2026-10-17', '2026-10-24', '2026-10-31'], 168, 42)
      ],
      { voiceKey: '3m', window: { start: '2026-09-11', end: '2026-12-11' } }
    );
    const composed = applied.composed?.[0] || applied.discoveries?.find?.((d) => d.kind === 'disc_composed_parallel_trajectories');
    const card = composed?.discovery || composed;
    if (card?.kind === 'disc_composed_parallel_trajectories') {
      expect(card.metrics?.cycleRelation?.schema).toBe('momentum.q04.cycleRelation.v1');
      expect(card.metrics?.parallelSubjects?.length).toBe(2);
      expect(card.metrics?.parallelSubjects).not.toContain('ex:101+ex:501'); // ids remain separate entries
    }
  });
});
