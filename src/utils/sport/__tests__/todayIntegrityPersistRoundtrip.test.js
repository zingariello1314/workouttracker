/**
 * Round-trip persistance isolée (MemoryWorkoutRepository) — scénario total seul + séries.
 * Ne touche aucune base personnelle.
 */
import { describe, expect, it, beforeEach } from 'vitest';
import { MemoryWorkoutRepository } from '../../../services/workout/MemoryWorkoutRepository.js';
import {
  applyExerciseSetLog,
  reconcileRepsTotalEdit
} from '../../exerciseSetLogUtils.js';
import { SET_INFERENCE_METHOD } from '../exerciseSetInference.js';
import { resolveSessionViewData } from '../../../context/WorkoutContext/hooks/sessionViewResolve.js';

const STORAGE = 'today-integrity-fixture';
const DATE = '2026-12-11';
const key = `${DATE}_tractions_pronation`;
const exercise = { id: 'tractions_pronation', name: 'Tractions pronation', series: '4×5' };

describe('Today integrity — round-trip mémoire isolée', () => {
  /** @type {MemoryWorkoutRepository} */
  let repo;

  beforeEach(() => {
    repo = new MemoryWorkoutRepository();
  });

  it('total seul 20→30 : écriture puis relecture = 30', async () => {
    let draft = {
      id: STORAGE,
      checkedExercises: { [key]: true },
      reps: { [key]: '20' },
      exerciseSetLogs: {}
    };
    draft = reconcileRepsTotalEdit(draft, key, exercise, 30);
    expect(String(draft.reps[key])).toBe('30');

    await repo.saveRawWorkoutRow(STORAGE, draft);
    const row = await repo.loadRawWorkoutRow(STORAGE);
    expect(String(row.reps[key])).toBe('30');

    // Fenêtre skipReact : persisté React encore à 20, pont = payload
    const view = resolveSessionViewData({
      dirty: { exercises: false, stretches: false },
      draft: null,
      persisted: { reps: { [key]: '20' }, checkedExercises: { [key]: true } },
      lastConfirmed: row
    });
    expect(String(view.reps[key])).toBe('30');
  });

  it('chronologie vidéo : séries puis total puis save → IDB 30', async () => {
    let draft = {
      id: STORAGE,
      checkedExercises: { [key]: true },
      reps: { [key]: '20' },
      exerciseSetLogs: {}
    };
    draft = applyExerciseSetLog(
      draft,
      key,
      [5, 5, 5, 5, 5, 5].map((reps) => ({ reps })),
      {
        inferenceMeta: {
          method: SET_INFERENCE_METHOD.MANUAL,
          confidence: 1,
          actualTotal: 30,
          setCount: 6
        }
      }
    );
    expect(String(draft.reps[key])).toBe('30');
    draft = reconcileRepsTotalEdit(draft, key, exercise, 30);

    await repo.saveRawWorkoutRow(STORAGE, draft);
    const row = await repo.loadRawWorkoutRow(STORAGE);
    expect(String(row.reps[key])).toBe('30');
    expect(row.exerciseSetLogs[key].sets).toHaveLength(6);
  });
});
