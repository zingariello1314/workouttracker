import { describe, expect, it } from 'vitest';
import { buildTodaySessionFromActiveProgram } from './sportProgramResolve';

describe('PROG-01 buildTodaySessionFromActiveProgram', () => {
  it('utilise le programme actif du contexte, pas Cycle 3+1', () => {
    const activeProgram = {
      id: 'prog-live',
      name: 'Programme Live Test',
      status: 'active',
      schedule: {
        vendredi: {
          exercises: [
            { id: 'ex-a', name: 'Tractions lestées', series: '5 × 5' },
            { id: 'ex-b', name: 'Dips', series: '4 × 8' }
          ]
        }
      }
    };
    // 2026-12-11 = vendredi
    const session = buildTodaySessionFromActiveProgram(
      { checkedExercises: {}, reps: {}, dailyVariations: {} },
      '2026-12-11',
      { activeProgram, programs: [activeProgram], source: 'WorkoutTrackerContextDB' }
    );
    expect(session.programName).toBe('Programme Live Test');
    expect(session.source).toBe('active-program');
    expect(session.exercises.map((e) => e.name)).toEqual(['Tractions lestées', 'Dips']);
    expect(session.exercises[0].variant).toContain('5');
  });

  it('sans programme actif → pas de fallback Cycle 3+1 silencieux', () => {
    const session = buildTodaySessionFromActiveProgram(
      { checkedExercises: {}, reps: {} },
      '2026-12-11',
      { activeProgram: null, programs: [], source: 'missing' }
    );
    expect(session.programName).not.toBe('Cycle 3+1');
    expect(session.source).toBe('no-active-program');
  });
});
