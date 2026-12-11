/**
 * Contrats AF3.1 — persistOnly vs enregistrement réponses.
 * Teste la logique de patch sans monter tout WorkoutContext.
 */
import { describe, expect, it } from 'vitest';
import {
  PREFERENCE_KINDS,
  emptySessionFeedbackMemory,
  setQuestionPreference
} from '../../utils/sessionFeedbackMemory.js';

/**
 * Miroir du branchement persistOnly dans saveSessionFeedback
 * (évite de créer sessionFeedbacks[date] pour une pref seule).
 */
function applyPersistOnlyPatch(current, payload) {
  if (payload.persistOnly !== true) {
    throw new Error('expected persistOnly');
  }
  const nextMemory =
    payload.sessionFeedbackMemoryDraft !== undefined
      ? payload.sessionFeedbackMemoryDraft
      : current?.sessionFeedbackMemory;
  return {
    ...current,
    ...(nextMemory !== undefined ? { sessionFeedbackMemory: nextMemory } : {})
  };
}

describe('saveSessionFeedback persistOnly — contrat', () => {
  it('persiste la préférence sans créer ni altérer sessionFeedbacks', () => {
    const existingAnswers = {
      '2026-12-01': {
        date: '2026-12-01',
        answers: { effort: { state: 'answered', value: 8 } },
        completionState: 'recorded'
      }
    };
    const current = {
      reps: { '2026-12-01_1': '10' },
      sessionFeedbacks: existingAnswers,
      sessionFeedbackMemory: emptySessionFeedbackMemory()
    };

    let mem = current.sessionFeedbackMemory;
    mem = setQuestionPreference(mem, 'effort_demand_reason', {
      kind: PREFERENCE_KINDS.AUTO_DISABLE,
      enabled: true,
      reason: 'user_explicit'
    }).memory;

    const next = applyPersistOnlyPatch(current, {
      persistOnly: true,
      sessionFeedbackMemoryDraft: mem,
      // brouillon réponses — ne doit PAS être dans le patch
      catalogDraft: { effort: { state: 'answered', value: 9 } },
      useCatalogCommit: false
    });

    expect(next.sessionFeedbacks).toEqual(existingAnswers);
    expect(next.sessionFeedbacks['2026-12-10']).toBeUndefined();
    expect(next.reps['2026-12-01_1']).toBe('10');
    expect(next.sessionFeedbackMemory.preferences.effort_demand_reason.kind).toBe(
      PREFERENCE_KINDS.AUTO_DISABLE
    );
  });

  it('ne matérialise pas une note brouillon absente de sessionFeedbacks', () => {
    const current = {
      sessionFeedbacks: {},
      sessionFeedbackMemory: emptySessionFeedbackMemory()
    };
    const mem = setQuestionPreference(current.sessionFeedbackMemory, 'x', {
      kind: PREFERENCE_KINDS.AUTO_DISABLE
    }).memory;
    const next = applyPersistOnlyPatch(current, {
      persistOnly: true,
      sessionFeedbackMemoryDraft: mem
    });
    expect(Object.keys(next.sessionFeedbacks)).toHaveLength(0);
    expect(next.sessionFeedbackMemory.preferences.x).toBeTruthy();
  });
});
