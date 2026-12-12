import { describe, expect, it } from 'vitest';
import { reconcileSessionPrescriptions } from './sportProgramResolve.js';

describe('reconcileSessionPrescriptions (PROG-03)', () => {
  const prescription = {
    date: '2026-12-12',
    programName: 'Cycle',
    programId: 'p1',
    programRevision: 'r2',
    status: 'planned',
    exercises: [
      {
        id: 'a',
        name: 'Squat',
        checked: false,
        autofill: true,
        sets: [{ reps: 10, done: false }],
        weight: null
      },
      {
        id: 'b',
        name: 'Curl',
        checked: false,
        autofill: true,
        sets: [{ reps: 12, done: false }],
        weight: null
      }
    ]
  };

  it('préserve une réalisation cochée', () => {
    const draft = {
      ...prescription,
      status: 'modified',
      exercises: [
        {
          id: 'a',
          name: 'Squat',
          checked: true,
          autofill: false,
          sets: [{ reps: 8, done: true, weight: 40 }],
          weight: 40
        }
      ]
    };
    const nextRx = {
      ...prescription,
      programRevision: 'r3',
      exercises: [
        {
          id: 'a',
          name: 'Squat',
          variant: '4x10',
          checked: false,
          autofill: true,
          sets: [{ reps: 10, done: false }],
          weight: null
        },
        {
          id: 'c',
          name: 'Nouveau',
          checked: false,
          autofill: true,
          sets: [{ reps: 6, done: false }],
          weight: null
        }
      ]
    };
    const merged = reconcileSessionPrescriptions(draft, nextRx);
    expect(merged.reconcile).toBe('merged');
    const squat = merged.exercises.find((e) => e.id === 'a');
    expect(squat.checked).toBe(true);
    expect(squat.sets[0].reps).toBe(8);
    expect(squat.reconcile).toBe('realization-preserved');
    expect(merged.exercises.some((e) => e.id === 'c')).toBe(true);
  });

  it('recalcule un autofill obsolète (PROG-04)', () => {
    const draft = {
      ...prescription,
      exercises: [
        {
          id: 'a',
          name: 'Squat',
          variant: '3x8',
          checked: false,
          autofill: true,
          sets: [{ reps: 8, done: false }]
        }
      ]
    };
    const nextRx = {
      ...prescription,
      exercises: [
        {
          id: 'a',
          name: 'Squat',
          variant: '4x10',
          checked: false,
          autofill: true,
          sets: [{ reps: 10, done: false }]
        }
      ]
    };
    const merged = reconcileSessionPrescriptions(draft, nextRx);
    const squat = merged.exercises.find((e) => e.id === 'a');
    expect(squat.reconcile).toBe('autofill-recalculated');
    expect(squat.sets[0].reps).toBe(10);
  });

  it('ne réécrit pas un historique saved', () => {
    const saved = {
      ...prescription,
      status: 'saved',
      savedAt: '2026-12-12T10:00:00.000Z',
      exercises: prescription.exercises.map((e) => ({ ...e, checked: true }))
    };
    const merged = reconcileSessionPrescriptions(saved, {
      ...prescription,
      programRevision: 'r9'
    });
    expect(merged.reconcile).toBe('history-preserved');
    expect(merged.savedAt).toBe(saved.savedAt);
    expect(merged.programRevision).toBe('r9');
  });
});
