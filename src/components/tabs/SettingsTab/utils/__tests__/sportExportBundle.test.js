import { describe, expect, it } from 'vitest';
import { prepareSportExportBundle } from '../sportExportBundle';

describe('sportExportBundle — cohérence prévu ≠ réalisé', () => {
  it('conserve 40 reps réalisées dans reps, set logs et dailyJournal export', () => {
    const key = '2026-11-29_805924395';
    const workoutData = {
      checkedExercises: { [key]: true },
      reps: { [key]: 40 },
      exerciseSetLogs: {
        [key]: {
          sets: [{ reps: 10 }, { reps: 10 }, { reps: 10 }, { reps: 10 }]
        }
      },
      programs: [
        {
          id: 'p1',
          schedule: {
            sunday: {
              exercises: [
                {
                  id: 'dup_1790801445520_6f4r6su',
                  storageId: '805924395',
                  name: 'Bent-Arm Lateral Dumbbell Raise',
                  series: '4x15'
                }
              ]
            }
          }
        }
      ],
      activeProgram: null
    };

    const bundle = prepareSportExportBundle({ workoutData, programContext: null, userProfile: null });
    const day = bundle.sportExport.dailyJournal['2026-11-29'];
    expect(day).toBeTruthy();
    expect(day.exercises).toHaveLength(1);
    expect(day.exercises[0].reps).toBe(40);
    expect(day.exercises[0].name).toBe('Bent-Arm Lateral Dumbbell Raise');

    const sets = bundle.data.exerciseSetLogs[key].sets || [];
    const sum = sets.reduce((s, row) => s + (Number(row.reps) || 0), 0);
    expect(sum).toBe(40);
    expect(sum).not.toBe(60);
  });
});

