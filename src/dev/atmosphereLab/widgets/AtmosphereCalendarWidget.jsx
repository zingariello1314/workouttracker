import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import CalendarDayDataStripes from '../../../components/calendar/CalendarDayDataStripes';
import {
  buildSportCalendarMonths,
  loadCanonicalSportData,
  sportCellStyle
} from '../sportDataGateway';
import { aggregateFixturePeriod } from '../sportFixtures';

const WEEK = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/**
 * Calendrier Atmosphere — présentation Sport (mois civils, chiffres, traits orange).
 * Source : IndexedDB canonique en lecture seule ; fallback fixture explicite.
 */
export default function AtmosphereCalendarWidget({
  fixture,
  view = 'sport',
  monthCount: monthCountProp = 1,
  surface = 'glass',
  onSelectDay = null
}) {
  const rootRef = useRef(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [monthCount, setMonthCount] = useState(Math.min(3, Math.max(1, Number(monthCountProp) || 1)));
  const [anchor, setAnchor] = useState(() => new Date());
  const [canonical, setCanonical] = useState(null);
  const [loadState, setLoadState] = useState('loading');
  const [selected, setSelected] = useState(null);
  const [presentation, setPresentation] = useState(view === 'heatmap' ? 'heatmap' : 'sport');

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

  useEffect(() => {
    let cancelled = false;
    setLoadState('loading');
    loadCanonicalSportData().then((res) => {
      if (cancelled) return;
      setCanonical(res);
      setLoadState(res.mode === 'canonical-readonly' ? 'canonical' : res.mode);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const months = useMemo(() => {
    if (canonical?.data && loadState === 'canonical') {
      return buildSportCalendarMonths(canonical.data, { monthCount, anchor });
    }
    return null;
  }, [canonical, loadState, monthCount, anchor]);

  const fixtureAgg = useMemo(() => {
    if (months) return null;
    return aggregateFixturePeriod(fixture?.days || [], {
      window: monthCount === 1 ? 'calendar-month' : monthCount === 2 ? 'rolling-30' : 'rolling-90',
      metric: 'reps'
    });
  }, [months, fixture, monthCount]);

  const density = box.h < 180 ? 'compact' : box.h > 420 ? 'extended' : 'standard';
  const layout =
    monthCount === 1
      ? 'stack-1'
      : box.w >= 520 && monthCount <= 3
        ? 'row'
        : monthCount === 3 && box.w >= 360
          ? 'two-plus-one'
          : 'stack';

  const shiftMonths = (delta) => {
    setAnchor((a) => new Date(a.getFullYear(), a.getMonth() + delta, 1));
  };

  const totalSessions = months
    ? months.reduce((a, m) => a + (m.stats?.sessions || 0), 0)
    : fixtureAgg?.stats?.activeDays || 0;

  return (
    <div
      ref={rootRef}
      className="atm-sport-widget atm-cal atm-cal-sport"
      data-density={density}
      data-surface={surface}
      data-layout={layout}
      data-source={months ? 'canonical' : 'fixture'}
      data-testid="atm-calendar-widget"
    >
      <header className="atm-sport-head">
        <div>
          <strong>Calendrier Sport</strong>
          <small>
            {months ? `Lecture canonique · ${canonical?.scopeKey}` : 'Fixture (données réelles indisponibles)'}
          </small>
        </div>
        <span className="atm-sport-badge">{months ? 'canonique' : 'fixture'}</span>
      </header>

      <div className="atm-sport-controls">
        <select
          className="atm-select"
          value={monthCount}
          onChange={(e) => setMonthCount(Number(e.target.value))}
          aria-label="Nombre de mois"
        >
          <option value={1}>1 mois</option>
          <option value={2}>2 mois</option>
          <option value={3}>3 mois</option>
        </select>
        <select
          className="atm-select"
          value={presentation}
          onChange={(e) => setPresentation(e.target.value)}
          aria-label="Présentation"
        >
          <option value="sport">Calendrier Sport</option>
          <option value="heatmap">Heatmap</option>
          <option value="stats">Récapitulatif</option>
        </select>
        <button type="button" className="atm-chip" onClick={() => shiftMonths(-1)} aria-label="Mois précédent">
          ←
        </button>
        <button
          type="button"
          className="atm-chip"
          onClick={() => setAnchor(new Date())}
          aria-label="Aujourd'hui"
        >
          Aujourd&apos;hui
        </button>
        <button type="button" className="atm-chip" onClick={() => shiftMonths(1)} aria-label="Mois suivant">
          →
        </button>
      </div>

      <div className="atm-cal-totals">
        <span>
          {totalSessions} séance{totalSessions > 1 ? 's' : ''} sur la période
        </span>
        {months ? (
          <span>{months.reduce((a, m) => a + m.stats.totalReps, 0)} reps</span>
        ) : null}
      </div>

      {presentation === 'stats' && months ? (
        <div className="atm-cal-stats">
          {months.map((m) => (
            <div key={`${m.year}-${m.monthIndex}`}>
              <strong>{m.name}</strong> · {m.stats.sessions} séances · {m.stats.totalReps} reps
            </div>
          ))}
        </div>
      ) : null}

      {months && presentation !== 'stats' ? (
        <div className={`atm-cal-months atm-cal-months-${layout}`}>
          {months.map((m) => (
            <div key={`${m.year}-${m.monthIndex}`} className="atm-cal-month">
              <div className="atm-cal-month-head">
                <strong>{m.name}</strong>
                <span>{m.stats.sessions} séances</span>
              </div>
              <div className="atm-cal-weekdays" aria-hidden>
                {WEEK.map((w, i) => (
                  <span key={`${w}-${i}`}>{w}</span>
                ))}
              </div>
              <div className="atm-cal-sport-grid">
                {m.cells.map((cell) => {
                  if (cell.type === 'pad') {
                    return <div key={cell.key} className="atm-cal-sport-pad" />;
                  }
                  const style = sportCellStyle(cell.intensity, cell.isToday);
                  return (
                    <button
                      key={cell.key}
                      type="button"
                      className="atm-cal-sport-cell"
                      data-level={cell.intensity?.level || 0}
                      style={style}
                      title={`${cell.dateStr} · niv.${cell.intensity?.level || 0} · ${cell.intensity?.reps || 0} reps`}
                      onClick={() => {
                        setSelected(cell);
                        onSelectDay?.(cell);
                      }}
                    >
                      <span className="atm-cal-daynum">{cell.dayNum}</span>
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
      ) : null}

      {!months && fixtureAgg ? (
        <div className="atm-cal-grid" role="list" aria-label="Heatmap fixture">
          {fixtureAgg.days.map((d) => (
            <button
              key={d.date}
              type="button"
              className="atm-cal-cell"
              data-status={d.status}
              style={{ opacity: 0.35 + d.intensity * 0.65 }}
              title={`${d.date} · fixture`}
              onClick={() => setSelected({ dateStr: d.date, intensity: d })}
            />
          ))}
        </div>
      ) : null}

      {selected ? (
        <div className="atm-cal-day" role="status">
          <strong>{selected.dateStr || selected.date}</strong>
          <span>
            niveau {selected.intensity?.level ?? '—'} · {selected.intensity?.reps ?? selected.value ?? 0}{' '}
            reps
            {selected.intensity?.exercises != null ? ` · ${selected.intensity.exercises} exos` : ''}
          </span>
        </div>
      ) : null}
    </div>
  );
}
