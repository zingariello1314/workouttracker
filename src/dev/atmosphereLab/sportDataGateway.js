/**
 * Lecture des données sportives canoniques (IndexedDB Momentum).
 * Pas de deuxième base — même gateway / repository que WorkoutContext.
 * Scope = identité Auth Momentum (pas le scope « le plus riche »).
 * Mutations live : gated par auth.canMutate / allowPersist.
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
import {
  describeAtmosphereOrigin,
  buildPreferredAtmosphereLabUrl,
  siblingLoopbackOrigin
} from './atmosphereOrigin.js';
import {
  SPORT_AVAILABILITY,
  describeIdentityMeta,
  resolveWorkoutScopeKey,
  userFacingSportMessage
} from './sportIdentity.js';
import {
  buildTodaySessionFromActiveProgram,
  loadSportProgramContext
} from './sportProgramResolve.js';
import { computeCalendarDayVisualContext } from '../../utils/calendarDayVisualModel.js';

export { CALENDAR_PHYSICAL_ACTIVITY_COLOR, SPORT_AVAILABILITY };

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

function scoreAggregate(data) {
  if (!data || typeof data !== 'object') return -1;
  const checked = data.checkedExercises || {};
  let n = 0;
  for (const v of Object.values(checked)) {
    if (v === true) n += 1;
  }
  return n;
}

function summarizeHistoryCoverage(data) {
  const checked = data?.checkedExercises || {};
  const dates = [
    ...new Set(
      Object.keys(checked)
        .filter((k) => checked[k] === true)
        .map((k) => k.slice(0, 10))
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    )
  ].sort();
  return {
    checkedTrue: scoreAggregate(data),
    dayCount: dates.length,
    firstDay: dates[0] || null,
    lastDay: dates[dates.length - 1] || null
  };
}

function buildOriginDiag() {
  const origin = describeAtmosphereOrigin();
  return {
    ...origin,
    siblingOrigin: siblingLoopbackOrigin(),
    preferredLabUrl: buildPreferredAtmosphereLabUrl(),
    selectionStrategy: 'auth-identity-scope'
  };
}

/**
 * Charge l'agrégat workout canonique pour le scope d'identité Momentum.
 * @param {{ currentUser?: object|null, isAuthenticated?: boolean, authLoading?: boolean }} [identity]
 */
export async function loadCanonicalSportData(identity = {}) {
  const loadedAt = new Date().toISOString();
  const originDiag = buildOriginDiag();
  const keys = await listWorkoutScopeKeys();
  const scopeKey = resolveWorkoutScopeKey(identity);
  const identityMeta = describeIdentityMeta({ ...identity, scopeKey });

  if (identity.authLoading) {
    return {
      mode: 'loading',
      availability: SPORT_AVAILABILITY.LOADING,
      scopeKey: null,
      data: null,
      error: null,
      loadedAt,
      keysTried: keys,
      identity: identityMeta,
      origin: originDiag,
      userMessage: null
    };
  }

  if (!scopeKey) {
    const error = keys.length ? 'auth_identity_missing' : 'no_workout_row';
    const hint =
      !originDiag.matchesPreferred && originDiag.isLoopback ? 'origin_mismatch_hint' : error;
    return {
      mode: 'unavailable',
      availability: SPORT_AVAILABILITY.AUTH_MISSING,
      scopeKey: null,
      data: null,
      error: hint,
      technicalError: error,
      loadedAt,
      keysTried: keys,
      keyCount: keys.length,
      identity: identityMeta,
      origin: originDiag,
      userMessage: userFacingSportMessage(hint, originDiag)
    };
  }

  if (!keys.length) {
    const hint =
      !originDiag.matchesPreferred && originDiag.isLoopback
        ? 'origin_mismatch_hint'
        : 'no_workout_row';
    return {
      mode: 'unavailable',
      availability: SPORT_AVAILABILITY.SOURCE_UNAVAILABLE,
      scopeKey,
      data: null,
      error: hint,
      technicalError: 'no_workout_row',
      loadedAt,
      keysTried: [],
      keyCount: 0,
      identity: identityMeta,
      origin: originDiag,
      userMessage: userFacingSportMessage(hint, originDiag)
    };
  }

  if (!keys.includes(scopeKey)) {
    return {
      mode: 'unavailable',
      availability: SPORT_AVAILABILITY.SOURCE_UNAVAILABLE,
      scopeKey,
      data: null,
      error: 'no_workout_row',
      technicalError: 'no_workout_row',
      loadedAt,
      keysTried: keys,
      keyCount: keys.length,
      identity: identityMeta,
      origin: originDiag,
      userMessage: userFacingSportMessage('no_workout_row', originDiag)
    };
  }

  try {
    const repo = createWorkoutRepository('local');
    const data = await repo.loadAggregate(scopeKey);
    if (!data) {
      return {
        mode: 'empty',
        availability: SPORT_AVAILABILITY.EMPTY_HISTORY,
        scopeKey,
        data: null,
        error: 'empty_aggregate',
        technicalError: 'empty_aggregate',
        loadedAt,
        keysTried: keys,
        identity: identityMeta,
        origin: originDiag,
        userMessage: userFacingSportMessage('empty_aggregate', originDiag)
      };
    }
    const coverage = summarizeHistoryCoverage(data);
    return {
      mode: 'canonical-readonly',
      availability: SPORT_AVAILABILITY.AVAILABLE,
      scopeKey,
      data,
      error: null,
      loadedAt,
      keysTried: keys,
      checkedCount: coverage.checkedTrue,
      coverage,
      identity: identityMeta,
      origin: originDiag,
      userMessage: null
    };
  } catch (err) {
    return {
      mode: 'error',
      availability: SPORT_AVAILABILITY.ERROR,
      scopeKey,
      data: null,
      error: err?.message || 'load_failed',
      technicalError: err?.message || 'load_failed',
      loadedAt,
      keysTried: keys,
      identity: identityMeta,
      origin: originDiag,
      userMessage: userFacingSportMessage('load_failed', originDiag)
    };
  }
}

/**
 * Export diagnostic lecture seule (comparaison Sport / Atmosphere).
 * N'inclut pas de contenu personnel ni de dump IDB.
 */
export async function buildAtmosphereSportDiagnosticExport(identity = {}, surface = 'atmosphere') {
  const loaded = await loadCanonicalSportData(identity);
  return {
    revision: 'a3.3-context-align',
    surface,
    capturedAt: new Date().toISOString(),
    origin: loaded.origin || buildOriginDiag(),
    availability: loaded.availability,
    mode: loaded.mode,
    authorization: {
      isAuthenticated: Boolean(identity.isAuthenticated),
      authLoading: Boolean(identity.authLoading),
      canMutate: false,
      allowPersist: false
    },
    repository: 'LocalWorkoutRepository',
    schema: {
      database: 'WorkoutTrackerDB',
      objectStore: WORKOUT_STORE_NAME
    },
    scope: {
      selected: loaded.scopeKey,
      keysPresentCount: Array.isArray(loaded.keysTried) ? loaded.keysTried.length : 0,
      selectedPresent: Boolean(loaded.scopeKey && loaded.keysTried?.includes(loaded.scopeKey)),
      strategy: 'auth-identity-scope'
    },
    identity: loaded.identity || describeIdentityMeta(identity),
    result: {
      error: loaded.error || null,
      technicalError: loaded.technicalError || null,
      checkedCount: loaded.checkedCount ?? null,
      coverage: loaded.coverage || null
    },
    userMessage: loaded.userMessage || null
  };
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

function medianPositive(values) {
  const arr = values.filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b);
  if (!arr.length) return 0;
  const mid = Math.floor(arr.length / 2);
  return arr.length % 2 ? arr[mid] : (arr[mid - 1] + arr[mid]) / 2;
}

function garminDayMetrics(garminData, dateStr) {
  const daily = garminData?.dailyMetrics?.[dateStr] || null;
  if (!daily) {
    return { steps: 0, activeKcal: 0, intensityMinutesTotal: 0 };
  }
  const steps = Number(daily.steps) || 0;
  const activeKcal =
    Number(daily.calories?.active) ||
    Number(daily.activeCalories) ||
    Number(daily.activeKcal) ||
    0;
  const intensityMinutesTotal =
    Number(daily.intensityMinutes?.total) ||
    Number(daily.intensityMinutesTotal) ||
    (Number(daily.intensityMinutes?.moderate) || 0) +
      (Number(daily.intensityMinutes?.vigorous) || 0) ||
    0;
  return { steps, activeKcal, intensityMinutesTotal, raw: daily };
}

/**
 * Construit 1–3 mois civils avec intensité + traits orange canoniques.
 * Réutilise computeCalendarDayVisualContext + buildCalendarDayAllStripes (Sport).
 */
export function buildSportCalendarMonths(
  workoutData,
  { monthCount = 1, anchor = new Date(), garminData = null } = {}
) {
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

  const stepsSeries = windowDates.map((ds) => garminDayMetrics(garminData, ds).steps);
  const kcalSeries = windowDates.map((ds) => garminDayMetrics(garminData, ds).activeKcal);
  const stepsRefMedian = medianPositive(stepsSeries);
  const kcalRefMedian = medianPositive(kcalSeries);
  const garminSource = garminData?.dailyMetrics
    ? Object.keys(garminData.dailyMetrics).length
      ? 'GarminDataDB'
      : 'garmin-empty'
    : 'garmin-absent';

  const justifications = data.dayJustifications || {};
  const intensityByDate = new Map();
  for (const dateStr of windowDates) {
    const { reps, exercises } = repsForDate(data, dateStr);
    const level = calculateIntensityLevel(reps, thresholds);
    const g = garminDayMetrics(garminData, dateStr);
    // Même famille que CalendarHeatmap.getDayColorStyle : composite01 via modèle visuel
    const visualContext = computeCalendarDayVisualContext({
      level,
      totalReps: reps,
      strengthLoad: reps,
      enduranceLoad: 0,
      activeKcal: g.activeKcal,
      kcalRefMedian,
      steps: g.steps,
      stepsRefMedian,
      intensityMinutesTotal: g.intensityMinutesTotal,
      gtgCompletion01: 0
    });
    const stripes = buildCalendarDayAllStripes({
      garminData,
      workoutData: data,
      dateStr,
      manualSteps: 0,
      intensity: {
        level,
        reps,
        visualContext,
        steps: g.steps,
        activeKcal: g.activeKcal,
        intensityMinutesTotal: g.intensityMinutesTotal
      },
      programs: [],
      nutritionMeals: null
    });
    const justification = justifications[dateStr] || null;
    intensityByDate.set(dateStr, {
      level,
      reps,
      exercises,
      stripes,
      visualContext,
      steps: g.steps,
      activeKcal: g.activeKcal,
      intensityMinutesTotal: g.intensityMinutesTotal,
      stepsRefMedian,
      kcalRefMedian,
      justification,
      status:
        justification?.reason === 'repos'
          ? 'rest'
          : level > 0
            ? 'done'
            : dateStr > ymd(new Date())
              ? 'future'
              : 'none',
      sessionCount: exercises > 0 ? 1 : 0
    });
  }

  return months.map((m) => {
    const cells = buildMonthGrid(m.year, m.monthIndex, intensityByDate);
    const monthDays = cells.filter((c) => c.type === 'day' && !c.isFuture);
    const sessions = monthDays.filter((c) => (c.intensity?.level || 0) > 0).length;
    const totalReps = monthDays.reduce((a, c) => a + (c.intensity?.reps || 0), 0);
    const totalSteps = monthDays.reduce((a, c) => a + (c.intensity?.steps || 0), 0);
    const totalKcal = monthDays.reduce((a, c) => a + (c.intensity?.activeKcal || 0), 0);
    const name = new Date(m.year, m.monthIndex, 1).toLocaleDateString('fr-FR', {
      month: 'long',
      year: 'numeric'
    });
    return {
      ...m,
      name,
      cells,
      garminSource,
      stats: {
        sessions,
        totalReps,
        activeDays: sessions,
        steps: totalSteps,
        activeKcal: totalKcal
      }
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
 * Bundle sport Atmosphere : canonique si IDB + identité dispo.
 * Indisponibilité ≠ absence de séance (DATA-06).
 */
export async function loadAtmosphereSportBundle(dateStr = ymd(new Date()), identity = {}) {
  const loaded = await loadCanonicalSportData(identity);
  if (loaded.mode === 'loading') {
    return {
      ...loaded,
      session: null,
      challenges: null,
      gtg: null,
      programContext: null,
      auth: { canMutate: false, allowPersist: false, reason: 'auth_loading' }
    };
  }
  if (loaded.mode !== 'canonical-readonly' || !loaded.data) {
    return {
      ...loaded,
      session: null,
      challenges: null,
      gtg: null,
      programContext: null,
      auth: { canMutate: false, allowPersist: false, reason: loaded.mode }
    };
  }
  const programContext = await loadSportProgramContext(loaded.scopeKey);
  const session = buildTodaySessionFromActiveProgram(loaded.data, dateStr, programContext);

  let garminData = null;
  let garminStatus = 'absent';
  try {
    const { peekGarminAllDataCache, loadAllData } = await import('../../hooks/garminDataLoad.js');
    garminData = peekGarminAllDataCache();
    if (!garminData) {
      garminData = await loadAllData(true);
    }
    const n = garminData?.dailyMetrics ? Object.keys(garminData.dailyMetrics).length : 0;
    garminStatus = n > 0 ? 'ready' : 'empty';
  } catch {
    garminStatus = 'error';
    garminData = null;
  }

  return {
    ...loaded,
    programContext: {
      source: programContext.source,
      programId: programContext.activeProgram?.id || null,
      programName: programContext.activeProgram?.name || null,
      lastSaved: programContext.lastSaved || null,
      programCount: programContext.programs?.length || 0
    },
    garminData,
    garminStatus,
    session,
    challenges: buildCanonicalChallenges(loaded.data, dateStr),
    gtg: buildCanonicalGtg(loaded.data, dateStr),
    auth: {
      canMutate: false,
      allowPersist: false,
      reason: 'canonical-readonly-until-mutation-gate'
    }
  };
}
