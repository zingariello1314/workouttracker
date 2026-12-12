import { describe, expect, it } from 'vitest';
import {
  assertMutationAllowed,
  createIsolatedSportMutationHarness
} from './sportMutationGateway';

describe('sportMutationGateway isolé', () => {
  it('refuse si canMutate=false', () => {
    expect(assertMutationAllowed({ canMutate: false }).ok).toBe(false);
  });

  it('persiste une coche sur MemoryWorkoutRepository sans toucher le profil', async () => {
    const h = createIsolatedSportMutationHarness({
      programs: [{ id: 'p1', name: 'Test', active: true }],
      checkedExercises: {},
      reps: {}
    });
    const r = await h.toggleCheck('2026-12-12', '1', true);
    expect(r.ok).toBe(true);
    expect(r.persisted).toBe(true);
    const raw = await h.readRaw();
    expect(raw.checkedExercises['2026-12-12_1']).toBe(true);
  });

  it('brouillon seulement si allowPersist=false', async () => {
    const h = createIsolatedSportMutationHarness({});
    h.setAuth({ canMutate: true, allowPersist: false, reason: 'gate' });
    const r = await h.toggleCheck('2026-12-12', '2', true);
    expect(r.ok).toBe(true);
    expect(r.persisted).toBe(false);
    const raw = await h.readRaw();
    expect(raw.checkedExercises?.['2026-12-12_2']).toBeUndefined();
  });

  it('ops canoniques isolées : reps, poids, GTG, défi, XP unique', async () => {
    const h = createIsolatedSportMutationHarness({});
    await h.setReps('2026-12-12', '10', 12);
    await h.setWeight('2026-12-12', '10', 40);
    await h.gtgAddPass('2026-12-12', 'gtg1', 5);
    await h.challengeTick('ch1', 1);
    const c1 = await h.completeSession('2026-12-12');
    const c2 = await h.completeSession('2026-12-12');
    expect(c1.xpEntries.length).toBe(1);
    expect(c2.xpEntries.length).toBe(1);
    const raw = await h.readRaw();
    expect(raw.reps['2026-12-12_10']).toBe('12');
    expect(raw.weights['2026-12-12_10']).toBe(40);
    expect(raw.gtgData['2026-12-12'].passes).toHaveLength(1);
    expect(raw.challenges.ch1.progress).toBe(1);
  });

  it('refuse mutation manuelle d’un défi automatique', async () => {
    const h = createIsolatedSportMutationHarness({
      challenges: { auto1: { id: 'auto1', progress: 2, auto: true } }
    });
    const r = await h.challengeTick('auto1', 1);
    expect(r.ok).toBe(false);
    expect(r.code).toBe('auto_challenge');
  });
});
