import { describe, expect, it } from 'vitest';
import {
  buildTodaySessionFromActiveProgram,
  hydrateActiveProgramFromList
} from './sportProgramResolve';

describe('PROG-01 buildTodaySessionFromActiveProgram', () => {
  it('utilise le programme actif du contexte, pas Cycle 3+1', () => {
    const activeProgram = {
      id: 'prog-live',
      name: 'Programme Live Test',
      status: 'active',
      schedule: {
        vendredi: {
          name: 'Force tirage',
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
    expect(session.programName).toBe('Force tirage');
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

  it('ignore un snapshot calendrier repos vide et lit le schedule live', () => {
    const activeProgram = {
      id: 'prog-live',
      name: 'Programme Cycle 3+1',
      status: 'active',
      schedule: {
        dimanche: {
          name: 'Triceps- Épaules',
          exercises: [
            { id: 'ex-1', name: 'Pompes pseudo-planche', series: '3×10' },
            { id: 'ex-2', name: 'Développé Arnold', series: '4×10' }
          ]
        }
      }
    };
    // 2026-12-13 = dimanche
    const session = buildTodaySessionFromActiveProgram(
      {
        checkedExercises: {},
        reps: {},
        calendarDayPlanSnapshots: {
          '2026-12-13': {
            dateStr: '2026-12-13',
            exercises: [],
            dayKind: 'planned_rest',
            status: 'historical_frozen'
          }
        }
      },
      '2026-12-13',
      { activeProgram, programs: [activeProgram], source: 'WorkoutTrackerContextDB' }
    );
    expect(session.restDay).toBe(false);
    expect(session.programName).toBe('Triceps- Épaules');
    expect(session.exercises.map((e) => e.name)).toEqual([
      'Pompes pseudo-planche',
      'Développé Arnold'
    ]);
  });

  it('hydrate activeProgram depuis programs[] si schedule tronqué', () => {
    const full = {
      id: 'p1',
      name: 'Programme Cycle 3+1',
      schedule: {
        dimanche: {
          name: 'Triceps- Épaules',
          exercises: [{ id: 'a', name: 'Face pull', series: '3×15' }]
        }
      }
    };
    const thin = { id: 'p1', name: 'Programme Cycle 3+1', schedule: {} };
    const hydrated = hydrateActiveProgramFromList(thin, [full]);
    expect(hydrated.schedule.dimanche.exercises).toHaveLength(1);
    const session = buildTodaySessionFromActiveProgram(
      { checkedExercises: {}, reps: {} },
      '2026-12-13',
      { activeProgram: thin, programs: [full], source: 'WorkoutTrackerContextDB' }
    );
    expect(session.exercises.map((e) => e.name)).toEqual(['Face pull']);
  });
});
