import { describe, expect, it } from 'vitest';
import { makeAnswer } from '../sessionFeedbackCatalog.js';
import {
  assessmentMapKey,
  commitExerciseAssessments,
  exerciseAssessmentsFromStored,
  exerciseAssessmentsBlockFromStored,
  mergeExerciseAssessmentItems
} from '../sessionFeedbackExerciseAssessments.js';
import { reconcileSessionFeedbackEntry } from '../sessionFeedbackSchema.js';
import { mergeWorkoutMapFields } from '../../components/tabs/SettingsTab/utils/sportExportBundle.js';

const cell = (state, value = null) => makeAnswer(state, value);

describe('AF1 gate — occurrences multiples', () => {
  it('sépare deux occurrences via storageKey sans inventer d’agrégat trompeur', () => {
    const k1 = assessmentMapKey({
      exerciseId: 'pullups',
      storageKey: '2026-12-09_pullups_am'
    });
    const k2 = assessmentMapKey({
      exerciseId: 'pullups',
      storageKey: '2026-12-09_pullups_pm'
    });
    expect(k1).not.toBe(k2);

    const stored = commitExerciseAssessments(
      null,
      {
        items: {
          [k1]: {
            exerciseId: 'pullups',
            storageKey: '2026-12-09_pullups_am',
            dimensions: { execution_quality: cell('answered', 4) }
          },
          [k2]: {
            exerciseId: 'pullups',
            storageKey: '2026-12-09_pullups_pm',
            dimensions: { execution_quality: cell('answered', 9) }
          }
        }
      },
      {
        now: '2026-12-09T18:00:00.000Z',
        context: { allowedExerciseIds: ['pullups'] }
      }
    );
    const view = exerciseAssessmentsFromStored(stored.stored);
    expect(view.items[k1].dimensions.execution_quality.value).toBe(4);
    expect(view.items[k2].dimensions.execution_quality.value).toBe(9);
  });

  it('agrège à l’échelle exercice/jour si aucune identité d’occurrence', () => {
    expect(assessmentMapKey({ exerciseId: 'dips' })).toBe('dips');
  });
});

describe('AF1 gate — suppression et anti-résurrection sync', () => {
  it('conserve un tombstone après clear explicite', () => {
    const created = commitExerciseAssessments(
      null,
      {
        items: {
          pullups: {
            exerciseId: 'pullups',
            dimensions: { execution_quality: cell('answered', 6) }
          }
        }
      },
      { now: '2026-12-09T10:00:00.000Z', context: { allowedExerciseIds: ['pullups'] } }
    );
    const cleared = commitExerciseAssessments(
      created.stored,
      {
        items: {
          pullups: {
            exerciseId: 'pullups',
            clear: true,
            dimensions: {}
          }
        }
      },
      { now: '2026-12-09T12:00:00.000Z', context: { allowedExerciseIds: ['pullups'] } }
    );
    const block = exerciseAssessmentsBlockFromStored(cleared.stored);
    expect(block.items.pullups.cleared).toBe(true);
    expect(exerciseAssessmentsFromStored(cleared.stored).items.pullups).toBeUndefined();
  });

  it('empêche une copie distante plus ancienne de ressusciter l’évaluation', () => {
    const local = {
      date: '2026-12-09',
      updatedAt: '2026-12-09T12:00:00.000Z',
      answers: { experience: cell('answered', 7) },
      exerciseAssessments: {
        schemaVersion: 1,
        updatedAt: '2026-12-09T12:00:00.000Z',
        items: {
          pullups: {
            exerciseId: 'pullups',
            cleared: true,
            clearedAt: '2026-12-09T12:00:00.000Z',
            updatedAt: '2026-12-09T12:00:00.000Z'
          }
        }
      }
    };
    const remoteOlder = {
      date: '2026-12-09',
      updatedAt: '2026-12-09T10:00:00.000Z',
      answers: { experience: cell('answered', 7) },
      exerciseAssessments: {
        schemaVersion: 1,
        updatedAt: '2026-12-09T10:00:00.000Z',
        items: {
          pullups: {
            exerciseId: 'pullups',
            dimensions: { execution_quality: cell('answered', 8) },
            updatedAt: '2026-12-09T10:00:00.000Z'
          }
        }
      }
    };
    const merged = reconcileSessionFeedbackEntry(local, remoteOlder);
    expect(merged.exerciseAssessments.items.pullups.cleared).toBe(true);
    expect(exerciseAssessmentsFromStored(merged).items.pullups).toBeUndefined();
  });

  it('mergeExerciseAssessmentItems privilégie le tombstone plus récent', () => {
    const out = mergeExerciseAssessmentItems(
      {
        a: {
          exerciseId: 'a',
          cleared: true,
          clearedAt: '2026-12-09T15:00:00.000Z',
          updatedAt: '2026-12-09T15:00:00.000Z'
        }
      },
      {
        a: {
          exerciseId: 'a',
          dimensions: { execution_quality: cell('answered', 5) },
          updatedAt: '2026-12-09T14:00:00.000Z'
        }
      }
    );
    expect(out.a.cleared).toBe(true);
  });
});

describe('AF1 gate — export/import map merge', () => {
  it('préserve exerciseAssessments dans sessionFeedbacks via mergeWorkoutMapFields', () => {
    const backup = { sessionFeedbacks: {} };
    const imported = {
      sessionFeedbacks: {
        '2026-12-09': {
          date: '2026-12-09',
          answers: {
            execution_quality: cell('answered', 8),
            personal_rating: cell('answered', 7)
          },
          exerciseAssessments: {
            schemaVersion: 1,
            items: {
              dips: {
                exerciseId: 'dips',
                dimensions: { execution_quality: cell('answered', 9) },
                updatedAt: '2026-12-09T18:00:00.000Z'
              }
            }
          }
        }
      }
    };
    const merged = mergeWorkoutMapFields(backup, imported);
    const fb = merged.sessionFeedbacks['2026-12-09'];
    expect(fb.answers.personal_rating.value).toBe(7);
    expect(fb.exerciseAssessments.items.dips.dimensions.execution_quality.value).toBe(9);
  });
});
