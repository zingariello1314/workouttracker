/**
 * Lecture des données sportives canoniques (IndexedDB Momentum).
 * Pas de deuxième base — même gateway que WorkoutContext.
 * Mutations live : non exposées ici tant que les portes A3.2 ne sont pas franchies.
 */

import { createWorkoutRepository } from '../../services/workout/createWorkoutRepository.js';
import { withEphemeralWorkoutDb, WORKOUT_STORE_NAME } from '../../services/workout/workoutDbGateway.js';
import { buildCalendarDayAllStripes } from '../../utils/calendarDayAllStripes.js';
import { calculateIntensityLevel } from '../../utils/calendarUtils.js';
import { CALENDAR_PHYSICAL_ACTIVITY_COLOR } from '../../utils/calendarPhysicalActivityStripes.js';
import { buildPlannedExerciseListForDateStr } from '../../utils/programCompletionBonus.js';
import {
  normalizeGtgData,
  buildGtgDayPlan,
  getGtgExerciseLabel
} from '../../services/endurance/gtgService.js';
import { computeGtgQuotaCompletion } from '../../utils/calendarGtgCompletion.js';

export { CALENDAR_PHYSICAL_ACTIVITY_COLOR };

/** Couleurs d'intensité alignées sur CalendarHeatmap.getIntensityColor */
export const SPORT_INTENSITY_COLORS = {
  4: { bg: '#7f1d1d', border: 'rgba(185,28,28,0.9)', label: 'Extrême' },
  3: { bg: '#ea580c', border: 'rgba(249,115,22,0.9)', label: 'Intense' },
  2: { bg: '#eab308', border: 'rgba(202,138,4,0.85)', label: 'Modéré' },
  1: { bg: '#a7f3d0', border: 'rgba(16,185,129,0.7)', label: 'Léger' },
  0: { bg: '#000000', border: 'rgba(59,130,246,0.55)', label: 'Repos / vide' }
};

async function listWorkoutScopeKeys() {
  try {
    return await withEphemeralWorkoutDb(
      (db) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction([WORKOUT_STORE_NAME], 'readonly');
          const req = tx.objectStore(WORKOUT_STORE_NAME).getAllKeys();
          req.onsuccess = () => resolve((req.result || []).map(String));
          req.onerror = () => reject(req.error);
        })
    );
  } catch {
    return [];
  }
}

function pickScopeKey(keys) {
  if (!keys?.length) return null;
  if (keys.includes('main')) return 'main';
  const user = keys.find((k) => k.startsWith('user-'));
  if (user) return user;
  if (keys.includes('anonymous')) return 'anonymous';
  return keys[0];
}

/**
 * Charge l'agrégat workout canonique en lecture seule.
 * @returns {Promise<{ mode: string, scopeKey: string|null, data: object|null, error?: string }>}
 */
export async function loadCanonicalSportData() {
  const keys = await listWorkoutScopeKeys();
  const scopeKey = pickScopeKey(keys);
  if (!scopeKey) {
    return { mode: 'unavailable', scopeKey: null, data: null, error: 'no_workout_row' };
  }
  try {
    const repo = createWorkoutRepository('local');
    const data = await repo.loadAggregate(scopeKey);
    if (!data) {
      return { mode: 'empty', scopeKey, data: null, error: 'empty_aggregate' };
    }
    return { mode: 'canonical-readonly', scopeKey, data, error: null };
  } catch (err) {
    return {
      mode: 'error',
      scopeKey,
      data: null,
      error: err?.message || 'load_failed'
    };
  }
}

function repsForDate(data, dateStr) {
  const checked = data?.checkedExercises || {};
  const reps = data?.reps || {};
  let total = 0;
  let exercises = 0;
  for (const [key, val] of Object.entries(checked)) {
    if (val !== true) continue;
    if (!key.startsWith(`${dateStr}_`)) continue;
    if (key.includes('_complementary_')) continue;
    exercises += 1;
    const r = parseInt(reps[key] || '0', 10);
    if (Number.isFinite(r)) total += r;
  }
  return { reps: total, exercises };
}

function buildDynamicThresholds(dayRepTotals) {
  const positive = dayRepTotals.filter((n) => n > 0).sort((a, b) => a - b);
  if (!positive.length) return [0, 30, 60, 100, 160];
  const min = positive[0];
  const max = positive[positive.length - 1];
  const range = Math.max(1, max - min);
  return [0, min, min + range * 0.33, min + range * 0.66, max];
}

function ymd(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function buildMonthGrid(year, monthIndex, intensityByDate) {
  const first = new Date(year, monthIndex, 1);
  const startPad = (first.getDay() + 6) % 7; // lundi = 0
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startPad; i += 1) cells.push({ type: 'pad', key: `p-${i}` });
  const today = ymd(new Date());
  for (let d = 1; d <= daysInMonth; d += 1) {
    const date = new Date(year, monthIndex, d);
    const dateStr = ymd(date);
    const inten = intensityByDate.get(dateStr) || {
      level: 0,
      reps: 0,
      exercises: 0,
      stripes: [],
      status: 'none'
    };
    cells.push({
      type: 'day',
      key: dateStr,
      dateStr,
      dayNum: d,
      isToday: dateStr === today,
      isFuture: dateStr > today,
      intensity: inten
    });
  }
  return cells;
}

/**
 * Construit 1–3 mois civils avec intensité + traits orange canoniques.
 */
export function buildSportCalendarMonths(workoutData, { monthCount = 1, anchor = new Date() } = {}) {
  const data = workoutData || {};
  const checked = data.checkedExercises || {};
  const dateSet = new Set();
  for (const key of Object.keys(checked)) {
    if (checked[key] !== true) continue;
    const ds = key.slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(ds)) dateSet.add(ds);
  }

  const anchorDate = anchor instanceof Date ? anchor : new Date(anchor);
  const months = [];
  for (let i = monthCount - 1; i >= 0; i -= 1) {
    const d = new Date(anchorDate.getFullYear(), anchorDate.getMonth() - i, 1);
    months.push({ year: d.getFullYear(), monthIndex: d.getMonth() });
  }

  // Totaux reps sur la fenêtre pour seuils dynamiques (comme Sport)
  const windowDates = [];
  for (const m of months) {
    const dim = new Date(m.year, m.monthIndex + 1, 0).getDate();
    for (let day = 1; day <= dim; day += 1) {
      windowDates.push(ymd(new Date(m.year, m.monthIndex, day)));
    }
  }
  const dayReps = windowDates.map((ds) => repsForDate(data, ds).reps);
  const thresholds = buildDynamicThresholds(dayReps);

  const intensityByDate = new Map();
  for (const dateStr of windowDates) {
    const { reps, exercises } = repsForDate(data, dateStr);
    const level = calculateIntensityLevel(reps, thresholds);
    const stripes = buildCalendarDayAllStripes({
      garminData: null,
      workoutData: data,
      dateStr,
      manualSteps: 0,
      intensity: { level, reps },
      programs: [],
      nutritionMeals: null
    });
    intensityByDate.set(dateStr, {
      level,
      reps,
      exercises,
      stripes,
      status: level > 0 ? 'done' : dateStr > ymd(new Date()) ? 'future' : 'none',
      sessionCount: exercises > 0 ? 1 : 0
    });
  }

  return months.map((m) => {
    const cells = buildMonthGrid(m.year, m.monthIndex, intensityByDate);
    const monthDays = cells.filter((c) => c.type === 'day' && !c.isFuture);
    const sessions = monthDays.filter((c) => (c.intensity?.level || 0) > 0).length;
    const totalReps = monthDays.reduce((a, c) => a + (c.intensity?.reps || 0), 0);
    const name = new Date(m.year, m.monthIndex, 1).toLocaleDateString('fr-FR', {
      month: 'long',
      year: 'numeric'
    });
    return {
      ...m,
      name,
      cells,
      stats: { sessions, totalReps, activeDays: sessions }
    };
  });
}

export function sportCellStyle(intensity, isToday = false) {
  const level = Math.max(0, Math.min(4, intensity?.level || 0));
  const c = SPORT_INTENSITY_COLORS[level];
  return {
    backgroundColor: c.bg,
    border: `1px solid ${c.border}`,
    boxShadow: isToday ? '0 0 0 2px rgba(252,211,77,0.95)' : undefined,
    color: level >= 1 ? '#000' : 'rgba(186,230,253,0.9)'
  };
}

function parseSeriesToSets(seriesText, repsStored) {
  const raw = String(seriesText || '').trim();
  const sets = [];
  const m = raw.match(/(\d+)\s*[x×]\s*(\d+(?:\s*-\s*\d+)?)/i);
  if (m) {
    const n = Math.min(12, parseInt(m[1], 10) || 1);
    const repsPart = m[2].replace(/\s/g, '');
    const reps = parseInt(repsPart, 10) || 0;
    for (let i = 0; i < n; i += 1) {
      sets.push({ reps, unit: '', weight: null, done: false });
    }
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

/**
 * Bundle sport Atmosphere : canonique si IDB dispo, sinon null (caller fallback fixture).
 */
export async function loadAtmosphereSportBundle(dateStr = ymd(new Date())) {
  const loaded = await loadCanonicalSportData();
  if (loaded.mode !== 'canonical-readonly' || !loaded.data) {
    return {
      ...loaded,
      session: null,
      challenges: null,
      gtg: null,
      auth: { canMutate: false, allowPersist: false, reason: loaded.mode }
    };
  }
  return {
    ...loaded,
    session: buildCanonicalTodaySession(loaded.data, dateStr),
    challenges: buildCanonicalChallenges(loaded.data, dateStr),
    gtg: buildCanonicalGtg(loaded.data, dateStr),
    auth: {
      canMutate: false,
      allowPersist: false,
      reason: 'canonical-readonly-until-mutation-gate'
    }
  };
}
