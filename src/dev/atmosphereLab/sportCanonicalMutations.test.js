import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  assertIsolatedScope,
  createIsolatedIdbSportMutationHarness,
  DEFAULT_ISOLATED_IDB_SCOPE
} from './sportCanonicalMutations.js';

describe('sportCanonicalMutations IDB isolé (MUT-01)', () => {
  beforeEach(async () => {
    indexedDB.deleteDatabase('WorkoutTrackerDB');
    indexedDB.deleteDatabase('WorkoutTrackerContextDB');
    await new Promise((r) => setTimeout(r, 20));
  });

  it('refuse les scopes non isolés', () => {
    expect(assertIsolatedScope('main').ok).toBe(false);
    expect(assertIsolatedScope('atm-iso-r017').ok).toBe(true);
  });

  it('persiste coche + reps via LocalWorkoutRepository', async () => {
    const h = createIsolatedIdbSportMutationHarness({
      scopeKey: DEFAULT_ISOLATED_IDB_SCOPE,
      seed: { prescriptions: { '2026-12-12_1': '10' } }
    });
    const r = await h.toggleCheck('2026-12-12', '1', true);
    expect(r.ok).toBe(true);
    expect(r.persisted).toBe(true);
    expect(r.repository).toBe('LocalWorkoutRepository');
    const raw = await h.readRaw();
    expect(raw.checkedExercises['2026-12-12_1']).toBe(true);
    expect(raw.reps['2026-12-12_1']).toBe('10');

    await h.setWeight('2026-12-12', '1', 40);
    await h.addExceptional('2026-12-12', { name: 'Face pull', repsPerSeries: [12, 12] });
    const after = await h.readRaw();
    expect(after.exerciseWeights['2026-12-12_1']).toBe('40');
    expect(after.dailyVariations['2026-12-12'].additionalExercises.length).toBe(1);

    await h.wipeIsolatedScope();
    const wiped = await h.readRaw();
    expect(wiped.checkedExercises['2026-12-12_1']).toBeUndefined();
  });

  it('XP journal local sans double entrée', async () => {
    const h = createIsolatedIdbSportMutationHarness({});
    await h.noteSessionXp('2026-12-12');
    await h.noteSessionXp('2026-12-12');
    expect(h.getXpLog().filter((e) => e.dateStr === '2026-12-12')).toHaveLength(1);
  });
});
