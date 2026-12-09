/**
 * Livraison 1D — invariant moyenne = total / effectif (même population).
 * Régression archive 2026-12-09 : disc_pending_context annonçait 4 séances
 * avec mean ≈ 506/3 (strengthDays).
 */
import { describe, expect, it } from 'vitest';
import { detectDiscoveries } from '../recapPeriodDetectDiscoveries';
import { claimFromDiscovery } from '../analyticalClaim';
import { validateCardClaimConsistency } from '../evaluation/claimAssertionIdentity';
import { validateSumMeanSampleConsistency } from '../recapMetricContract';

function emptyMeasure(extra = {}) {
  return {
    trainingDays: 0,
    strengthDays: 0,
    totalReps: 0,
    muscles: [],
    identifiedMuscleReps: 0,
    repsByDate: {},
    byMuscle: {},
    exercises: [],
    pushReps: 0,
    pullReps: 0,
    ...extra
  };
}

function measure7d({ trainingDays, strengthDays, totalReps }) {
  const sessionDays = strengthDays > 0 ? strengthDays : trainingDays;
  return emptyMeasure({
    trainingDays,
    strengthDays,
    totalReps,
    repsPerSession: sessionDays > 0 ? totalReps / sessionDays : null,
    minutesPerSession: sessionDays > 0 ? 106 / sessionDays : null,
    minutes: 106,
    activeKcal: 2352,
    peakDay: null,
    topMuscles: [],
    pullShare: null,
    pushShare: null,
    runningKm: 0
  });
}

describe('Livraison 1D — disc_pending_context populations', () => {
  it('aligne sessionCount et meanPerSession sur strengthDays (pas trainingDays calendrier)', () => {
    const d7 = measure7d({ trainingDays: 4, strengthDays: 3, totalReps: 506 });
    const rows = detectDiscoveries(
      {
        period: emptyMeasure({
          window: { start: '2026-12-09', end: '2026-12-09' }
        }),
        d7,
        d30: emptyMeasure(),
        d90: emptyMeasure(),
        prev30: emptyMeasure(),
        prevSameLength: emptyMeasure(),
        first30: emptyMeasure(),
        voice: { key: 'today', thisPeriod: "aujourd'hui", ofPeriod: "d'aujourd'hui" }
      },
      { catalog: [] }
    );
    const pending = rows.find((r) => r.kind === 'disc_pending_context');
    expect(pending).toBeTruthy();
    expect(pending.metrics.sessionCount).toBe(3);
    expect(pending.metrics.trainingDays).toBe(4);
    expect(pending.metrics.strengthDays).toBe(3);
    expect(pending.body).toMatch(/3 journées? de renforcement/);
    expect(pending.body).toMatch(/4 journées entraînées au calendrier/);
    expect(pending.body).not.toMatch(/représentent 4 séances/);
    const mean = pending.metrics.windowMeanPerSession;
    expect(Math.abs(mean - 506 / 3)).toBeLessThan(0.01);
    const triple = validateSumMeanSampleConsistency({
      total: 506,
      mean,
      sampleSize: pending.metrics.sessionCount,
      comparable: true
    });
    expect(triple.ok).toBe(true);

    const claim = claimFromDiscovery(pending, { periodKey: 'today' });
    const card = {
      ...pending,
      observedValues: pending.metrics.observedValues,
      claimId: claim?.id
    };
    const check = validateCardClaimConsistency(card, claim);
    expect(check.ok).toBe(true);
  });
});
