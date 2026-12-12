/**
 * Discriminant : après save force + clear draft, la vue ne doit pas retomber
 * sur l’ancien `persisted` React tant que setData n’a pas rattrapé.
 */
import { describe, expect, it } from 'vitest';
import {
  exerciseIdFromStorageKey,
  resolveSessionViewData,
  sessionRealizationFingerprint,
  shouldClearPersistBridge
} from '../sessionViewResolve.js';

describe('resolveSessionViewData — pont post-save', () => {
  const key = '2026-12-11_pullups_pronation';
  const persistedOld = {
    reps: { [key]: '20' },
    checkedExercises: { [key]: true },
    exerciseSetLogs: {}
  };
  const savedPayload = {
    reps: { [key]: '30' },
    checkedExercises: { [key]: true },
    exerciseSetLogs: {
      [key]: {
        sets: [{ reps: 5 }, { reps: 5 }, { reps: 5 }, { reps: 5 }, { reps: 5 }, { reps: 5 }]
      }
    }
  };

  it('BUG HISTORIQUE (sans pont) : clear draft → ancien persisté 20 réaffiché', () => {
    // Comportement AVANT correction : dirty=false, draft=null, lastConfirmed=null
    const view = resolveSessionViewData({
      dirty: { exercises: false, stretches: false },
      draft: null,
      persisted: persistedOld,
      lastConfirmed: null
    });
    expect(String(view.reps[key])).toBe('20');
  });

  it('avec pont lastConfirmed : après save la vue sert 30 avant setData React', () => {
    const view = resolveSessionViewData({
      dirty: { exercises: false, stretches: false },
      draft: null,
      persisted: persistedOld,
      lastConfirmed: savedPayload
    });
    expect(String(view.reps[key])).toBe('30');
    expect(view.exerciseSetLogs[key].sets).toHaveLength(6);
  });

  it('brouillon dirty prime sur lastConfirmed et persisté', () => {
    const draft = {
      reps: { [key]: '30' },
      checkedExercises: { [key]: true }
    };
    const view = resolveSessionViewData({
      dirty: { exercises: true, stretches: false },
      draft,
      persisted: persistedOld,
      lastConfirmed: savedPayload
    });
    expect(view).toBe(draft);
  });

  it('exerciseIdFromStorageKey ignore suffixe semaine', () => {
    expect(exerciseIdFromStorageKey('2026-12-11_703_semaineA')).toBe('703');
    expect(exerciseIdFromStorageKey(key)).toBe('pullups_pronation');
  });

  it('pont : même total 30 mais séries 6×5 vs 5×6 → ne pas clear', () => {
    const day = '2026-12-11';
    const a = {
      reps: { [key]: '30' },
      exerciseSetLogs: {
        [key]: { sets: [5, 5, 5, 5, 5, 5].map((reps) => ({ reps })) }
      }
    };
    const b = {
      reps: { [key]: '30' },
      exerciseSetLogs: {
        [key]: { sets: [6, 6, 6, 6, 6].map((reps) => ({ reps })) }
      }
    };
    expect(sessionRealizationFingerprint(a, day)).not.toBe(sessionRealizationFingerprint(b, day));
    expect(shouldClearPersistBridge(a, b, day)).toBe(false);
    expect(shouldClearPersistBridge(a, a, day)).toBe(true);
  });
});
