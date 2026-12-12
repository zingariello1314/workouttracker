import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import './SemaineModule.css';
import { getWeekNumber, getDateStr, addDays } from '../../../../utils/dateUtils';
import {
  startOfIsoWeek,
  endOfIsoWeek,
  jumpToSameWeekdayInWeek,
  buildIsoWeekStrip,
  formatIsoWeekRangeLabel,
  centerChildInScrollContainer
} from '../../../../utils/sport/todayWeekNav';

const DN = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

const pad = (n) => String(n).padStart(2, '0');
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const startDay = (d) => {
  const x = new Date(d);
  x.setHours(12, 0, 0, 0);
  return x;
};
function weekProgress(sessions, mon, plannedPerWeek) {
  let done = 0;
  let part = 0;
  for (let i = 0; i < 7; i++) {
    const s = sessions[keyOf(addDays(mon, i))];
    if (s?.status === 'done') done += 1;
    else if (s?.status === 'part') part += 1;
  }
  const score = (done + 0.5 * part) / Math.max(1, plannedPerWeek);
  return { done, part, score: Math.min(1, score) };
}

function weekAvgLoad(sessions, mon, sun, todayYmd) {
  let sum = 0;
  let n = 0;
  for (let d = new Date(mon); d <= sun; d = addDays(d, 1)) {
    const ymd = keyOf(d);
    if (ymd > todayYmd) continue;
    const s = sessions[ymd];
    if (!s || s.status === 'rest') continue;
    if (s.status === 'miss') {
      sum += 0;
      n += 1;
    } else if (typeof s.load === 'number') {
      sum += s.load;
      n += 1;
    }
  }
  return n ? Math.round(sum / n) : null;
}

function resolveDayView(sessions, restDays, d, todayYmd) {
  const ymd = keyOf(d);
  const s = sessions[ymd];
  const isoWd = (d.getDay() + 6) % 7;
  if (s?.status === 'rest' || (!s && restDays.includes(isoWd))) {
    return { kind: 'rest', label: 'repos', pct: 0 };
  }
  if (ymd > todayYmd) return { kind: 'future', label: '', pct: 0 };
  if (!s) {
    if (ymd === todayYmd) return { kind: 'empty', label: '', pct: 0 };
    return { kind: 'miss', label: '–', pct: 0 };
  }
  if (s.status === 'done') return { kind: 'done', label: `${Math.round(s.load ?? 100)}%`, pct: Math.min(100, s.load ?? 100) };
  if (s.status === 'part') return { kind: 'part', label: `${Math.round(s.load ?? 0)}%`, pct: Math.min(100, s.load ?? 0) };
  if (s.status === 'miss') return { kind: 'miss', label: '–', pct: 0 };
  return { kind: 'empty', label: '', pct: 0 };
}

/**
 * Module Semaine — navigation + bilan + 7 jours.
 */
export default function SemaineModule({
  today,
  selectedDate,
  onSelectDate,
  onBeforeNavigate,
  sessions = {},
  weighIns = {},
  programNotes = {},
  onSaveProgramNote,
  plannedPerWeek = 6,
  restDays = [6],
  weeksBack = 52,
  weeksForward = 8
}) {
  const todayD = useMemo(() => startDay(today || new Date()), [today ? keyOf(startDay(today)) : 'now']); // eslint-disable-line react-hooks/exhaustive-deps
  const todayYmd = keyOf(todayD);
  const sel = useMemo(
    () => startDay(selectedDate || todayD),
    [selectedDate ? keyOf(startDay(selectedDate)) : todayYmd] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const selMon = startOfIsoWeek(sel);
  const selSun = endOfIsoWeek(sel);
  const selMonKey = keyOf(selMon);
  const thisMon = startOfIsoWeek(todayD);
  const thisMonKey = keyOf(thisMon);
  const isCurrentWeek = selMonKey === thisMonKey;
  const weekNo = getWeekNumber(selMon);
  const referenceYear = todayD.getFullYear();
  const selectedRangeLabel = formatIsoWeekRangeLabel(selMon, selSun, { referenceYear });

  const [showJump, setShowJump] = useState(false);
  const [jumpVal, setJumpVal] = useState('');
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const pillsRef = useRef(null);
  const pillRefs = useRef({});
  const lastCenteredKeyRef = useRef(null);
  const userPickedWeekRef = useRef(false);

  const weeks = useMemo(() => {
    const strip = buildIsoWeekStrip({
      anchorMonday: thisMon,
      weeksBack,
      weeksForward,
      referenceYear
    });
    return strip.map((w) => ({
      ...w,
      hasNote: Boolean(programNotes[w.key]),
      prog: weekProgress(sessions, w.mon, plannedPerWeek)
    }));
  }, [thisMonKey, weeksBack, weeksForward, referenceYear, sessions, plannedPerWeek, programNotes]); // eslint-disable-line react-hooks/exhaustive-deps

  // Positionne le bandeau uniquement quand la semaine sélectionnée change
  // (pas à chaque coche / save / re-render sessions).
  useLayoutEffect(() => {
    const container = pillsRef.current;
    const child = pillRefs.current[selMonKey];
    if (!container || !child) return undefined;

    const preferSmooth = userPickedWeekRef.current || lastCenteredKeyRef.current != null;
    const behavior =
      preferSmooth && typeof window !== 'undefined' &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
        ? 'smooth'
        : 'auto';

    let cancelled = false;
    // Instant du 1er centrage réussi (largeur non nulle) ; null tant que l'onglet est masqué.
    let centeredAt = null;
    const run = () => {
      if (cancelled) return;
      if (centerChildInScrollContainer(container, child, { behavior })) {
        lastCenteredKeyRef.current = selMonKey;
        userPickedWeekRef.current = false;
        if (centeredAt == null) centeredAt = Date.now();
      }
    };

    run();
    // 2e frame : largeur réelle après police / layout (évite bandeau collé à gauche au mount).
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(run);
    });
    // Onglet monté masqué / largeur 0 au 1er passage : on retente à chaque changement de taille
    // du conteneur tant que CETTE semaine n'a pas été centrée (clé = selMonKey → jamais de
    // recentrage lié à un save ou à un re-render de sessions).
    // Fenêtre de stabilisation bornée à 1,5 s APRÈS le 1er centrage réussi (polices) ; tant que le
    // conteneur est masqué (largeur 0) on attend sans limite. Passé la fenêtre : plus de recentrage.
    const withinSettle = () => centeredAt == null || Date.now() - centeredAt <= 1500;
    let userScrolled = false;
    const markUserScroll = () => {
      userScrolled = true;
    };
    container.addEventListener('wheel', markUserScroll, { passive: true });
    container.addEventListener('touchstart', markUserScroll, { passive: true });
    container.addEventListener('pointerdown', markUserScroll, { passive: true });
    let observer = null;
    if (typeof ResizeObserver === 'function') {
      let lastWidth = null;
      observer = new ResizeObserver(() => {
        if (cancelled || userScrolled) {
          observer?.disconnect();
          return;
        }
        const width = Math.round(container.getBoundingClientRect().width);
        const widthChanged = lastWidth !== width;
        lastWidth = width;
        // Largeur du conteneur modifiée (mise en page : onglet affiché, colonne, fenêtre) →
        // recentrage légitime même tardif. Taille d'un enfant (polices) → fenêtre bornée seulement.
        // Un save/re-render de sessions ne change ni l'un ni l'autre → aucun recentrage.
        if (widthChanged || withinSettle()) run();
      });
      observer.observe(container);
      observer.observe(child);
      if (container.firstElementChild) observer.observe(container.firstElementChild);
    }
    // Polices web : la largeur des pills change après chargement → un dernier recentrage initial.
    const fontsReady = typeof document !== 'undefined' ? document.fonts?.ready : null;
    if (fontsReady) {
      fontsReady
        .then(() => {
          if (!cancelled && !userScrolled && withinSettle()) run();
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      observer?.disconnect();
      container.removeEventListener('wheel', markUserScroll);
      container.removeEventListener('touchstart', markUserScroll);
      container.removeEventListener('pointerdown', markUserScroll);
    };
  }, [selMonKey]);

  const note = programNotes[selMonKey] || '';

  const stats = useMemo(() => {
    const { done, part } = weekProgress(sessions, selMon, plannedPerWeek);
    let weigh = 0;
    for (let i = 0; i < 7; i++) {
      if (weighIns[keyOf(addDays(selMon, i))]) weigh += 1;
    }
    const avg = weekAvgLoad(sessions, selMon, selSun, todayYmd);
    const prevMon = addDays(selMon, -7);
    const prevSun = addDays(selMon, -1);
    const prevAvg = weekAvgLoad(sessions, prevMon, prevSun, todayYmd);
    const delta = avg != null && prevAvg != null ? avg - prevAvg : null;
    return { done, part, weigh, avg, delta };
  }, [sessions, selMon, selSun, plannedPerWeek, weighIns, todayYmd]);

  const guard = () => (typeof onBeforeNavigate === 'function' ? onBeforeNavigate() !== false : true);

  const selectDate = (d) => {
    if (!guard()) return;
    let next = startDay(d);
    if (keyOf(next) > todayYmd) next = todayD;
    // Changement de jour : recentrer seulement si la semaine ISO change (effet via selMonKey).
    userPickedWeekRef.current = true;
    onSelectDate?.(next);
  };

  const goWeek = (delta) => {
    if (!guard()) return;
    const targetMon = addDays(selMon, delta * 7);
    if (delta > 0 && keyOf(targetMon) > thisMonKey) return;
    const oldest = addDays(thisMon, -weeksBack * 7);
    if (keyOf(targetMon) < keyOf(oldest)) return;
    userPickedWeekRef.current = true;
    const next = jumpToSameWeekdayInWeek(sel, targetMon, todayD);
    onSelectDate?.(next);
  };

  const goCurrentWeek = () => {
    if (!guard()) return;
    userPickedWeekRef.current = true;
    onSelectDate?.(todayD);
  };

  const pickWeek = (mon, isFuture = false) => {
    if (!guard()) return;
    if (isFuture) {
      userPickedWeekRef.current = true;
      onSelectDate?.(todayD);
      return;
    }
    userPickedWeekRef.current = true;
    const next = jumpToSameWeekdayInWeek(sel, mon, todayD);
    onSelectDate?.(next);
  };

  const onJumpDate = (value) => {
    if (!value) return;
    const d = startDay(new Date(`${value}T12:00:00`));
    if (Number.isNaN(d.getTime())) return;
    const oldest = addDays(thisMon, -weeksBack * 7);
    if (keyOf(d) < keyOf(oldest) || keyOf(d) > todayYmd) return;
    if (!guard()) return;
    onSelectDate?.(d);
    setShowJump(false);
  };

  const openNote = () => {
    setNoteDraft(note);
    setEditingNote(true);
  };

  const saveNote = () => {
    const trimmed = String(noteDraft || '').trim();
    onSaveProgramNote?.(selMonKey, trimmed || null);
    setEditingNote(false);
  };

  const removeNote = () => {
    onSaveProgramNote?.(selMonKey, null);
    setEditingNote(false);
    setNoteDraft('');
  };

  const canNext = selMonKey < thisMonKey;
  const canPrev = selMonKey > keyOf(addDays(thisMon, -weeksBack * 7));

  return (
    <section className="wk" aria-label="Navigation semaine">
      <div className="wk-main">
        <span className="wk-eyebrow">Semaine</span>
        <div className="wk-strip">
          <button type="button" className="wk-sq" disabled={!canPrev} onClick={() => goWeek(-1)} aria-label="Semaine précédente">
            ‹
          </button>
          <div className="wk-pills" ref={pillsRef} role="list">
            {weeks.map((w) => {
              const pct = Math.round(w.prog.score * 100);
              const barCls = pct >= 90 ? 'full' : pct >= 40 ? 'mid' : '';
              const selected = w.key === selMonKey;
              const cls = [
                'wk-pill',
                selected && 'on',
                w.isLive && 'live',
                w.isFuture && 'future'
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <button
                  key={w.key}
                  type="button"
                  role="listitem"
                  ref={(el) => {
                    pillRefs.current[w.key] = el;
                  }}
                  className={cls}
                  onClick={() => pickWeek(w.mon, w.isFuture)}
                  aria-pressed={selected}
                  aria-current={w.isLive ? 'true' : undefined}
                  title={
                    w.isFuture
                      ? 'Semaine à venir'
                      : w.isLive
                        ? 'Semaine en cours'
                        : `Semaine ${w.weekNo}`
                  }
                >
                  <span className="wk-lbl">
                    <b>S{w.weekNo}</b>
                    <span className="wk-rg">{w.range}</span>
                    {w.isLive ? <i className="wk-live" title="Semaine en cours" /> : null}
                    {w.hasNote ? <i className="wk-chg" title="Programme modifié" /> : null}
                  </span>
                  <span className="wk-pg" aria-hidden="true">
                    <i className={barCls} style={{ width: `${w.isFuture ? 0 : pct}%` }} />
                  </span>
                </button>
              );
            })}
          </div>
          <button type="button" className="wk-sq" disabled={!canNext} onClick={() => goWeek(1)} aria-label="Semaine suivante">
            ›
          </button>
        </div>
        <button type="button" className="wk-btn" disabled={isCurrentWeek} onClick={goCurrentWeek}>
          Cette semaine
        </button>
      </div>

      <div className="wk-info">
        <span className="wk-ttl">
          Semaine {weekNo}
          {isCurrentWeek ? ' · en cours' : ''}
        </span>
        <span>{selectedRangeLabel}</span>
        <span>
          <b>
            {stats.done + stats.part} / {plannedPerWeek}
          </b>{' '}
          séances avec au moins un exercice coché
          {' · '}
          <b>{stats.done}</b>
          {` séance${stats.done > 1 ? 's' : ''} complète${stats.done > 1 ? 's' : ''}`}
        </span>
        {stats.avg != null ? (
          <span>
            Charge moyenne <b>{stats.avg}%</b>
            {stats.delta != null ? (
              <span className={stats.delta >= 0 ? 'wk-dn' : 'wk-up'}>
                {' '}
                ({stats.delta >= 0 ? '+' : ''}
                {stats.delta} pts vs S{getWeekNumber(addDays(selMon, -7))})
              </span>
            ) : null}
          </span>
        ) : null}
        <span>
          <b>{stats.weigh} / 7</b> pesées
        </span>
      </div>

      {note ? (
        <button type="button" className="wk-lnk wk-blue" onClick={openNote} style={{ justifySelf: 'start' }}>
          Programme modifié : {note}
        </button>
      ) : null}

      {!isCurrentWeek ? (
        <div className="wk-past">
          Semaine passée : tu peux ajouter ou corriger une séance. Elle garde sa vraie date et met à jour les analyses de
          cette semaine.
        </div>
      ) : null}

      <div className="wk-days" role="group" aria-label="Jours autour de la date sélectionnée">
        {Array.from({ length: 7 }, (_, i) => {
          // Fenêtre glissante : J−3 … J … J+3 (centré sur le jour sélectionné)
          const d = addDays(sel, i - 3);
          const ymd = keyOf(d);
          const view = resolveDayView(sessions, restDays, d, todayYmd);
          const future = ymd > todayYmd;
          const dow = (d.getDay() + 6) % 7;
          const cls = [
            'wk-d',
            view.kind === 'done' && 'done',
            view.kind === 'part' && 'part',
            view.kind === 'rest' && 'rest',
            ymd === todayYmd && 'is-today',
            ymd === keyOf(sel) && 'sel'
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <button
              key={ymd}
              type="button"
              className={cls}
              disabled={future}
              onClick={() => selectDate(d)}
              aria-pressed={ymd === keyOf(sel)}
            >
              <span className="wk-n">
                {DN[dow]} {d.getDate()}
              </span>
              <span className="wk-v">{view.label}</span>
              <span className="wk-bar" aria-hidden="true">
                <i style={{ width: `${view.pct}%` }} />
              </span>
            </button>
          );
        })}
      </div>

      <div className="wk-tools">
        <button type="button" className="wk-lnk" onClick={() => setShowJump((v) => !v)}>
          Aller à une date
        </button>
        {showJump ? (
          <input
            type="date"
            className="wk-input"
            max={todayYmd}
            min={getDateStr(addDays(thisMon, -weeksBack * 7))}
            value={jumpVal}
            onChange={(e) => {
              setJumpVal(e.target.value);
              userPickedWeekRef.current = true;
              onJumpDate(e.target.value);
            }}
          />
        ) : null}

        {!editingNote ? (
          <button type="button" className="wk-lnk" onClick={openNote}>
            {note ? 'Modifier la note de programme' : 'Noter un changement de programme'}
          </button>
        ) : (
          <>
            <input
              className="wk-input wk-note"
              value={noteDraft}
              placeholder="Ex. Nouvelle répartition pousser / tirer"
              onChange={(e) => setNoteDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveNote();
              }}
            />
            <button type="button" className="wk-btn wk-btn-s" onClick={saveNote}>
              Enregistrer
            </button>
            {note ? (
              <button type="button" className="wk-lnk" onClick={removeNote}>
                Retirer
              </button>
            ) : (
              <button type="button" className="wk-lnk" onClick={() => setEditingNote(false)}>
                Annuler
              </button>
            )}
          </>
        )}

        <div className="wk-legend">
          <span>
            <i className="wk-live" /> Semaine en cours
          </span>
          <span>
            <i className="wk-chg" /> Programme modifié
          </span>
        </div>
      </div>
    </section>
  );
}
