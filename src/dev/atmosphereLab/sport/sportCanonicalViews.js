/**
 * Vues Sport canoniques (séance / défis / GTG) — logique pure hors loaders IDB.
 */
import { buildPlannedExerciseListForDateStr } from '../../../utils/programCompletionBonus.js';
import {
  normalizeGtgData,
  buildGtgDayPlan,
  getGtgExerciseLabel
} from '../../../services/endurance/gtgService.js';
import { computeGtgQuotaCompletion } from '../../../utils/calendarGtgCompletion.js';
import { parseSeriesToTypedSets } from '../formatAtmospherePrescription.js';
import { ymd } from './sportCalendarBuild.js';

function parseSeriesToSets(seriesText, repsStored) {
  return parseSeriesToTypedSets(seriesText, repsStored);
}

/**
 * Séance du jour depuis l'agrégat workout canonique (lecture).
 * Mutations live non exposées ici — brouillon Atmosphere uniquement.
 */
export function buildCanonicalTodaySession(workoutData, dateStr = ymd(new Date())) {
  const data = workoutData || {};
  const programs = Array.isArray(data.programs) ? data.programs : [];
  const activeProgram =
    programs.find((p) => p?.active || p?.isActive) ||
    programs.find((p) => p?.status === 'active') ||
    programs[0] ||
    null;

  const planned = buildPlannedExerciseListForDateStr(dateStr, data, {
    programs,
    activeProgram,
    alignWithCalendar: Boolean(activeProgram),
    getExerciseNameById: (id) => data.exerciseDisplayNames?.[String(id)] || null
  });

  const checked = data.checkedExercises || {};
  const reps = data.reps || {};
  const dv = data.dailyVariations?.[dateStr];
  const exceptional = Array.isArray(dv?.additionalExercises) ? dv.additionalExercises : [];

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
      weight: null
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
    status: done === 0 ? 'planned' : done >= exercises.length && exercises.length ? 'done' : 'partial',
    progress: { done, total: exercises.length },
    exercises,
    source: 'canonical-readonly',
    restDay: exercises.length === 0
  };
}

/**
 * Défis endurance canoniques → modèle widget Atmosphere.
 */
export function buildCanonicalChallenges(workoutData, dateStr = ymd(new Date())) {
  const list = Array.isArray(workoutData?.enduranceData?.challenges)
    ? workoutData.enduranceData.challenges
    : [];
  const now = new Date();
  return list
    .map((c) => {
      const type = c.type || 'unknown';
      let status = c.status || 'active';
      if (type === 'recurrent') {
        status = c.lastCompletedDate === dateStr ? 'completed' : 'active';
      } else if (status === 'active') {
        if (type === 'ponctuel' && c.targetDate && new Date(c.targetDate) < now) status = 'expired';
        if (type === 'periode' && c.endDate && new Date(c.endDate) < now) status = 'expired';
      }
      const target =
        Number(c.targetValue) ||
        Number(c.target) ||
        Number(c.quota) ||
        Number(c.weeklyTarget) ||
        1;
      const progress =
        Number(c.progress) ||
        Number(c.currentValue) ||
        (status === 'completed' ? target : 0);
      return {
        id: String(c.id),
        title: c.name || c.title || c.label || `Défi ${c.id}`,
        mode: type === 'recurrent' || type === 'pushups_cumul' || type === 'periode' || type === 'ponctuel'
          ? 'auto'
          : c.mode === 'manual'
            ? 'manual'
            : 'auto',
        type,
        activityType: c.activityType || null,
        unit: c.unit || c.metric || '',
        target,
        progress,
        status: status === 'completed' ? 'completed' : status === 'active' ? 'active' : status,
        source: 'canonical-readonly'
      };
    })
    .filter((c) => c.status === 'active' || c.status === 'completed');
}

/**
 * GTG du jour depuis enduranceData.gtg canonique.
 */
export function buildCanonicalGtg(workoutData, dateStr = ymd(new Date())) {
  const raw = workoutData?.enduranceData?.gtg;
  if (!raw) {
    return { date: dateStr, exercises: [], source: 'unavailable' };
  }
  const gtg = normalizeGtgData(raw);
  const ctx = { workoutData, repsInWorkout: true };
  const plan = buildGtgDayPlan(gtg, dateStr, ctx);
  const selected = gtg.config?.selectedIds || [];
  const byEx = new Map();

  selected.forEach((id) => {
    byEx.set(id, {
      id,
      label: getGtgExerciseLabel(id, gtg.config, ctx),
      plannedSlots: 0,
      doneSlots: 0,
      plannedReps: 0,
      doneReps: 0,
      unit: 'reps',
      nextWindow: null
    });
  });

  (plan?.slots || []).forEach((slot) => {
    (slot.items || []).forEach((item) => {
      const id = item.exerciseId;
      if (!id) return;
      if (!byEx.has(id)) {
        byEx.set(id, {
          id,
          label: getGtgExerciseLabel(id, gtg.config, ctx),
          plannedSlots: 0,
          doneSlots: 0,
          plannedReps: 0,
          doneReps: 0,
          unit: 'reps',
          nextWindow: null
        });
      }
      const row = byEx.get(id);
      if (!slot.adHoc) row.plannedSlots += 1;
      const reps = Number(item.reps) || 0;
      if (!slot.adHoc) row.plannedReps += reps;
      if (item.done || item.completed) {
        row.doneSlots += 1;
        row.doneReps += reps;
      }
      if (!row.nextWindow && slot.time && !item.done) {
        row.nextWindow = slot.time;
      }
    });
  });

  const quota = computeGtgQuotaCompletion(plan);
  return {
    date: dateStr,
    exercises: [...byEx.values()],
    quota,
    source: 'canonical-readonly'
  };
}
