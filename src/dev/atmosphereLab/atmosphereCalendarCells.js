/**
 * Styles de cases alignés sur le calendrier Sport scorebook (légende 1–7).
 * Réutilise calendarSportScorebookBackground — pas l'échelle heatmap 0–4.
 */

import {
  calendarSportScorebookBackground,
  CALENDAR_SPORT_DATA_ONLY_COLOR
} from '../../utils/calendarHeatmapTint.js';
import { calendarDayHasWorkoutActivity } from '../../utils/calendarDayVisualModel.js';

/** Ramp 1–7 → u = n/7 (même mapping que la légende Sport). */
export function scorebookLevelFromU(u) {
  const t = Math.max(0, Math.min(1, Number(u) || 0));
  if (t < 0.01) return 0;
  return Math.max(1, Math.min(7, Math.round(t * 7)));
}

/**
 * Estime u scorebook à partir d'une intensité journée (même famille que CalendarHeatmap).
 */
export function estimateScorebookU(intensity) {
  const level = Math.max(0, Math.min(4, intensity?.level || 0));
  const vc = intensity?.visualContext;
  let u = typeof vc?.composite01 === 'number' ? Math.min(1, Math.max(0, vc.composite01)) : 0;
  const levelFloor = (level / 4) * 0.28;
  u = Math.max(u, levelFloor);
  if (level >= 1 && u < 0.08) u = Math.max(u, level / 4);
  u += intensity?.feedbackBoost01 ?? 0;
  const programCompletionBlend = Math.min(1, Math.max(0, intensity?.programCompletionRatio ?? 0));
  if (programCompletionBlend > 0) {
    u = Math.min(1, u + programCompletionBlend * 0.42);
  }
  return Math.min(1, Math.max(0, u));
}

/** Types d’activité réellement présents — jamais inventés. */
export function resolveAtmosphereActivityKinds(intensity) {
  const stripes = Array.isArray(intensity?.stripes) ? intensity.stripes : [];
  const kinds = [...new Set(stripes.map((s) => s?.kind).filter(Boolean))];
  if (!kinds.length && calendarDayHasWorkoutActivity(intensity)) kinds.push('workout');
  return kinds;
}

/**
 * @returns {{ kind: string, style?: object, className: string, rampLevel: number, darkNumber: boolean, activityKinds: string[] }}
 */
export function resolveAtmosphereSportCell(intensity, { isToday = false, isFuture = false } = {}) {
  const activityKinds = resolveAtmosphereActivityKinds(intensity);
  const todayRing = isToday ? '0 0 0 2px rgba(252,211,77,0.95)' : undefined;
  const level = Math.max(0, Math.min(4, intensity?.level || 0));
  const u = estimateScorebookU(intensity);
  const rampLevel = scorebookLevelFromU(u);

  if (isFuture && level === 0 && u < 0.01) {
    return {
      kind: 'future',
      className: 'atm-cal-sport-cell is-future',
      style: { boxShadow: todayRing, opacity: 0.45 },
      rampLevel: 0,
      darkNumber: false,
      activityKinds
    };
  }

  // Repos justifié (Sport) prioritaire sur quiet-Garmin / empty — pas d’invention de catégorie.
  if (intensity?.justification?.reason === 'repos' || intensity?.status === 'rest') {
    return {
      kind: 'rest',
      className: 'atm-cal-sport-cell is-rest',
      style: { boxShadow: todayRing },
      rampLevel: 0,
      darkNumber: false,
      activityKinds
    };
  }

  const hasQuietGarmin =
    (intensity?.activeKcal || 0) >= 22 ||
    (intensity?.steps ?? 0) >= 380 ||
    (intensity?.intensityMinutesTotal ?? 0) >= 1 ||
    (intensity?.trainingLoad || 0) >= 1.2 ||
    (typeof intensity?.visualContext?.composite01 === 'number' &&
      intensity.visualContext.composite01 >= 0.004);

  // Absence de données structurées + signal Garmin faible ≠ repos (sémantique Sport).
  const isDataOnly =
    level === 0 &&
    !intensity?.justification &&
    hasQuietGarmin &&
    !calendarDayHasWorkoutActivity(intensity);

  if (isDataOnly) {
    const bg = CALENDAR_SPORT_DATA_ONLY_COLOR;
    return {
      kind: 'data-only',
      className: 'atm-cal-sport-cell is-data-only',
      style: {
        backgroundColor: bg,
        backgroundImage: `linear-gradient(155deg, color-mix(in oklab, ${bg}, white 14%), color-mix(in oklab, ${bg}, black 10%))`,
        boxShadow: todayRing || 'inset 0 1px 0 oklch(1 0 0 / .28)'
      },
      rampLevel: 0,
      darkNumber: true,
      activityKinds
    };
  }

  if (level === 0 && u < 0.08) {
    return {
      kind: 'empty',
      className: 'atm-cal-sport-cell is-empty',
      style: { boxShadow: todayRing },
      rampLevel: 0,
      darkNumber: false,
      activityKinds
    };
  }

  const bg = calendarSportScorebookBackground(u);
  return {
    kind: 'intensity',
    className: 'atm-cal-sport-cell is-intensity',
    style: {
      backgroundColor: bg,
      backgroundImage: `linear-gradient(155deg, color-mix(in oklab, ${bg}, white 16%), color-mix(in oklab, ${bg}, black 12%))`,
      boxShadow: todayRing || 'inset 0 1px 0 oklch(1 0 0 / .28)',
      color: '#000'
    },
    rampLevel,
    darkNumber: true,
    activityKinds
  };
}

export const SCOREBOOK_RAMP_SWATCHES = [1, 2, 3, 4, 5, 6, 7].map((n) => ({
  n,
  bg: calendarSportScorebookBackground(n / 7)
}));
