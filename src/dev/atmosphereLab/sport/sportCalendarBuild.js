/**
 * Construction des mois calendrier Atmosphere (lecture Sport canonique).
 * Logique pure — pas d’IndexedDB. Aligné CalendarHeatmap / stripes Sport.
 *
 * Extrait de sportDataGateway.js (R026 MOD-01) pour isoler CAL-* des loaders.
 */

import { buildCalendarDayAllStripes } from '../../../utils/calendarDayAllStripes.js';
import { calculateIntensityLevel } from '../../../utils/calendarUtils.js';
import { computeCalendarDayVisualContext } from '../../../utils/calendarDayVisualModel.js';

/** Couleurs d'intensité alignées sur CalendarHeatmap.getIntensityColor */
export const SPORT_INTENSITY_COLORS = {
  4: { bg: '#7f1d1d', border: 'rgba(185,28,28,0.9)', label: 'Extrême' },
  3: { bg: '#ea580c', border: 'rgba(249,115,22,0.9)', label: 'Intense' },
  2: { bg: '#eab308', border: 'rgba(202,138,4,0.85)', label: 'Modéré' },
  1: { bg: '#a7f3d0', border: 'rgba(16,185,129,0.7)', label: 'Léger' },
  0: { bg: '#000000', border: 'rgba(59,130,246,0.55)', label: 'Repos / vide' }
};

export function ymd(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function repsForDate(data, dateStr) {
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

export function buildDynamicThresholds(dayRepTotals) {
  const positive = dayRepTotals.filter((n) => n > 0).sort((a, b) => a - b);
  if (!positive.length) return [0, 30, 60, 100, 160];
  const min = positive[0];
  const max = positive[positive.length - 1];
  const range = Math.max(1, max - min);
  return [0, min, min + range * 0.33, min + range * 0.66, max];
}

export function buildMonthGrid(year, monthIndex, intensityByDate) {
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
      stripes: []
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

export function medianPositive(values) {
  const arr = values.filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b);
  if (!arr.length) return 0;
  const mid = Math.floor(arr.length / 2);
  return arr.length % 2 ? arr[mid] : (arr[mid - 1] + arr[mid]) / 2;
}

export function garminDayMetrics(garminData, dateStr) {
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
 * Construit 1–N mois civils avec intensité + stripes canoniques Sport.
 */
export function buildSportCalendarMonths(
  workoutData,
  { monthCount = 1, anchor = new Date(), garminData = null } = {}
) {
  const data = workoutData || {};

  const anchorDate = anchor instanceof Date ? anchor : new Date(anchor);
  const months = [];
  for (let i = monthCount - 1; i >= 0; i -= 1) {
    const d = new Date(anchorDate.getFullYear(), anchorDate.getMonth() - i, 1);
    months.push({ year: d.getFullYear(), monthIndex: d.getMonth() });
  }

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
