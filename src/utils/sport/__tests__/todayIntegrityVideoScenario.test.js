/**
 * Scénario exact 2026-12-11 (vidéo) + chronologie antérieure + total seul.
 * Preuves au niveau contrats L1E/L1F (utils) — sans base personnelle.
 */
import { describe, expect, it } from 'vitest';
import {
  applyExerciseSetLog,
  reconcileRepsTotalEdit,
  classifyRepsSetLogConsistency
} from '../../exerciseSetLogUtils.js';
import { SET_INFERENCE_METHOD } from '../exerciseSetInference.js';
import { resolveSessionViewData } from '../../../context/WorkoutContext/hooks/sessionViewResolve.js';

const DATE = '2026-12-11';
const PRONATION = {
  id: 'tractions_pronation',
  name: 'Tractions pronation',
  series: '4×5'
};
const SUPINATION = {
  id: 'tractions_supination',
  name: 'Tractions supination',
  series: '3×5'
};
const HYPER = {
  id: 'hyperextension',
  name: 'Hyperextension',
  series: '4×12'
};

const keyProno = `${DATE}_${PRONATION.id}`;
const keySupi = `${DATE}_${SUPINATION.id}`;
const keyHyper = `${DATE}_${HYPER.id}`;

function withAutofill(data, key, reps) {
  return {
    ...data,
    checkedExercises: { ...(data.checkedExercises || {}), [key]: true },
    reps: { ...(data.reps || {}), [key]: String(reps) }
  };
}

function applyManualSets(data, key, repsList) {
  return applyExerciseSetLog(
    data,
    key,
    repsList.map((reps) => ({ reps })),
    {
      inferenceMeta: {
        method: SET_INFERENCE_METHOD.MANUAL,
        confidence: 1,
        actualTotal: repsList.reduce((a, b) => a + b, 0),
        setCount: repsList.length
      }
    }
  );
}

describe('Today integrity — scénario vidéo 2026-12-11', () => {
  it('chronologie antérieure : autofill → séries manuelles → total UI désynchro possible puis sync draft', () => {
    let data = { reps: {}, checkedExercises: {}, exerciseSetLogs: {} };
    // Coche / autofill (mémoire weekday) — valeurs vidéo
    data = withAutofill(data, keyProno, 20);
    data = withAutofill(data, keySupi, 19);
    data = withAutofill(data, keyHyper, 48);

    // AVANT la vidéo : utilisateur renseigne les séries détaillées
    data = applyManualSets(data, keyProno, [5, 5, 5, 5, 5, 5]);
    data = applyManualSets(data, keySupi, [5, 5, 5, 5]);

    // Contrat L1E : le brouillon total suit la somme
    expect(String(data.reps[keyProno])).toBe('30');
    expect(String(data.reps[keySupi])).toBe('20');
    expect(classifyRepsSetLogConsistency(data, keyProno).status).toBe('ok');
    expect(classifyRepsSetLogConsistency(data, keySupi).status).toBe('ok');
    // Voisin intact
    expect(String(data.reps[keyHyper])).toBe('48');
  });

  it('pendant la vidéo : edit total 20→30 / 19→20 avec séries déjà cohérentes', () => {
    let data = { reps: {}, checkedExercises: {}, exerciseSetLogs: {} };
    data = withAutofill(data, keyProno, 20);
    data = withAutofill(data, keySupi, 19);
    data = applyManualSets(data, keyProno, [5, 5, 5, 5, 5, 5]);
    data = applyManualSets(data, keySupi, [5, 5, 5, 5]);

    // Champ total encore affiché 20/19 (UI stale) → user retape 30/20
    data = reconcileRepsTotalEdit(data, keyProno, PRONATION, 30);
    data = reconcileRepsTotalEdit(data, keySupi, SUPINATION, 20);

    expect(String(data.reps[keyProno])).toBe('30');
    expect(String(data.reps[keySupi])).toBe('20');
    expect(data.exerciseSetLogs[keyProno].sets.map((s) => s.reps)).toEqual([5, 5, 5, 5, 5, 5]);
    expect(data.exerciseSetLogs[keySupi].sets.map((s) => s.reps)).toEqual([5, 5, 5, 5]);
    expect(data.supersededSetDetails?.[keyProno]).toBeUndefined();
  });

  it('chemin total seul (sans séries) : autofill 20 → saisie 30 conservée', () => {
    let data = withAutofill(
      { reps: {}, checkedExercises: {}, exerciseSetLogs: {} },
      keyProno,
      20
    );
    data = reconcileRepsTotalEdit(data, keyProno, PRONATION, 30);
    expect(String(data.reps[keyProno])).toBe('30');
    expect(data.exerciseSetLogs?.[keyProno]).toBeUndefined();
  });

  it('post-save : payload 30 ne doit pas être masqué par persisté React 20', () => {
    const persistedOld = {
      reps: { [keyProno]: '20', [keySupi]: '19', [keyHyper]: '48' },
      checkedExercises: { [keyProno]: true, [keySupi]: true, [keyHyper]: true }
    };
    const payload = {
      reps: { [keyProno]: '30', [keySupi]: '20', [keyHyper]: '48' },
      checkedExercises: { [keyProno]: true, [keySupi]: true, [keyHyper]: true },
      exerciseSetLogs: {
        [keyProno]: {
          sets: [5, 5, 5, 5, 5, 5].map((reps) => ({ reps })),
          inference: { method: SET_INFERENCE_METHOD.MANUAL }
        },
        [keySupi]: {
          sets: [5, 5, 5, 5].map((reps) => ({ reps })),
          inference: { method: SET_INFERENCE_METHOD.MANUAL }
        }
      }
    };

    const withoutBridge = resolveSessionViewData({
      dirty: { exercises: false, stretches: false },
      draft: null,
      persisted: persistedOld,
      lastConfirmed: null
    });
    expect(String(withoutBridge.reps[keyProno])).toBe('20');

    const withBridge = resolveSessionViewData({
      dirty: { exercises: false, stretches: false },
      draft: null,
      persisted: persistedOld,
      lastConfirmed: payload
    });
    expect(String(withBridge.reps[keyProno])).toBe('30');
    expect(String(withBridge.reps[keySupi])).toBe('20');
    expect(String(withBridge.reps[keyHyper])).toBe('48');
  });
});
