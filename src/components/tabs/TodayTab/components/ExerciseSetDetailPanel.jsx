import React, { useCallback, useState } from 'react';
import { Input } from '../../../ui/Input';
import { inferDefaultSetCount } from '../../../../utils/exerciseLoadVolume';
import {
  applyExerciseSetLog,
  getOrBuildExerciseSetLog
} from '../../../../utils/exerciseSetLogUtils';
import { SET_INFERENCE_METHOD } from '../../../../utils/sport/exerciseSetInference';

/**
 * Saisie détaillée reps + charge par série (écrit exerciseSetLogs).
 * Contrat L1E : le nombre de séries suit la réalisation validée, pas un pad forcé
 * sur la prescription. Autofill = proposition initiale uniquement.
 */
export default function ExerciseSetDetailPanel({
  storageKey,
  exercise,
  getWorkoutData,
  onApply,
  perArm = false,
  onPerArmChange,
  isChecked,
  t
}) {
  const tr = t || ((k, d) => d);
  const [open, setOpen] = useState(false);
  const [draftSets, setDraftSets] = useState([]);

  const prescriptionSetCount = Math.max(1, inferDefaultSetCount(exercise, 0));

  const buildInitialSets = useCallback(() => {
    const data = typeof getWorkoutData === 'function' ? getWorkoutData() : {};
    const log = getOrBuildExerciseSetLog(data, storageKey, exercise);
    const method = log?.inference?.method || null;
    const isManual = method === SET_INFERENCE_METHOD.MANUAL;
    let sets = [...(log?.sets || [])].map((s) => ({
      reps: Math.max(0, Math.floor(Number(s?.reps) || 0)),
      weight: s?.weight != null ? Number(s.weight) : null,
      weightMode: s?.weightMode || (perArm ? 'perHand' : 'total')
    }));

    // Réalisation manuelle : conserver exactement le nombre de séries enregistré.
    if (isManual && sets.length > 0) {
      return sets;
    }

    // Proposition initiale (autofill) : aligner sur la prescription sans écraser
    // une réalisation plus courte déjà présente.
    if (sets.length === 0) {
      const dataReps = Math.max(0, parseInt(String(data?.reps?.[storageKey]), 10) || 0);
      const each =
        prescriptionSetCount > 0 ? Math.floor(dataReps / prescriptionSetCount) : 0;
      sets = Array.from({ length: prescriptionSetCount }, () => ({
        reps: each,
        weight: null,
        weightMode: perArm ? 'perHand' : 'total'
      }));
      if (dataReps > 0 && each * prescriptionSetCount !== dataReps) {
        const rem = dataReps - each * prescriptionSetCount;
        sets[sets.length - 1] = {
          ...sets[sets.length - 1],
          reps: Math.max(0, each + rem)
        };
      }
      return sets;
    }

    // Log non manuel plus court/long que la prescription : ne pas réintroduire
    // de séries fantômes ; laisser l’utilisateur ajouter/supprimer.
    return sets;
  }, [getWorkoutData, storageKey, exercise, perArm, prescriptionSetCount]);

  const openPanel = useCallback(() => {
    setDraftSets(buildInitialSets());
    setOpen(true);
  }, [buildInitialSets]);

  const persist = useCallback(
    (sets) => {
      const data = typeof getWorkoutData === 'function' ? getWorkoutData() : {};
      // Zéros en fin de liste = séries retirées → on ne les conserve pas.
      const cleaned = (sets || []).filter((s) => Math.max(0, Math.floor(Number(s?.reps) || 0)) > 0);
      const next = applyExerciseSetLog(data, storageKey, cleaned.length ? cleaned : sets, {
        perArm,
        inferenceMeta: {
          method: SET_INFERENCE_METHOD.MANUAL,
          confidence: 1,
          plannedTotal: null,
          actualTotal: (cleaned.length ? cleaned : sets || []).reduce(
            (sum, s) => sum + Math.max(0, Math.floor(Number(s?.reps) || 0)),
            0
          ),
          setCount: (cleaned.length ? cleaned : sets || []).length
        }
      });
      onApply?.(next);
    },
    [getWorkoutData, storageKey, perArm, onApply]
  );

  const updateSet = useCallback(
    (idx, field, raw) => {
      setDraftSets((prev) => {
        const next = prev.map((s, i) => {
          if (i !== idx) return s;
          if (field === 'reps') {
            const n = Math.max(0, Math.floor(Number(raw) || 0));
            return { ...s, reps: n };
          }
          if (field === 'weight') {
            const trimmed = String(raw).trim().replace(',', '.');
            const w = trimmed === '' ? null : parseFloat(trimmed);
            return { ...s, weight: Number.isFinite(w) && w > 0 ? w : null };
          }
          return s;
        });
        // Persister hors de l’updater : évite re-entrancy (bump carte) pendant setState.
        queueMicrotask(() => persist(next));
        return next;
      });
    },
    [persist]
  );

  const removeSet = useCallback(
    (idx) => {
      setDraftSets((prev) => {
        let next;
        if (prev.length <= 1) {
          next = [{ reps: 0, weight: prev[0]?.weight ?? null, weightMode: perArm ? 'perHand' : 'total' }];
        } else {
          next = prev.filter((_, i) => i !== idx);
        }
        queueMicrotask(() => persist(next));
        return next;
      });
    },
    [persist, perArm]
  );

  const addSet = useCallback(() => {
    setDraftSets((prev) => {
      const seed = prev[prev.length - 1] || {
        reps: 0,
        weight: null,
        weightMode: perArm ? 'perHand' : 'total'
      };
      const next = [
        ...prev,
        {
          reps: seed.reps || 0,
          weight: seed.weight,
          weightMode: seed.weightMode || (perArm ? 'perHand' : 'total')
        }
      ];
      queueMicrotask(() => persist(next));
      return next;
    });
  }, [persist, perArm]);

  if (!isChecked || !storageKey) return null;

  return (
    <div className="w-full min-w-0">
      {!open ? (
        <button
          type="button"
          data-testid="exercise-set-detail-open"
          onClick={openPanel}
          className="text-left text-xs text-teal-500 hover:text-teal-300 underline w-fit"
        >
          {tr('today.exercises.setDetailOpen', 'Détail par série (reps + charge)')}
        </button>
      ) : (
        <div
          className="flex flex-col gap-2 rounded-md border border-[#0F4C5C]/40 bg-black/40 p-2"
          data-testid="exercise-set-detail-panel"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-teal-400">
              {tr('today.exercises.setDetailTitle', 'Séries détaillées')}
            </span>
            <button
              type="button"
              data-testid="exercise-set-detail-close"
              onClick={() => setOpen(false)}
              className="text-[10px] text-slate-500 hover:text-slate-300 underline"
            >
              {tr('common.close', 'Fermer')}
            </button>
          </div>
          {draftSets.map((set, idx) => (
            <div key={`set-${idx}`} className="flex flex-wrap items-center gap-2">
              <span className="text-teal-700 text-xs font-medium w-6">S{idx + 1}</span>
              <Input
                type="number"
                min={0}
                data-testid={`exercise-set-reps-${idx}`}
                value={set.reps > 0 ? String(set.reps) : ''}
                onChange={(e) => updateSet(idx, 'reps', e.target.value)}
                className="w-14 text-center text-sm bg-black border-[#0F4C5C]/50 text-white"
                size="sm"
                placeholder="reps"
              />
              <Input
                type="text"
                inputMode="decimal"
                value={set.weight != null ? String(set.weight).replace('.', ',') : ''}
                onChange={(e) => updateSet(idx, 'weight', e.target.value)}
                className="w-16 text-center text-sm bg-black border-[#0F4C5C]/50 text-white"
                size="sm"
                placeholder="kg"
              />
              <button
                type="button"
                data-testid={`exercise-set-remove-${idx}`}
                onClick={() => removeSet(idx)}
                className="text-[10px] text-rose-400/90 hover:text-rose-300 underline"
              >
                {tr('today.exercises.removeSet', 'Retirer')}
              </button>
            </div>
          ))}
          <button
            type="button"
            data-testid="exercise-set-add"
            onClick={addSet}
            className="text-[10px] text-teal-500 hover:text-teal-300 underline w-fit"
          >
            {tr('today.exercises.addSet', 'Ajouter une série')}
          </button>
          {typeof onPerArmChange === 'function' && (
            <label className="flex items-center gap-2 text-[11px] text-teal-600 cursor-pointer">
              <input
                type="checkbox"
                checked={perArm}
                onChange={(e) => onPerArmChange(e.target.checked)}
              />
              {tr('today.exercises.weightPerArm', 'Poids par haltère')}
            </label>
          )}
        </div>
      )}
    </div>
  );
}
