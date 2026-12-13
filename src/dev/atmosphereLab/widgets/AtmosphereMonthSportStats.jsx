/**
 * Récap mensuel replié — mêmes agrégats que Sport → Calendrier (computeCalendarMonthSportStats).
 * Données inconnues / nulles non affichées comme faux zéros métier.
 */
import React, { useMemo } from 'react';
import { computeCalendarMonthSportStats } from '../../../utils/calendarMonthSportStats.js';
import { getDateStr } from '../../../utils/dateUtils.js';

function pushIfPresent(parts, value, label, format = (v) => String(v)) {
  if (value == null || Number.isNaN(Number(value))) return;
  const n = Number(value);
  // 0 affiché seulement pour séances / jours (compteur métier connu)
  if (n === 0 && label !== 'séances' && label !== 'j. entraî.') return;
  parts.push(`${format(n)} ${label}`);
}

export default function AtmosphereMonthSportStats({
  month,
  workoutData = null,
  garminData = null,
  sessionsFallback = null
}) {
  const sportStats = useMemo(() => {
    if (!month?.cells?.length || !workoutData) return null;
    const monthDays = month.cells
      .filter((c) => c.type !== 'pad' && c.isCurrentMonth !== false)
      .map((c) => ({
        date: c.dateStr || c.date,
        ymd: c.dateStr,
        isCurrentMonth: true,
        intensity: c.intensity || {}
      }));
    if (!monthDays.length) return null;
    try {
      return computeCalendarMonthSportStats(monthDays, workoutData, garminData, getDateStr, null, {
        skipStreak: true
      });
    } catch {
      return null;
    }
  }, [month, workoutData, garminData]);

  const parts = [];
  const sessions =
    sessionsFallback != null ? sessionsFallback : month?.stats?.sessions;
  pushIfPresent(parts, sessions, 'séances');
  if (sportStats) {
    pushIfPresent(parts, sportStats.trainingDays, 'j. entraî.');
    pushIfPresent(parts, sportStats.totalReps, 'reps');
    pushIfPresent(parts, sportStats.totalSteps, 'pas', (v) =>
      v >= 1000 ? `${Math.round(v / 100) / 10}k` : String(v)
    );
    pushIfPresent(parts, sportStats.activeKcal, 'kcal');
    pushIfPresent(parts, sportStats.runningKm, 'km', (v) => String(v));
  } else if (month?.stats?.totalReps) {
    pushIfPresent(parts, month.stats.totalReps, 'reps');
  }

  if (!parts.length) return null;

  return (
    <div className="atm-cal-month-sport-stats" data-testid="atm-cal-month-sport-stats">
      {parts.join(' · ')}
    </div>
  );
}
