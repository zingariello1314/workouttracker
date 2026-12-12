import React from 'react';
import { Crown } from 'lucide-react';
import { calendarBadgeCountScale } from '../../utils/calendarYearDayBadges';

/**
 * Badges dans la case — ancrage maquette `.pf` (bas-gauche, au-dessus des barres).
 * Taille calée sur `--cfs` (≈11–12px mois) ; clip glyph pour ne jamais déborder.
 */
export default function CalendarDayTopBadges({
  badges,
  compact = false,
  sizeScale = 1,
  stripeReservePx = 0,
  anchor = 'bottom-left',
  isMonthView = false
}) {
  if (!badges?.length) return null;

  const countScale = calendarBadgeCountScale(badges.length, { compact, isMonthView });
  const scale = Math.max(0.5, Math.min(1.15, (Number(sizeScale) || 1) * countScale));
  const topRight = anchor === 'top-right';
  // Maquette : `.ji` ≈ cfs-1, `.pf` ≈ cfs-2 (mois cfs 12.5 → ~10.5–11.5).
  const baseEmoji = topRight
    ? compact
      ? 9
      : 11
    : isMonthView
      ? 11
      : compact
        ? 9
        : 11;
  const baseCrown = topRight
    ? compact
      ? 9
      : 12
    : isMonthView
      ? 12
      : compact
        ? 9
        : 12;
  const emojiPx = Math.round(baseEmoji * scale);
  const crownPx = Math.round(baseCrown * scale);
  const gapPx = Math.max(0, Math.round((compact ? 0 : 1) * scale));
  const leftInset = compact ? 2 : 3;
  // Maquette `.pf` : bottom = hauteur barres (déjà dans stripeReserve) — ne pas re-ajouter de pad.
  const stripePx = Math.max(0, Number(stripeReservePx) || 0);
  const bottomInset = stripePx > 0 ? stripePx : compact ? 2 : 4;
  const numberReserve = compact ? 10 : 14;
  const topInset = compact ? 2 : 3;
  const rightInset = compact ? 2 : 3;
  const shown = badges.slice(0, compact ? 3 : 4);

  const boxStyle = topRight
    ? {
        top: topInset,
        right: rightInset,
        maxWidth: '55%',
        maxHeight: `calc(100% - ${Number(stripeReservePx) + topInset + 2}px)`,
        gap: gapPx
      }
    : {
        left: leftInset,
        bottom: bottomInset,
        maxWidth: '88%',
        maxHeight: `calc(100% - ${bottomInset + numberReserve}px)`,
        gap: gapPx
      };

  return (
    <div
      data-calendar-day-badges={anchor}
      className={`calendar-scorebook-day-badges pointer-events-none absolute leading-none ${
        topRight
          ? 'z-[10] flex flex-row-reverse flex-nowrap items-start'
          : 'z-[8] flex flex-row flex-nowrap items-end'
      }`}
      style={boxStyle}
    >
      {shown.map((badge, index) =>
        badge.type === 'crown' ? (
          <Crown
            key={`crown-${index}`}
            className="calendar-scorebook-day-badge-glyph shrink-0 text-amber-300"
            style={{ width: crownPx, height: crownPx, minWidth: crownPx }}
            aria-label={badge.title}
            title={badge.title}
          />
        ) : (
          <span
            key={`${badge.emoji}-${index}`}
            className="calendar-scorebook-day-badge-glyph shrink-0"
            style={{ fontSize: emojiPx }}
            aria-label={badge.title}
            title={badge.title}
          >
            {badge.emoji}
          </span>
        )
      )}
    </div>
  );
}
