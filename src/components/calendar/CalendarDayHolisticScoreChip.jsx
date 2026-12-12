import React from 'react';
import { Sparkles } from 'lucide-react';

/**
 * Hero note globale du jour (maquette .hero + .ring) — clic → détail complet.
 */
export default function CalendarDayHolisticScoreChip({ score, onScrollToDetail, t, stats = null }) {
  const tr = t || ((k, d) => d);
  if (score == null) return null;

  const pct = Math.max(0, Math.min(100, Number(score) || 0));
  const dash = ((pct / 100) * 263.9).toFixed(1);

  return (
    <div className="calendar-scorebook-hero">
      <button
        type="button"
        className="calendar-scorebook-ring"
        onClick={onScrollToDetail}
        aria-label={tr(
          'calendar.heatmap.dayDetails.holisticScoreScroll',
          'Voir le détail de la note globale'
        )}
      >
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle className="tr" cx="50" cy="50" r="42" />
          <circle
            className="pg"
            cx="50"
            cy="50"
            r="42"
            strokeDasharray={`${dash} 263.9`}
          />
        </svg>
        <div>
          <b>{score}</b>
          <span>/100</span>
        </div>
      </button>
      <div>
        <div className="calendar-scorebook-hero-t flex items-center gap-2">
          <Sparkles className="h-4 w-4" aria-hidden />
          {tr('calendar.heatmap.dayDetails.holisticScoreTitle', 'Note globale du jour')}
        </div>
        {Array.isArray(stats) && stats.length > 0 ? (
          <div className="calendar-scorebook-stat4">
            {stats.map(([value, label]) => (
              <div key={label}>
                <b>{value}</b>
                <span>{label}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
