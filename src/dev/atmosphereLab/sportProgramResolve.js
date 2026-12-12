/**
 * Résolution du programme actif — même source que WorkoutContext
 * (WorkoutTrackerContextDB), pas l'agrégat workouts ni le fallback Cycle 3+1.
 */

import { getContextRow, getLegacyUnscopedContext } from '../../services/workout/workoutContextGateway.js';
import {
  getExerciseSeriesOverrides,
  mergeSeriesIntoProgramExercises
} from '../../utils/dailyVariationSeriesOverrides.js';
import { buildPlannedExerciseListForDateStr } from '../../utils/programCompletionBonus.js';

export {
  ATM_SPORT_CHANNEL,
  publishSportInvalidation,
  subscribeSportInvalidation
} from '../../services/sport/sportInvalidationBus.js';

/**
 * Charge programmes + actif pour un scope Auth.
 */
export async function loadSportProgramContext(scopeKey) {
  if (!scopeKey) {
    return { programs: [], activeProgram: null, weekVariant: 'A', isGymMode: false, source: 'none' };
  }
  let row = await getContextRow(scopeKey).catch(() => null);
  if (!row && scopeKey === 'main') {
    row = await getLegacyUnscopedContext().catch(() => null);
  }
  if (!row) {
    return { programs: [], activeProgram: null, weekVariant: 'A', isGymMode: false, source: 'missing' };
  }
  const programs = Array.isArray(row.programs) ? row.programs : [];
  let activeProgram = row.activeProgram && typeof row.activeProgram === 'object' ? row.activeProgram : null;
  if (!activeProgram && programs.length) {
    activeProgram =
      programs.find((p) => p?.status === 'active' || p?.active || p?.isActive) || null;
  }
  return {
    programs,
    activeProgram,
    weekVariant: row.weekVariant || 'A',
    isGymMode: Boolean(row.isGymMode),
    lastSaved: row.lastSaved || null,
    source: 'WorkoutTrackerContextDB'
  };
}

/**
 * Séance du jour alignée Sport → Aujourd'hui.
 * Ne passe PAS getTodayWorkout (qui renvoie le Cycle 3+1 admin intégré).
 */
export function buildTodaySessionFromActiveProgram(workoutData, dateStr, programCtx = {}) {
  const data = workoutData || {};
  const activeProgram = programCtx.activeProgram || null;
  const programs = Array.isArray(programCtx.programs) ? programCtx.programs : [];

  // Sans programme actif : liste vide (ne jamais retomber sur workoutProgram / Cycle 3+1).
  let planned = activeProgram
    ? buildPlannedExerciseListForDateStr(dateStr, data, {
        programs,
        activeProgram,
        alignWithCalendar: true,
        getExerciseNameById: (id) => data.exerciseDisplayNames?.[String(id)] || null
        // volontairement sans getTodayWorkout → évite Cycle 3+1 admin
      })
    : [];

  const overrides = getExerciseSeriesOverrides(data.dailyVariations, dateStr);
  planned = mergeSeriesIntoProgramExercises(planned, overrides);

  const suppressed = new Set(
    Array.isArray(data.dailyVariations?.[dateStr]?.suppressedExercises)
      ? data.dailyVariations[dateStr].suppressedExercises.map(String)
      : []
  );
  if (suppressed.size) {
    planned = planned.filter((ex) => !suppressed.has(String(ex.id)) && !suppressed.has(String(ex.originalId)));
  }

  const checked = data.checkedExercises || {};
  const reps = data.reps || {};
  const dv = data.dailyVariations?.[dateStr];
  const exceptional = Array.isArray(dv?.additionalExercises) ? dv.additionalExercises : [];

  const parseSeriesToSets = (seriesText, repsStored) => {
    const raw = String(seriesText || '').trim();
    const sets = [];
    const m = raw.match(/(\d+)\s*[x×]\s*(\d+(?:\s*-\s*\d+)?)/i);
    if (m) {
      const n = Math.min(12, parseInt(m[1], 10) || 1);
      const repsPart = m[2].replace(/\s/g, '');
      const r = parseInt(repsPart, 10) || 0;
      for (let i = 0; i < n; i += 1) sets.push({ reps: r, unit: '', weight: null, done: false });
    } else if (raw.match(/(\d+)\s*(sec|min)/i)) {
      const t = raw.match(/(\d+)\s*(sec|min)/i);
      sets.push({ reps: parseInt(t[1], 10), unit: t[2].toLowerCase(), weight: null, done: false });
    } else if (Number.isFinite(Number(repsStored)) && Number(repsStored) > 0) {
      sets.push({ reps: Number(repsStored), unit: '', weight: null, done: false });
    } else if (raw) {
      sets.push({ reps: raw, unit: '', weight: null, done: false });
    } else {
      sets.push({ reps: '—', unit: '', weight: null, done: false });
    }
    return sets;
  };

  const exercises = planned.map((ex) => {
    const key = `${dateStr}_${ex.id}`;
    const keyB = `${dateStr}_${ex.id}_semaineB`;
    const isChecked = checked[key] === true || checked[keyB] === true;
    const storedReps = parseInt(reps[key] || reps[keyB] || '0', 10) || 0;
    const sets = parseSeriesToSets(ex.series, storedReps);
    if (isChecked) sets.forEach((s) => {
      s.done = true;
    });
    return {
      id: String(ex.id),
      name: ex.name || `Exercice ${ex.id}`,
      variant: ex.series || ex.type || '',
      checked: isChecked,
      autofill: !isChecked && storedReps === 0 && Boolean(ex.series),
      exceptional: false,
      storageKey: key,
      sets,
      weight: null,
      programId: ex.programId || activeProgram?.id || null
    };
  });

  exceptional.forEach((ex) => {
    exercises.push({
      id: String(ex.id),
      name: ex.name || 'Exceptionnel',
      variant: ex.type === 'duration' ? `${ex.duration || 0}s` : `${ex.series || 0} séries`,
      checked: Boolean(ex.completed),
      autofill: false,
      exceptional: true,
      storageKey: null,
      sets:
        ex.type === 'duration'
          ? [{ reps: ex.duration || 0, unit: 'sec', weight: null, done: Boolean(ex.completed) }]
          : (ex.repsPerSeries || []).map((r) => ({
              reps: r,
              unit: '',
              weight: null,
              done: Boolean(ex.completed)
            })),
      weight: null
    });
  });

  const done = exercises.filter((e) => e.checked).length;
  const programName =
    activeProgram?.name ||
    planned[0]?.programName ||
    (exercises.length ? 'Séance du jour' : 'Repos / hors programme');

  return {
    date: dateStr,
    programName,
    programId: activeProgram?.id || planned[0]?.programId || null,
    programRevision: activeProgram?.updatedAt || activeProgram?.uiEpoch || null,
    status: done === 0 ? 'planned' : done >= exercises.length && exercises.length ? 'done' : 'partial',
    progress: { done, total: exercises.length },
    exercises,
    source: activeProgram ? 'active-program' : 'no-active-program',
    restDay: exercises.length === 0,
    programSource: programCtx.source || null
  };
}

/**
 * PROG-03 — réconciliation prescriptions / brouillon / réalisation.
 * Une MAJ programme actualise les prescriptions sans écraser saisie manuelle
 * ni réalisation historique (status saved / done avec savedAt).
 *
 * Distingue : prescription (programme) · autofill · brouillon local · réalisation.
 */
export function reconcileSessionPrescriptions(prevSession, nextPrescription) {
  if (!nextPrescription) return prevSession || null;
  if (!prevSession) return { ...nextPrescription, reconcile: 'fresh' };

  // Historique réalisé : ne pas réécrire rétroactivement
  if (
    prevSession.date === nextPrescription.date &&
    (prevSession.status === 'saved' || prevSession.status === 'done') &&
    prevSession.savedAt
  ) {
    return {
      ...prevSession,
      programName: nextPrescription.programName,
      programId: nextPrescription.programId,
      programRevision: nextPrescription.programRevision,
      reconcile: 'history-preserved'
    };
  }

  const prevById = new Map((prevSession.exercises || []).map((ex) => [String(ex.id), ex]));
  const merged = (nextPrescription.exercises || []).map((ex) => {
    const prev = prevById.get(String(ex.id));
    if (!prev) return { ...ex, reconcile: 'prescription-new' };

    const prescriptionChanged =
      String(prev.variant || '') !== String(ex.variant || '') ||
      JSON.stringify(prev.sets?.map((s) => s?.reps)) !== JSON.stringify(ex.sets?.map((s) => s?.reps));

    const manuallyEdited =
      prev.manualEdit === true ||
      (Array.isArray(prev.sets) &&
        prev.sets.some(
          (s, i) =>
            s &&
            ex.sets?.[i] &&
            prev.autofill === false &&
            (String(s.reps) !== String(ex.sets[i].reps) || s.weight !== ex.sets[i].weight)
        ));

    // PROG-04 — classification
    // - checked / saved : réalisation → préserver
    // - manualEdit : valeur modifiée manuellement → préserver sets
    // - autofill non touché + prescription changée → recalcul (proposition obsolète)
    // - autofill non touché + prescription identique → conserver proposition
    if (prev.checked) {
      return {
        ...ex,
        checked: true,
        autofill: false,
        sets: prev.sets?.length ? prev.sets : ex.sets,
        weight: prev.weight != null ? prev.weight : ex.weight,
        reconcile: 'realization-preserved'
      };
    }

    if (manuallyEdited) {
      return {
        ...ex,
        checked: false,
        autofill: false,
        sets: prev.sets?.length ? prev.sets : ex.sets,
        weight: prev.weight != null ? prev.weight : ex.weight,
        manualEdit: true,
        reconcile: 'manual-preserved'
      };
    }

    if (prev.autofill && prescriptionChanged) {
      // Proposition obsolète → nouvelle prescription canonique
      return { ...ex, autofill: true, reconcile: 'autofill-recalculated' };
    }

    if (prev.autofill && !prescriptionChanged) {
      return { ...ex, autofill: true, sets: prev.sets?.length ? prev.sets : ex.sets, reconcile: 'autofill-kept' };
    }

    return { ...ex, reconcile: 'prescription-updated' };
  });

  // Exercices exceptionnels locaux non présents dans la prescription
  const nextIds = new Set(merged.map((e) => String(e.id)));
  (prevSession.exercises || []).forEach((ex) => {
    if (ex.exceptional && !nextIds.has(String(ex.id))) {
      merged.push({ ...ex, reconcile: 'exceptional-kept' });
    }
  });

  const done = merged.filter((e) => e.checked).length;
  return {
    ...nextPrescription,
    status:
      prevSession.status === 'draft' || prevSession.status === 'modified'
        ? prevSession.status
        : done === 0
          ? 'planned'
          : done >= merged.length && merged.length
            ? 'partial'
            : 'partial',
    progress: { done, total: merged.length },
    exercises: merged,
    reconcile: 'merged'
  };
}

