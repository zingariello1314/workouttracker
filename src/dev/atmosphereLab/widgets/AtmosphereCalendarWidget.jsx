import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import CalendarDayDataStripes from '../../../components/calendar/CalendarDayDataStripes';
import { buildSportCalendarMonths } from '../sportDataGateway';
import {
  resolveAtmosphereSportCell,
  SCOREBOOK_RAMP_SWATCHES
} from '../atmosphereCalendarCells';
import { buildPreferredAtmosphereLabUrl } from '../atmosphereOrigin';

const WEEK = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/**
 * Calendrier Atmosphere — grille Sport scorebook (échelle 1–7).
 * Source = sportBundle parent (identité Auth). Pas de relecture anonyme IDB.
 */
export default function AtmosphereCalendarWidget({
  sportBundle = null,
  demoMode = false,
  demoMonths = null,
  view = 'sport',
  monthCount: monthCountProp = 1,
  surface = 'glass',
  statsMode = 'sessions',
  emptyPolicy = 'keep',
  onSelectDay = null,
  onRetry = null
}) {
  const rootRef = useRef(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [monthCount, setMonthCount] = useState(Math.min(3, Math.max(1, Number(monthCountProp) || 1)));
  const [anchor, setAnchor] = useState(() => new Date());
  const [selected, setSelected] = useState(null);
  const [presentation, setPresentation] = useState(view === 'heatmap' ? 'heatmap' : 'sport');
  const [detailsOpen, setDetailsOpen] = useState(false);

  const isCanonical = sportBundle?.mode === 'canonical-readonly' && Boolean(sportBundle?.data);
  const loadState = !sportBundle
    ? 'loading'
    : sportBundle.mode === 'canonical-readonly'
      ? 'canonical'
      : sportBundle.mode === 'loading'
        ? 'loading'
        : sportBundle.mode;
  const userMessage = sportBundle?.userMessage || null;

  useEffect(() => {
    setMonthCount(Math.min(3, Math.max(1, Number(monthCountProp) || 1)));
  }, [monthCountProp]);

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (!cr) return;
      setBox((p) =>
        Math.abs(p.w - cr.width) < 2 && Math.abs(p.h - cr.height) < 2 ? p : { w: cr.width, h: cr.height }
      );
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const reload = useCallback(() => {
    if (typeof onRetry === 'function') {
      onRetry();
      return;
    }
    window.dispatchEvent(new CustomEvent('atm-sport-retry'));
  }, [onRetry]);

  const months = useMemo(() => {
    if (demoMode && demoMonths) return demoMonths;
    if (sportBundle?.data && isCanonical) {
      return buildSportCalendarMonths(sportBundle.data, {
        monthCount,
        anchor,
        garminData: sportBundle.garminData || null
      });
    }
    return null;
  }, [sportBundle, isCanonical, monthCount, anchor, demoMode, demoMonths]);

  const density = box.h < 180 ? 'compact' : box.h > 420 ? 'extended' : 'standard';
  const layout =
    monthCount === 1
      ? 'stack-1'
      : box.w >= 520 && monthCount <= 3
        ? 'row'
        : monthCount === 3 && box.w >= 360
          ? 'two-plus-one'
          : 'stack';
  const controlsCompact = box.w > 0 && box.w < 340;

  /** SIZE-09 : taille de case bornée (ni overflow ni écrasement). */
  const cellPx = useMemo(() => {
    if (!box.w || !box.h || !months?.length) return 18;
    const chrome = density === 'compact' ? 52 : 96;
    const gap = density === 'compact' ? 1 : 2;
    const cols =
      layout === 'row' ? months.length : layout === 'two-plus-one' ? 2 : 1;
    const rowsLayout =
      layout === 'row' ? 1 : layout === 'two-plus-one' ? 2 : months.length;
    const availW = Math.max(80, (box.w - 16) / cols - 8);
    const availH = Math.max(80, (box.h - chrome) / rowsLayout - 28);
    const weekRows = 6;
    const byW = Math.floor((availW - gap * 6) / 7);
    const byH = Math.floor((availH - gap * (weekRows - 1) - 18) / weekRows);
    return Math.max(14, Math.min(36, byW, byH));
  }, [box.w, box.h, months, density, layout]);

  const shiftMonths = (delta) => {
    setAnchor((a) => new Date(a.getFullYear(), a.getMonth() + delta, 1));
  };

  const totalSessions = months ? months.reduce((a, m) => a + (m.stats?.sessions || 0), 0) : null;
  const totalReps = months ? months.reduce((a, m) => a + (m.stats?.totalReps || 0), 0) : null;

  const sourceLabel =
    loadState === 'loading'
      ? 'Chargement…'
      : isCanonical
        ? `Canonique · ${sportBundle?.scopeKey || '—'}`
        : demoMode
          ? 'Démonstration explicite'
          : 'Accès Sport indisponible';

  if (emptyPolicy === 'hide' && !isCanonical && !demoMode && loadState !== 'loading') {
    return null;
  }

  return (
    <div
      ref={rootRef}
      className="atm-sport-widget atm-cal atm-cal-sport"
      data-density={density}
      data-surface={surface}
      data-layout={layout}
      data-source={isCanonical ? 'canonical' : loadState}
      data-empty-policy={emptyPolicy}
      style={{ '--atm-cal-cell': `${cellPx}px` }}
      data-testid="atm-calendar-widget"
    >
      <header className="atm-sport-head">
        <div>
          <strong>Calendrier Sport</strong>
          <small>{sourceLabel}</small>
        </div>
        <span className="atm-sport-badge" data-status={isCanonical ? 'canonical' : loadState}>
          {isCanonical ? 'canonique' : loadState === 'loading' ? '…' : 'indisponible'}
        </span>
      </header>

      {isCanonical || demoMode ? (
        <div className={`atm-sport-controls${controlsCompact ? ' is-compact' : ''}`}>
          <select
            className="atm-select"
            value={monthCount}
            onChange={(e) => setMonthCount(Number(e.target.value))}
            aria-label="Nombre de mois civils"
          >
            <option value={1}>1 mois</option>
            <option value={2}>2 mois</option>
            <option value={3}>3 mois</option>
          </select>
          <select
            className="atm-select"
            value={presentation}
            onChange={(e) => setPresentation(e.target.value)}
            aria-label="Présentation calendrier"
            title="Présentation"
          >
            <option value="sport">Sport</option>
            <option value="stats">Stats</option>
          </select>
          <button type="button" className="atm-chip" onClick={() => shiftMonths(-1)} aria-label="Mois précédent">
            ←
          </button>
          <button type="button" className="atm-chip" onClick={() => setAnchor(new Date())} aria-label="Aujourd'hui">
            Aujourd&apos;hui
          </button>
          <button type="button" className="atm-chip" onClick={() => shiftMonths(1)} aria-label="Mois suivant">
            →
          </button>
        </div>
      ) : null}

      {loadState === 'loading' ? (
        <p className="atm-sport-notice">Chargement de l&apos;historique Sport…</p>
      ) : null}

      {!isCanonical && loadState !== 'loading' && !demoMode ? (
        <div
          className={`atm-cal-unavailable${emptyPolicy === 'compact' ? ' is-compact' : ''}`}
          role="status"
        >
          <strong>{userMessage?.title || 'Impossible d’accéder à tes données Sport.'}</strong>
          <p>{userMessage?.body || 'Vérifie la connexion à Momentum sur la même origin.'}</p>
          <div className="atm-cal-unavailable-actions">
            <button type="button" className="atm-btn atm-btn-primary" onClick={reload}>
              Réessayer
            </button>
            <button
              type="button"
              className="atm-chip"
              onClick={() => {
                const url = sportBundle?.origin?.preferredLabUrl || buildPreferredAtmosphereLabUrl();
                if (url) window.location.href = url;
              }}
            >
              Ouvrir sur localhost
            </button>
            <button type="button" className="atm-chip" onClick={() => setDetailsOpen((v) => !v)}>
              {detailsOpen ? 'Masquer détails' : 'Détails'}
            </button>
          </div>
          {detailsOpen ? (
            <code className="atm-cal-tech">
              {sportBundle?.technicalError || sportBundle?.error || loadState}
              {sportBundle?.origin?.origin ? ` · ${sportBundle.origin.origin}` : ''}
              {sportBundle?.scopeKey ? ` · scope ${sportBundle.scopeKey}` : ''}
              {typeof sportBundle?.keyCount === 'number' ? ` · clés ${sportBundle.keyCount}` : ''}
            </code>
          ) : null}
        </div>
      ) : null}

      {months ? (
        <>
          <div className="atm-cal-totals">
            {statsMode !== 'none' ? (
              <span>
                {totalSessions} séance{totalSessions > 1 ? 's' : ''} sur la période
              </span>
            ) : null}
            {(statsMode === 'sessions-reps' || statsMode === 'all') && totalReps != null ? (
              <span>{totalReps} reps</span>
            ) : null}
          </div>

          {presentation === 'stats' ? (
            <div className="atm-cal-stats">
              {months.map((m) => (
                <div key={`${m.year}-${m.monthIndex}`}>
                  <strong>{m.name}</strong> · {m.stats.sessions} séances · {m.stats.totalReps} reps
                </div>
              ))}
            </div>
          ) : (
            <div className={`atm-cal-months atm-cal-months-${layout}`}>
              {months.map((m) => (
                <div key={`${m.year}-${m.monthIndex}`} className="atm-cal-month">
                  <div className="atm-cal-month-head">
                    <strong>{m.name}</strong>
                    <span>{m.stats.sessions} séances</span>
                  </div>
                  <div className="atm-cal-weekdays" aria-hidden>
                    {WEEK.map((w, i) => (
                      <span key={`${m.year}-${m.monthIndex}-${w}-${i}`}>{w}</span>
                    ))}
                  </div>
                  <div className="atm-cal-sport-grid" data-testid="atm-cal-grid">
                    {m.cells.map((cell) => {
                      if (cell.type === 'pad') {
                        return <div key={cell.key} className="atm-cal-sport-pad" />;
                      }
                      const resolved = resolveAtmosphereSportCell(cell.intensity, {
                        isToday: cell.isToday,
                        isFuture: cell.isFuture
                      });
                      return (
                        <button
                          key={cell.key}
                          type="button"
                          className={resolved.className}
                          data-level={resolved.rampLevel}
                          data-kind={resolved.kind}
                          style={resolved.style}
                          title={`${cell.dateStr} · niv.${resolved.rampLevel || 0} · ${cell.intensity?.reps || 0} reps`}
                          onClick={() => {
                            setSelected({ ...cell, rampLevel: resolved.rampLevel, kind: resolved.kind });
                            onSelectDay?.(cell);
                          }}
                        >
                          <span
                            className="atm-cal-daynum"
                            data-dark={resolved.darkNumber ? '1' : '0'}
                          >
                            {cell.dayNum}
                          </span>
                          {cell.intensity?.stripes?.length ? (
                            <CalendarDayDataStripes
                              stripes={cell.intensity.stripes}
                              compact
                              physicalOnly={false}
                            />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {density !== 'compact' ? (
            <div className="atm-cal-ramp" aria-label="Échelle intensité 1 à 7">
              <span className="atm-cal-ramp-label">Sans données</span>
              <span className="atm-cal-ramp-swatch is-empty" />
              <span className="atm-cal-ramp-label">Repos</span>
              <span className="atm-cal-ramp-swatch is-rest" />
              {SCOREBOOK_RAMP_SWATCHES.map((s) => (
                <span
                  key={s.n}
                  className="atm-cal-ramp-swatch"
                  style={{ background: s.bg, color: '#000' }}
                >
                  {s.n}
                </span>
              ))}
            </div>
          ) : null}
        </>
      ) : null}

      {selected ? (
        <div className="atm-cal-day" role="status">
          <strong>
            {new Date(`${selected.dateStr}T12:00:00`).toLocaleDateString('fr-FR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long'
            })}
          </strong>
          <span>
            {selected.kind === 'rest'
              ? 'Jour de repos'
              : selected.kind === 'empty'
                ? 'Sans séance'
                : selected.kind === 'intensity'
                  ? `Intensité ${selected.rampLevel ?? '—'}/7`
                  : selected.kind || 'Jour'}
            {selected.intensity?.exercises
              ? ` · ${selected.intensity.exercises} exercice${selected.intensity.exercises > 1 ? 's' : ''}`
              : ''}
            {selected.intensity?.reps ? ` · ${selected.intensity.reps} reps` : ''}
          </span>
          <button type="button" className="atm-chip" onClick={() => setSelected(null)}>
            Fermer
          </button>
        </div>
      ) : null}
    </div>
  );
}
