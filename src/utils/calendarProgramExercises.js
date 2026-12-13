/**
 * Alignement calendrier ↔ programme actif (même logique IDs / noms que l’onglet Aujourd’hui).
 * Les jours avec perfs / snapshot utilisent l’historique figé, pas le programme live.
 * @module calendarProgramExercises
 */

import { workoutProgram } from '../data/workoutProgram';
import { convertToStableNumericId } from '../context/WorkoutContext/utils';
import { filterExercisesForSessionDate } from './programExerciseScheduling';
import { resolveExercisesForCalendarDate } from './calendarDayPlanSnapshot';

export function makeUniqueNumericId(baseId, usedIds) {
  let candidate = baseId;
  let offset = 1;
  while (usedIds.has(candidate)) {
    candidate = baseId + offset;
    offset += 1;
  }
  usedIds.add(candidate);
  return candidate;
}

/**
 * Mappe les exercices bruts du programme vers le format affiché (IDs stables + originalId).
 */
export function mapProgramExercisesToDisplay(exercises, sessionDateStr = null) {
  let list = Array.isArray(exercises) ? exercises : [];
  if (sessionDateStr) {
    list = filterExercisesForSessionDate(list, sessionDateStr);
  }
  const usedIds = new Set();
  return list.map((ex, index) => {
    const baseId = convertToStableNumericId(ex.id, index);
    const numericId = makeUniqueNumericId(baseId, usedIds);
    return {
      id: numericId,
      name: ex.name,
      series: ex.series,
      type: ex.type || 'standard',
      materiel: ex.materiel || 'poids du corps',
      notes: ex.notes || '',
      rest: ex.rest || 90,
      intensity: ex.intensity || 'moderate',
      originalId: ex.id
    };
  });
}

function rawExercisesForVariant(daySchedule, variantId) {
  if (!daySchedule) return [];
  if (variantId === 'salle_semaineA') {
    return daySchedule.salleVariants?.semaineA?.exercises
      || daySchedule.salleVariants?.semaineA?.exercices
      || [];
  }
  if (variantId === 'salle_semaineB') {
    return daySchedule.salleVariants?.semaineB?.exercises
      || daySchedule.salleVariants?.semaineB?.exercices
      || [];
  }
  return daySchedule.exercises || daySchedule.exercices || [];
}

/**
 * Variantes maison / salle pour la saisie calendrier (IDs alignés sur Aujourd’hui).
 */
export function buildWorkoutVariantsForProgramDay(program, dayName, sessionDateStr = null) {
  if (!program?.schedule?.[dayName]) return [];
  const daySchedule = program.schedule[dayName];

  if (program.availabilitySource === 'quiz' && daySchedule.active === false) {
    const hasExercises =
      Array.isArray(daySchedule.exercises) && daySchedule.exercises.length > 0;
    const et = daySchedule.etirements;
    const hasStretches =
      et &&
      typeof et === 'object' &&
      ['matin', 'midi', 'soir'].some((m) => {
        const slot = et[m];
        return Array.isArray(slot) ? slot.length > 0 : Boolean(slot);
      });
    if (!hasExercises && !hasStretches) {
      return [];
    }
  }

  const variants = [];
  const maisonEx = mapProgramExercisesToDisplay(
    rawExercisesForVariant(daySchedule, 'maison'),
    sessionDateStr
  );
  if (maisonEx.length > 0 || daySchedule.name) {
    variants.push({
      id: 'maison',
      label: 'Maison',
      name: daySchedule.name || program.name || 'Maison',
      exercices: maisonEx
    });
  }

  if (daySchedule.salleVariants?.semaineA) {
    const ex = mapProgramExercisesToDisplay(
      rawExercisesForVariant(daySchedule, 'salle_semaineA'),
      sessionDateStr
    );
    variants.push({
      id: 'salle_semaineA',
      label: 'Salle - Semaine A',
      name: daySchedule.salleVariants.semaineA.name || 'Salle - Semaine A',
      exercices: ex
    });
  }
  if (daySchedule.salleVariants?.semaineB) {
    const ex = mapProgramExercisesToDisplay(
      rawExercisesForVariant(daySchedule, 'salle_semaineB'),
      sessionDateStr
    );
    variants.push({
      id: 'salle_semaineB',
      label: 'Salle - Semaine B',
      name: daySchedule.salleVariants.semaineB.name || 'Salle - Semaine B',
      exercices: ex
    });
  }

  return variants;
}

/** Variantes pour le programme par défaut (admin). */
export function buildDefaultWorkoutVariants(dayName) {
  const dayWorkout = workoutProgram[dayName];
  if (!dayWorkout) return [];

  const variants = [{
    id: 'maison',
    label: 'Maison',
    name: dayWorkout.name || 'Maison',
    exercices: dayWorkout.exercices || []
  }];

  if (dayWorkout.salleVariants?.semaineA) {
    variants.push({
      id: 'salle_semaineA',
      label: 'Salle - Semaine A',
      name: dayWorkout.salleVariants.semaineA.name || 'Salle - Semaine A',
      exercices: dayWorkout.salleVariants.semaineA.exercices || []
    });
  }
  if (dayWorkout.salleVariants?.semaineB) {
    variants.push({
      id: 'salle_semaineB',
      label: 'Salle - Semaine B',
      name: dayWorkout.salleVariants.semaineB.name || 'Salle - Semaine B',
      exercices: dayWorkout.salleVariants.semaineB.exercices || []
    });
  }

  return variants;
}

/**
 * Liste live depuis getTodayWorkout / programme actif (sans historique / snapshot).
 * Aligné Aujourd’hui : maison par défaut, salle A/B si isGymMode.
 */
export function getLivePlannedExercisesForCalendarDate({
  date,
  dayName,
  dateStr,
  getTodayWorkout,
  activeProgram,
  isGymMode = false,
  weekVariant = 'A'
}) {
  const workoutRaw =
    typeof getTodayWorkout === 'function' ? getTodayWorkout(date, Boolean(isGymMode)) : null;
  if (workoutRaw) {
    const list = workoutRaw.exercices || workoutRaw.exercises || [];
    // Ne pas court-circuiter le programme actif avec un stub vide (ex. non-admin sans schedule).
    if (list.length > 0 || !activeProgram?.schedule?.[dayName]) {
      return list.map((ex) => ({
        ...ex,
        originalId: ex.originalId ?? ex.id,
        programName: workoutRaw.name || activeProgram?.name || 'Programme actif',
        programId: activeProgram?.id || 'active',
        sessionName: workoutRaw.name || null
      }));
    }
  }

  if (activeProgram?.schedule?.[dayName]) {
    const daySchedule = activeProgram.schedule[dayName];
    let variantId = 'maison';
    if (isGymMode) {
      variantId =
        weekVariant === 'B' || weekVariant === 'semaineB' ? 'salle_semaineB' : 'salle_semaineA';
    }
    let raw = rawExercisesForVariant(daySchedule, variantId);
    if (!raw.length && variantId !== 'maison') {
      raw = rawExercisesForVariant(daySchedule, 'maison');
      variantId = 'maison';
    }
    const sessionName =
      variantId === 'salle_semaineA'
        ? daySchedule.salleVariants?.semaineA?.name
        : variantId === 'salle_semaineB'
          ? daySchedule.salleVariants?.semaineB?.name
          : daySchedule.name;
    return mapProgramExercisesToDisplay(raw, dateStr).map((ex) => ({
      ...ex,
      programName: activeProgram.name || 'Programme actif',
      programId: activeProgram.id,
      sessionName: sessionName || activeProgram.name || null
    }));
  }

  return [];
}

/**
 * Exercices pour une date : snapshot / reconstruct / live.
 * @returns {object[]} liste affichable
 */
export function getPlannedExercisesForCalendarDate({
  date,
  dayName,
  dateStr,
  getTodayWorkout,
  activeProgram,
  workoutData = null,
  getExerciseNameById = null
}) {
  const live = getLivePlannedExercisesForCalendarDate({
    date,
    dayName,
    dateStr,
    getTodayWorkout,
    activeProgram
  });

  const resolved = resolveExercisesForCalendarDate({
    dateStr,
    workoutData,
    liveExercises: live,
    getExerciseNameById
  });

  return resolved.exercises;
}

/**
 * Variante riche pour persistance lazy (calendrier / détail jour).
 */
export function resolvePlannedExercisesForCalendarDate(opts) {
  const live = getLivePlannedExercisesForCalendarDate(opts);
  return resolveExercisesForCalendarDate({
    dateStr: opts.dateStr,
    workoutData: opts.workoutData,
    liveExercises: live,
    getExerciseNameById: opts.getExerciseNameById
  });
}
