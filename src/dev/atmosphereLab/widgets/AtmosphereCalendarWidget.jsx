import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import CalendarDayDataStripes from '../../../components/calendar/CalendarDayDataStripes';
import { buildSportCalendarMonths } from '../sportDataGateway';
import {
  resolveAtmosphereSportCell,
  SCOREBOOK_RAMP_SWATCHES
} from '../atmosphereCalendarCells';
import { buildPreferredAtmosphereLabUrl } from '../atmosphereOrigin';
import AtmosphereMonthSportStats from './AtmosphereMonthSportStats.jsx';
import {
  CAL_ALLOWED_MONTH_COUNTS,
  clampMonthCount,
  resolveCalendarComposition
} from '../calendarLayoutEngine.js';
import {
  buildLayoutDemoMonths,
  isCalendarLayoutDemoEnabled
} from '../calendarLayoutDemo.js';

const WEEK = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/**
 * Calendrier Atmosphere — grille Sport scorebook (échelle 1–7).
 * Source = sportBundle parent (identité Auth). Pas de relecture anonyme IDB.
 * R020 : pistes intrinsèques, marqueurs compacts, chrome mesuré, préférences manuelles.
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
  headerMode: headerModeProp = 'standard',
  /** Richesse marqueurs — indépendant de headerMode (CAL-33). */
  markersMode: markersModeProp = 'standard',
  onSelectDay = null,
  onRetry = null,
  onMonthCountChange = null,
  onHeaderModeChange = null,
  onMarkersModeChange = null
}) {
  const rootRef = useRef(null);
  const chromeRef = useRef(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [chromeMeasuredPx, setChromeMeasuredPx] = useState(null);
  const [monthCount, setMonthCount] = useState(clampMonthCount(monthCountProp));
  const [anchor, setAnchor] = useState(() => new Date());
  const [presentation, setPresentation] = useState(view === 'heatmap' ? 'heatmap' : 'sport');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [headerMode, setHeaderMode] = useState(headerModeProp);
  const [markersMode, setMarkersMode] = useState(markersModeProp);
  const [layoutMode, setLayoutMode] = useState('auto');
  const [preferLayout, setPreferLayout] = useState(null);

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
    setMonthCount(clampMonthCount(monthCountProp));
  }, [monthCountProp]);

  const setMonthCountUser = (n) => {
    const next = clampMonthCount(n);
    setMonthCount(next);
    onMonthCountChange?.(next);
  };

  useEffect(() => {
    setHeaderMode(headerModeProp);
  }, [headerModeProp]);

  useEffect(() => {
    setMarkersMode(markersModeProp);
  }, [markersModeProp]);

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

  // CAL-27 — mesurer le chrome réel (hors zone mois) une fois monté
  useLayoutEffect(() => {
    const root = rootRef.current;
    const chrome = chromeRef.current;
    if (!root || !chrome) return undefined;
    const measure = () => {
      const h = Math.ceil(chrome.getBoundingClientRect().height);
      if (h > 0) {
        setChromeMeasuredPx((p) => (p != null && Math.abs(p - h) < 2 ? p : h));
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(chrome);
    return () => ro.disconnect();
  }, [headerMode, statsMode, loadState, isCanonical, markersMode]);

  const reload = useCallback(() => {
    if (typeof onRetry === 'function') {
      onRetry();
      return;
    }
    window.dispatchEvent(new CustomEvent('atm-sport-retry'));
  }, [onRetry]);

  const layoutDemo = demoMode || isCalendarLayoutDemoEnabled();

  const months = useMemo(() => {
    if (demoMode && demoMonths) return demoMonths;
    // R025 : ?atmosphereCalLayoutDemo=1 prime sur le bundle canonique (même vide)
    // pour valider barres/densité sans dépendre de séances réelles.
    if (layoutDemo) {
      return buildLayoutDemoMonths(monthCount, anchor);
    }
    if (sportBundle?.data && isCanonical) {
      return buildSportCalendarMonths(sportBundle.data, {
        monthCount,
        anchor,
        garminData: sportBundle.garminData || null
      });
    }
    return null;
  }, [sportBundle, isCanonical, monthCount, anchor, demoMode, demoMonths, layoutDemo]);

  const weekRowsByMonth = useMemo(() => {
    if (!months?.length) return [6];
    return months.map((m) => {
      const cells = m.cells || [];
      const rows = Math.ceil(cells.length / 7) || 6;
      return Math.min(6, Math.max(4, rows));
    });
  }, [months]);

  const composition = useMemo(() => {
    const base = {
      monthCount,
      weekRowsByMonth,
      preferLayout: layoutMode === 'manual' ? preferLayout : null,
      layoutMode,
      headerMode,
      markersMode,
      showControls: headerMode !== 'compact',
      showTotals: statsMode !== 'none' && headerMode !== 'compact',
      showRamp: headerMode === 'detailed',
      showMonthStats: statsMode !== 'none',
      chromeMeasuredPx
    };
    if (!box.w || !box.h) {
      return resolveCalendarComposition({ ...base, width: 400, height: 360 });
    }
    return resolveCalendarComposition({
      ...base,
      width: box.w,
      height: box.h
    });
  }, [
    box.w,
    box.h,
    monthCount,
    weekRowsByMonth,
    statsMode,
    headerMode,
    markersMode,
    layoutMode,
    preferLayout,
    chromeMeasuredPx
  ]);

  const density = composition.density;
  const layout = composition.layout;
  const cellPx = composition.cellPx;
  const needsScroll = composition.needsScroll;
  const markerMode = composition.markerMode;
  const markerPhysicalOnly = composition.markerPhysicalOnly !== false;
  const controlsCompact = box.w > 0 && box.w < 340;
  const immersive = surface === 'immersive' || surface === 'scene';

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.__ATM_CAL_LAYOUT__ = {
      box,
      monthCount,
      chromeMeasuredPx,
      ...composition,
      at: Date.now()
    };
  }, [box, monthCount, composition, chromeMeasuredPx]);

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
        : layoutDemo
          ? 'Démo disposition (non métier)'
          : 'Accès Sport indisponible';

  const layoutOptions =
    monthCount === 1
      ? [{ id: 'stack-1', label: 'Vertical' }]
      : monthCount === 2
        ? [
            { id: 'row', label: 'Horizontal' },
            { id: 'stack', label: 'Vertical' }
          ]
        : monthCount === 3
          ? [
              { id: 'row', label: 'Horizontal' },
              { id: 'two-plus-one', label: '2 + 1' },
              { id: 'stack', label: 'Vertical' }
            ]
          : monthCount === 4
            ? [
                { id: 'grid-2', label: 'Grille 2×2' },
                { id: 'row', label: 'Horizontal' },
                { id: 'stack', label: 'Vertical' }
              ]
            : monthCount === 6
              ? [
                  { id: 'grid-3', label: 'Grille 3×2' },
                  { id: 'grid-2', label: 'Grille 2×3' },
                  { id: 'stack', label: 'Vertical' }
                ]
              : [
                  { id: 'grid-4', label: 'Grille 4×2' },
                  { id: 'grid-2', label: 'Grille 2×4' },
                  { id: 'stack', label: 'Vertical' }
                ];

  const renderMarkers = (cell) => {
    const stripes = cell.intensity?.stripes;
    const hasStripes = Boolean(stripes?.length);
    const hasActivity =
      hasStripes || cell.intensity?.reps > 0 || cell.intensity?.level > 0;
    // Standard : activités physiques (+GTG). Détaillé : catégories Sport complètes.
    const physicalOnly = markerPhysicalOnly;

    if (markerMode === 'stripes') {
      if (hasStripes) {
        return (
          <CalendarDayDataStripes stripes={stripes} compact={false} physicalOnly={physicalOnly} />
        );
      }
      if (hasActivity) {
        return <i className="atm-cal-activity-mark" aria-hidden data-tone="physical" />;
      }
      return null;
    }
    if (markerMode === 'dot-stripe') {
      if (hasStripes) {
        return <CalendarDayDataStripes stripes={stripes} compact physicalOnly={physicalOnly} />;
      }
      if (hasActivity) {
        return <i className="atm-cal-activity-mark" aria-hidden data-tone="physical" />;
      }
      return null;
    }
    // thin-stripe (Compact) — côte à côte condensé, jamais « none »
    if (hasStripes) {
      return <CalendarDayDataStripes stripes={stripes} compact physicalOnly={physicalOnly} />;
    }
    if (hasActivity) {
      return <i className="atm-cal-activity-mark is-thin" aria-hidden data-tone="physical" />;
    }
    return null;
  };

  if (emptyPolicy === 'hide' && !isCanonical && !layoutDemo && loadState !== 'loading') {
    return null;
  }

  return (
    <div
      ref={rootRef}
      className="atm-sport-widget atm-cal atm-cal-sport"
      data-density={density}
      data-surface={surface}
      data-layout={layout}
      data-scroll={needsScroll ? '1' : '0'}
      data-markers={markerMode}
      data-markers-mode={markersMode}
      data-header={headerMode}
      data-layout-mode={layoutMode}
      data-source={isCanonical ? 'canonical' : loadState}
      data-empty-policy={emptyPolicy}
      style={{
        '--atm-cal-cell': `${cellPx}px`,
        '--atm-cal-daynum': `${Math.max(9, Math.min(13, Math.round(cellPx * 0.42)))}px`,
        '--atm-cal-gap': density === 'compact' || headerMode === 'compact' ? '1px' : '2px'
      }}
      data-testid="atm-calendar-widget"
    >
      <div ref={chromeRef} className="atm-cal-chrome">
        <header className="atm-sport-head">
          <div>
            <strong>{headerMode === 'compact' ? 'Calendrier' : 'Calendrier Sport'}</strong>
            {headerMode !== 'compact' ? <small>{sourceLabel}</small> : null}
            {headerMode === 'compact' && totalSessions != null ? (
              <small>{totalSessions} séance{totalSessions > 1 ? 's' : ''}</small>
            ) : null}
          </div>
          {headerMode === 'detailed' || !immersive ? (
            <span className="atm-sport-badge" data-status={isCanonical ? 'canonical' : loadState}>
              {isCanonical ? 'canonique' : loadState === 'loading' ? '…' : 'indisponible'}
            </span>
          ) : null}
        </header>

        {(isCanonical || layoutDemo) && headerMode !== 'compact' ? (
          <div className={`atm-sport-controls${controlsCompact ? ' is-compact' : ''}`}>
            <select
              className="atm-select"
              value={monthCount}
              onChange={(e) => setMonthCountUser(Number(e.target.value))}
              aria-label="Nombre de mois civils"
            >
              {CAL_ALLOWED_MONTH_COUNTS.map((n) => (
                <option key={n} value={n}>
                  {n} mois
                </option>
              ))}
            </select>
            <select
              className="atm-select"
              value={layoutMode === 'auto' ? 'auto' : preferLayout || layout}
              onChange={(e) => {
                const v = e.target.value;
                if (v === 'auto') {
                  setLayoutMode('auto');
                  setPreferLayout(null);
                } else {
                  setLayoutMode('manual');
                  setPreferLayout(v);
                }
              }}
              aria-label="Disposition des mois"
              title="Disposition"
            >
              <option value="auto">Auto</option>
              {layoutOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
            <select
              className="atm-select"
              value={headerMode}
              onChange={(e) => {
                const v = e.target.value;
                setHeaderMode(v);
                onHeaderModeChange?.(v);
              }}
              aria-label="Densité en-tête"
              data-testid="atm-cal-header-mode-inline"
            >
              <option value="compact">En-tête compact</option>
              <option value="standard">En-tête standard</option>
              <option value="detailed">En-tête détaillé</option>
            </select>
            <select
              className="atm-select"
              value={markersMode}
              onChange={(e) => {
                const v = e.target.value;
                setMarkersMode(v);
                onMarkersModeChange?.(v);
              }}
              aria-label="Richesse des marqueurs"
              data-testid="atm-cal-markers-mode"
            >
              <option value="compact">Marqueurs compact</option>
              <option value="standard">Marqueurs standard</option>
              <option value="detailed">Marqueurs détaillé</option>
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

        {(isCanonical || layoutDemo) && headerMode === 'compact' ? (
          <div className="atm-sport-controls is-compact atm-cal-nav-compact">
            <button type="button" className="atm-chip" onClick={() => shiftMonths(-1)} aria-label="Mois précédent">
              ←
            </button>
            <button type="button" className="atm-chip" onClick={() => setAnchor(new Date())} aria-label="Aujourd'hui">
              ·
            </button>
            <button type="button" className="atm-chip" onClick={() => shiftMonths(1)} aria-label="Mois suivant">
              →
            </button>
            <button
              type="button"
              className="atm-chip"
              onClick={() => setHeaderMode('standard')}
              title="Ouvrir les réglages"
            >
              ⚙
            </button>
          </div>
        ) : null}

        {loadState === 'loading' ? (
          <p className="atm-sport-notice">Chargement de l&apos;historique Sport…</p>
        ) : null}

        {!isCanonical && loadState !== 'loading' && !layoutDemo ? (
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

        {/* Hint Scene Studio seulement — pas d’avertissement permanent immersif */}
        {composition.studioHint && !immersive && headerMode === 'detailed' ? (
          <p className="atm-cal-layout-hint" role="status" data-studio-hint="1">
            {composition.studioHint}
          </p>
        ) : null}

        {months && statsMode !== 'none' && headerMode !== 'compact' ? (
          <div className="atm-cal-totals">
            <span>
              {totalSessions} séance{totalSessions > 1 ? 's' : ''} sur la période
            </span>
            {(statsMode === 'sessions-reps' || statsMode === 'all') && totalReps != null ? (
              <span>{totalReps} reps</span>
            ) : null}
          </div>
        ) : null}
      </div>

      {months ? (
        <>
          {presentation === 'stats' ? (
            <div className="atm-cal-stats">
              {months.map((m) => (
                <div key={`${m.year}-${m.monthIndex}`}>
                  <strong>{m.name}</strong> · {m.stats.sessions} séances · {m.stats.totalReps} reps
                </div>
              ))}
            </div>
          ) : (
            <div
              className={`atm-cal-months atm-cal-months-${layout}`}
              style={{
                gridTemplateRows: composition.gridTemplateRows,
                gridTemplateColumns: composition.gridTemplateColumns
              }}
              data-content-h={composition.contentH}
              data-viewport-h={composition.viewportH}
            >
              {months.map((m) => (
                <div key={`${m.year}-${m.monthIndex}`} className="atm-cal-month" data-testid="atm-cal-month">
                  <div className="atm-cal-month-head">
                    <strong>{m.name}</strong>
                    {headerMode !== 'compact' ? <span>{m.stats.sessions} séances</span> : null}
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
                      // CAL-35 — surface synthétique : pas de tiroir / consultation jour
                      return (
                        <div
                          key={cell.key}
                          className={resolved.className}
                          data-level={resolved.rampLevel}
                          data-kind={resolved.kind}
                          data-activity-kinds={(resolved.activityKinds || []).join(',')}
                          style={resolved.style}
                          title={`${cell.dateStr} · niv.${resolved.rampLevel || 0} · ${cell.intensity?.reps || 0} reps${
                            resolved.activityKinds?.length ? ` · ${resolved.activityKinds.join(', ')}` : ''
                          }`}
                          role="img"
                          aria-label={`${cell.dateStr}`}
                        >
                          <span
                            className="atm-cal-daynum"
                            data-dark={resolved.darkNumber ? '1' : '0'}
                          >
                            {cell.dayNum}
                          </span>
                          <span className="atm-cal-markers" aria-hidden>
                            {renderMarkers(cell)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  {statsMode !== 'none' ? (
                    <AtmosphereMonthSportStats
                      month={m}
                      workoutData={isCanonical ? sportBundle?.data : null}
                      garminData={isCanonical ? sportBundle?.garminData : null}
                      sessionsFallback={m.stats?.sessions}
                    />
                  ) : null}
                </div>
              ))}
            </div>
          )}

          {headerMode === 'detailed' && !composition.hideRamp ? (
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

    </div>
  );
}
