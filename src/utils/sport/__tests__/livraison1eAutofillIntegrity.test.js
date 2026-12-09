/**
 * Livraison 1E — contrat autofill / réalisation (reps ↔ séries).
 */
import { describe, expect, it } from 'vitest';
import {
  applyExerciseSetLog,
  buildSetLogFromPrescription,
  classifyRepsSetLogConsistency,
  reconcileRepsTotalEdit,
  syncExerciseSetLogTotalReps
} from '../../exerciseSetLogUtils';
import { SET_INFERENCE_METHOD } from '../exerciseSetInference';

describe('Livraison 1E — autofill / réalisation', () => {
  const exercise = { id: '703294235', name: 'Hyperextension', series: '4×12' };
  const key = '2026-12-07_703294235';

  it('classifie la contradiction Hyperextension 24 vs 4×12 prescription', () => {
    const data = {
      reps: { [key]: 24 },
      exerciseSetLogs: {
        [key]: {
          sets: [
            { reps: 12 },
            { reps: 12 },
            { reps: 12 },
            { reps: 12 }
          ],
          inference: {
            method: SET_INFERENCE_METHOD.PRESCRIPTION,
            actualTotal: 48,
            setCount: 4
          }
        }
      }
    };
    const c = classifyRepsSetLogConsistency(data, key);
    expect(c.status).toBe('contradiction');
    expect(c.repsTotal).toBe(24);
    expect(c.setsSum).toBe(48);
    expect(c.method).toBe('prescription');
  });

  it('édition du total sur autofill prescription : conserve 24, retire les séries fantômes', () => {
    const built = buildSetLogFromPrescription(exercise, { totalReps: 48 });
    let data = {
      reps: { [key]: '48' },
      exerciseSetLogs: { [key]: built },
      checkedExercises: { [key]: true }
    };
    data = reconcileRepsTotalEdit(data, key, exercise, 24);
    expect(String(data.reps[key])).toBe('24');
    expect(data.exerciseSetLogs?.[key]).toBeUndefined();
    expect(classifyRepsSetLogConsistency(data, key).status).toBe('missing_sets');
  });

  it('ne crée pas de décomposition inventée quand seul le total est saisi', () => {
    const data = syncExerciseSetLogTotalReps(
      { reps: {}, checkedExercises: { [key]: true }, exerciseSetLogs: {} },
      key,
      exercise,
      24
    );
    expect(String(data.reps[key])).toBe('24');
    expect(data.exerciseSetLogs?.[key]).toBeUndefined();
  });

  it('réduction manuelle 4×12 → 2×12 : reps=24, deux séries, method=manual', () => {
    let data = { reps: {}, checkedExercises: { [key]: true }, exerciseSetLogs: {} };
    data = applyExerciseSetLog(
      data,
      key,
      [
        { reps: 12, weight: null },
        { reps: 12, weight: null },
        { reps: 12, weight: null },
        { reps: 12, weight: null }
      ],
      {
        inferenceMeta: {
          method: SET_INFERENCE_METHOD.MANUAL,
          confidence: 1,
          actualTotal: 48,
          setCount: 4
        }
      }
    );
    data = applyExerciseSetLog(
      data,
      key,
      [
        { reps: 12, weight: null },
        { reps: 12, weight: null }
      ],
      {
        inferenceMeta: {
          method: SET_INFERENCE_METHOD.MANUAL,
          confidence: 1,
          actualTotal: 24,
          setCount: 2
        }
      }
    );
    expect(String(data.reps[key])).toBe('24');
    expect(data.exerciseSetLogs[key].sets).toHaveLength(2);
    expect(data.exerciseSetLogs[key].sets.map((s) => s.reps)).toEqual([12, 12]);
    expect(data.exerciseSetLogs[key].inference.method).toBe(SET_INFERENCE_METHOD.MANUAL);
    expect(classifyRepsSetLogConsistency(data, key).status).toBe('ok');
  });

  it('édition du total sur log manuel : n’invente pas de redistribution (L1F)', () => {
    let data = applyExerciseSetLog(
      { reps: {}, exerciseSetLogs: {} },
      key,
      [
        { reps: 12 },
        { reps: 8 },
        { reps: 6 }
      ],
      {
        inferenceMeta: {
          method: SET_INFERENCE_METHOD.MANUAL,
          confidence: 1,
          actualTotal: 26,
          setCount: 3
        }
      }
    );
    data = reconcileRepsTotalEdit(data, key, exercise, 20);
    expect(String(data.reps[key])).toBe('20');
    expect(data.exerciseSetLogs?.[key]).toBeUndefined();
    expect(data.supersededSetDetails?.[key]?.reason).toBe(
      'manual_sets_invalidated_by_total_edit'
    );
    expect(data.supersededSetDetails[key].previousSets.map((s) => s.reps)).toEqual([
      12, 8, 6
    ]);
    expect(classifyRepsSetLogConsistency(data, key).status).toBe('missing_sets');
  });
});
