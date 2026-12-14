import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { resolveAdaptiveLayout } from '../widgetSizing.js';
import { formatAtmospherePrescriptionLine } from '../formatAtmospherePrescription.js';

function localYmd(d = new Date()) {
  const x = new Date(d);
  x.setHours(12, 0, 0, 0);
  const y = x.getFullYear();
  const m = String(x.getMonth() + 1).padStart(2, '0');
  const day = String(x.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseYmdLocal(ymd) {
  const [y, m, d] = String(ymd || '').split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d, 12, 0, 0, 0);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function formatSessionDateLabel(ymd, todayYmd) {
  if (!ymd) return '—';
  if (ymd === todayYmd) return "Aujourd'hui";
  const dt = parseYmdLocal(ymd);
  if (!dt) return ymd;
  return dt.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

/**
 * Séance — données canoniques ; date métier via onSessionDateChange (Workout.changeSessionCalendarDate).
 * Distingue date civile locale et horodatage réel de sauvegarde (savedAt ISO).
 */
export default function AtmosphereSessionWidget({
  session,
  auth = { canMutate: false, allowPersist: false },
  availability = null,
  sportBundle = null,
  emptyPolicy = 'keep',
  onChange,
  surface = 'glass',
  detail = 'auto',
  onRequestExceptional,
  onRetry = null,
  sessionDate = null,
  onSessionDateChange = null,
  isSessionDraftDirty = false
}) {
  const rootRef = useRef(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [notice, setNotice] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [saving, setSaving] = useState(false);

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (!cr) return;
      setBox((p) =>
        Math.abs(p.w - cr.width) < 2 && Math.abs(p.h - cr.height) < 2
          ? p
          : { w: cr.width, h: cr.height }
      );
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const density = useMemo(() => {
    if (detail && detail !== 'auto') return detail;
    const adaptive = resolveAdaptiveLayout('sessionToday', 'compact', { w: box.w, h: box.h });
    return adaptive.density;
  }, [detail, box.h, box.w]);

  const todayYmd = useMemo(() => localYmd(new Date()), []);
  const activeYmd = sessionDate || session?.date || todayYmd;
  const isViewingToday = activeYmd === todayYmd;
  const canNavDate = typeof onSessionDateChange === 'function';

  const confirmLeaveDraft = useCallback(() => {
    if (!isSessionDraftDirty) return true;
    return window.confirm(
      'Des modifications ne sont pas enregistrées. Changer de jour quand même ? (Utilise « Enregistrer » pour garder la séance du jour affiché.)'
    );
  }, [isSessionDraftDirty]);

  const shiftDay = useCallback(
    (delta) => {
      if (!canNavDate) return;
      const cur = parseYmdLocal(activeYmd) || new Date();
      cur.setDate(cur.getDate() + delta);
      cur.setHours(12, 0, 0, 0);
      const next = localYmd(cur);
      if (delta > 0 && next > todayYmd) return;
      if (next === activeYmd) return;
      if (!confirmLeaveDraft()) return;
      onSessionDateChange(next, { reason: delta < 0 ? 'prev' : 'next' });
    },
    [activeYmd, canNavDate, confirmLeaveDraft, onSessionDateChange, todayYmd]
  );

  const goToday = useCallback(() => {
    if (!canNavDate || isViewingToday) return;
    if (!confirmLeaveDraft()) return;
    onSessionDateChange(todayYmd, { reason: 'today' });
  }, [canNavDate, confirmLeaveDraft, isViewingToday, onSessionDateChange, todayYmd]);

  const goYesterday = useCallback(() => {
    if (!canNavDate) return;
    const y = parseYmdLocal(todayYmd) || new Date();
    y.setDate(y.getDate() - 1);
    const ymd = localYmd(y);
    if (ymd === activeYmd) return;
    if (!confirmLeaveDraft()) return;
    onSessionDateChange(ymd, { reason: 'yesterday' });
  }, [activeYmd, canNavDate, confirmLeaveDraft, onSessionDateChange, todayYmd]);

  const pickDate = useCallback(
    (value) => {
      if (!canNavDate || !value) return;
      if (value > todayYmd) return;
      if (value === activeYmd) return;
      if (!confirmLeaveDraft()) return;
      onSessionDateChange(value, { reason: 'picker' });
    },
    [activeYmd, canNavDate, confirmLeaveDraft, onSessionDateChange, todayYmd]
  );

  const avail =
    availability ||
    sportBundle?.availability ||
    (session ? 'available' : sportBundle ? sportBundle.mode || 'source_unavailable' : 'loading');
  const sourceUnavailable =
    !session &&
    avail !== 'available' &&
    avail !== 'empty_history' &&
    sportBundle?.mode !== 'canonical-readonly';

  const dateNav = canNavDate ? (
    <div className="atm-session-date-nav" data-testid="atm-session-date-nav" role="group" aria-label="Date de la séance">
      <button type="button" className="atm-chip" onClick={() => shiftDay(-1)} aria-label="Jour précédent">
        ‹
      </button>
      <div className="atm-session-date-center">
        <strong data-testid="atm-session-date-label">{formatSessionDateLabel(activeYmd, todayYmd)}</strong>
        <span className="atm-session-date-ymd">{activeYmd}</span>
        {!isViewingToday ? (
          <button type="button" className="atm-session-date-today" onClick={goToday}>
            Revenir à aujourd&apos;hui
          </button>
        ) : null}
      </div>
      <button
        type="button"
        className="atm-chip"
        onClick={() => shiftDay(1)}
        disabled={isViewingToday}
        aria-label="Jour suivant"
      >
        ›
      </button>
      <div className="atm-session-date-shortcuts">
        <button type="button" className="atm-chip" onClick={goYesterday}>
          Hier
        </button>
        <button type="button" className="atm-chip" onClick={goToday} disabled={isViewingToday}>
          Aujourd&apos;hui
        </button>
        <label className="atm-session-date-picker">
          <span className="sr-only">Choisir une date</span>
          <input
            type="date"
            max={todayYmd}
            value={activeYmd}
            onChange={(e) => pickDate(e.target.value)}
            data-testid="atm-session-date-input"
          />
        </label>
      </div>
    </div>
  ) : null;

  if (sourceUnavailable) {
    if (emptyPolicy === 'hide') return null;
    const msg = sportBundle?.userMessage;
    return (
      <div
        className={`atm-sport-widget atm-session-unavailable${emptyPolicy === 'compact' ? ' is-compact' : ''}`}
        data-surface={surface}
        data-availability={avail}
        data-testid="atm-session-widget"
      >
        {dateNav}
        <strong>{msg?.title || 'Impossible d’accéder à tes données Sport.'}</strong>
        <p>{msg?.body || 'La séance du jour ne peut pas être confirmée tant que la source est indisponible.'}</p>
        <button
          type="button"
          className="atm-chip"
          onClick={() => {
            if (typeof onRetry === 'function') onRetry();
            else window.dispatchEvent(new CustomEvent('atm-sport-retry'));
          }}
        >
          Réessayer
        </button>
      </div>
    );
  }

  if (!session) {
    if (emptyPolicy === 'hide') return null;
    const ctxMissing =
      !sportBundle?.programContext?.programId &&
      (sportBundle?.programContext?.source === 'missing' ||
        sportBundle?.programContext?.source === 'none' ||
        sportBundle?.mode === 'canonical-readonly');
    return (
      <div
        className={`atm-sport-widget atm-session-empty${emptyPolicy === 'compact' ? ' is-compact' : ''}`}
        data-surface={surface}
        data-availability="available"
        data-empty-reason={ctxMissing ? 'program-context' : 'no-session'}
        data-testid="atm-session-widget"
        data-session-date={activeYmd}
      >
        {dateNav}
        <em>{ctxMissing ? 'Programme non résolu' : 'Aucune séance prévue'}</em>
        <small>
          {ctxMissing
            ? 'Contexte programme indisponible (PROG-05) — pas un jour de repos confirmé.'
            : `Source Sport disponible — ${activeYmd} sans séance planifiée.`}
        </small>
        {ctxMissing ? (
          <button
            type="button"
            className="atm-chip"
            onClick={() => {
              if (typeof onRetry === 'function') onRetry();
              else window.dispatchEvent(new CustomEvent('atm-sport-retry'));
            }}
          >
            Réessayer
          </button>
        ) : null}
      </div>
    );
  }

  if (session.contextMissing && (!session.exercises || session.exercises.length === 0)) {
    if (emptyPolicy === 'hide') return null;
    return (
      <div
        className={`atm-sport-widget atm-session-empty is-compact`}
        data-surface={surface}
        data-empty-reason="program-context"
        data-testid="atm-session-widget"
        data-session-date={activeYmd}
      >
        {dateNav}
        <em>Programme non résolu</em>
        <small>Divergence possible Sport/Atmosphere — recharger le contexte.</small>
        <button
          type="button"
          className="atm-chip"
          onClick={() => window.dispatchEvent(new CustomEvent('atm-sport-retry'))}
        >
          Réessayer
        </button>
      </div>
    );
  }

  const canMutate = Boolean(auth?.canMutate);
  const allowPersist = Boolean(auth?.allowPersist);
  const source = session.source || 'fixture';
  const exercises = session.exercises || [];

  const rowBudget = Math.max(1, Math.floor((Math.max(box.h, 120) - 72) / (density === 'extended' ? 56 : 40)));
  const visible = exercises;
  const scrollHint = exercises.length > rowBudget;

  const patchExercise = (id, patch) => {
    if (!canMutate) {
      setNotice('Mutation refusée (session non autorisée)');
      return;
    }
    const next = {
      ...session,
      date: activeYmd,
      status: 'modified',
      exercises: exercises.map((ex) => (ex.id === id ? { ...ex, ...patch } : ex))
    };
    const done = next.exercises.filter((e) => e.checked).length;
    next.progress = { done, total: next.exercises.length };
    onChange?.(next);
  };

  const applyAutofill = (ex) => {
    if (!canMutate || !ex.autofill) return;
    patchExercise(ex.id, {
      checked: true,
      autofill: false,
      sets: (ex.sets || []).map((s) => ({ ...s, done: true }))
    });
    setNotice(`Autofill proposé · ${ex.name} (non enregistré)`);
  };

  const save = async () => {
    if (!canMutate) {
      setNotice('Enregistrement refusé');
      return;
    }
    if (!allowPersist) {
      onChange?.({ ...session, date: activeYmd, status: 'draft', savedAt: null });
      setNotice(`Brouillon local · ${activeYmd} — pas d’écriture sur le profil (porte mutation)`);
      return;
    }
    setSaving(true);
    try {
      // savedAt = horodatage réel ; date = jour métier civil local
      onChange?.({
        ...session,
        date: activeYmd,
        status: 'saved',
        savedAt: new Date().toISOString()
      });
      setNotice(`Enregistré · séance du ${activeYmd}`);
    } finally {
      setSaving(false);
    }
  };

  const saveLabel = saving
    ? '…'
    : allowPersist
      ? isViewingToday
        ? "Enregistrer aujourd'hui"
        : `Enregistrer · ${activeYmd}`
      : `Brouillon · ${activeYmd}`;

  return (
    <div
      ref={rootRef}
      className="atm-sport-widget atm-session"
      data-density={density}
      data-surface={surface}
      data-source={source}
      data-testid="atm-session-widget"
      data-session-date={activeYmd}
      data-session-today={isViewingToday ? '1' : '0'}
    >
      {dateNav}
      <header className="atm-sport-head">
        <div>
          <strong>{session.programName}</strong>
          <small>
            {activeYmd} · {session.progress?.done}/{session.progress?.total}
            {session.restDay ? ' · repos / hors programme' : ''}
          </small>
        </div>
        <span className="atm-sport-badge" data-status={session.status}>
          {source === 'active-program' || source === 'canonical-readonly' ? 'programme' : session.status}
        </span>
        {!canMutate ? (
          <span className="atm-session-mode" title="Lecture seule">
            Consultation
          </span>
        ) : null}
      </header>

      <ul className="atm-session-list" data-scroll={scrollHint ? '1' : '0'}>
        {visible.map((ex) => {
          const open = expandedId === ex.id || density === 'extended';
          return (
            <li key={ex.id} className="atm-session-row" data-checked={ex.checked ? '1' : '0'}>
              <button
                type="button"
                className="atm-session-check"
                data-testid={`atm-session-check-${ex.id}`}
                disabled={!canMutate}
                aria-pressed={ex.checked}
                onClick={() => patchExercise(ex.id, { checked: !ex.checked })}
              >
                {ex.checked ? '✓' : '○'}
              </button>
              <button
                type="button"
                className="atm-session-meta atm-session-meta-btn"
                onClick={() => setExpandedId((id) => (id === ex.id ? null : ex.id))}
              >
                <strong>
                  {ex.name}
                  {ex.exceptional ? ' · exceptionnel' : ''}
                </strong>
                <small className="atm-session-rx">{formatAtmospherePrescriptionLine(ex)}</small>
                {open && Array.isArray(ex.sets) && ex.sets.length ? (
                  <div className="atm-session-sets">
                    {ex.sets.map((s, i) => (
                      <span key={i} data-done={s.done ? '1' : '0'}>
                        {s.reps}
                        {s.unit || ''}
                        {s.weight != null ? ` × ${s.weight}kg` : ''}
                      </span>
                    ))}
                  </div>
                ) : null}
              </button>
              {density !== 'compact' && ex.autofill && canMutate ? (
                <button type="button" className="atm-chip" onClick={() => applyAutofill(ex)}>
                  Autofill
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>

      <div className="atm-sport-actions">
        {onRequestExceptional ? (
          <button type="button" className="atm-chip" disabled={!canMutate} onClick={onRequestExceptional}>
            + Exceptionnel
          </button>
        ) : null}
        <button
          type="button"
          className="atm-btn atm-btn-primary"
          disabled={!canMutate || saving}
          onClick={save}
          data-testid="atm-session-save"
          data-session-date={activeYmd}
        >
          {saveLabel}
        </button>
      </div>
      {notice ? <p className="atm-sport-notice">{notice}</p> : null}
    </div>
  );
}
