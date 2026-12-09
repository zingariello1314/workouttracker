/**
 * Livraison 1F — pas de redistribution silencieuse des séries manuelles.
 */
import { describe, expect, it } from 'vitest';
import {
  applyExerciseSetLog,
  classifyRepsSetLogConsistency,
  reconcileRepsTotalEdit
} from '../../exerciseSetLogUtils';
import { SET_INFERENCE_METHOD } from '../exerciseSetInference';
import { readTrustedSessionSets } from '../exerciseTrajectoryAnalysis';

describe('Livraison 1F — total vs séries manuelles', () => {
  const exercise = { id: 'x1', name: 'Curl', series: '3×12' };
  const key = '2026-12-01_x1';
  const date = '2026-12-01';

  function manualLog(sets) {
    return applyExerciseSetLog(
      { reps: {}, exerciseSetLogs: {}, checkedExercises: { [key]: true } },
      key,
      sets.map((reps) => ({ reps })),
      {
        inferenceMeta: {
          method: SET_INFERENCE_METHOD.MANUAL,
          confidence: 1,
          actualTotal: sets.reduce((a, b) => a + b, 0),
          setCount: sets.length
        }
      }
    );
  }

  it('12/8/6 → total 20 : conserve 20, invalide le détail sans redistribuer', () => {
    let data = manualLog([12, 8, 6]);
    data = reconcileRepsTotalEdit(data, key, exercise, 20);
    expect(String(data.reps[key])).toBe('20');
    expect(data.exerciseSetLogs?.[key]).toBeUndefined();
    expect(data.supersededSetDetails[key].previousSets.map((s) => s.reps)).toEqual([12, 8, 6]);
    const trusted = readTrustedSessionSets(data, date, 'x1', 20);
    expect(trusted.trusted).toBe(false);
    expect(trusted.source).toBe('absent');
  });

  it('10/10/10/10 → total 36 : même politique', () => {
    let data = manualLog([10, 10, 10, 10]);
    data = reconcileRepsTotalEdit(data, key, exercise, 36);
    expect(Number(data.reps[key])).toBe(36);
    expect(data.exerciseSetLogs?.[key]).toBeUndefined();
    expect(classifyRepsSetLogConsistency(data, key).status).toBe('missing_sets');
  });

  it('séries manuelles sans modification du total : inchangées', () => {
    let data = manualLog([12, 12]);
    data = reconcileRepsTotalEdit(data, key, exercise, 24);
    expect(data.exerciseSetLogs[key].sets.map((s) => s.reps)).toEqual([12, 12]);
    expect(data.supersededSetDetails?.[key]).toBeUndefined();
  });

  it('autofill prescription contradictoire : strip sans inventer 2×12', () => {
    let data = {
      reps: { [key]: '48' },
      exerciseSetLogs: {
        [key]: {
          sets: [{ reps: 12 }, { reps: 12 }, { reps: 12 }, { reps: 12 }],
          inference: { method: SET_INFERENCE_METHOD.PRESCRIPTION, actualTotal: 48 }
        }
      }
    };
    data = reconcileRepsTotalEdit(data, key, exercise, 24);
    expect(Number(data.reps[key])).toBe(24);
    expect(data.exerciseSetLogs?.[key]).toBeUndefined();
    expect(data.supersededSetDetails[key].reason).toBe(
      'autofill_sets_invalidated_by_total_edit'
    );
  });
});
