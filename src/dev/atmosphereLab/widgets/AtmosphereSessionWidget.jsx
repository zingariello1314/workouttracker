import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';

/**
 * Séance d'aujourd'hui — données canoniques en lecture, brouillon local si mutation autorisée.
 * Pas d'écriture profil tant que auth.allowPersist !== true.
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
  onRetry = null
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
    if (box.h < 160 || box.w < 220) return 'compact';
    if (box.h > 420 && box.w > 280) return 'extended';
    return 'standard';
  }, [detail, box.h, box.w]);

  const avail =
    availability ||
    sportBundle?.availability ||
    (session ? 'available' : sportBundle ? sportBundle.mode || 'source_unavailable' : 'loading');
  const sourceUnavailable =
    !session &&
    avail !== 'available' &&
    avail !== 'empty_history' &&
    sportBundle?.mode !== 'canonical-readonly';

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
    return (
      <div
        className={`atm-sport-widget${emptyPolicy === 'compact' ? ' is-compact' : ''}`}
        data-surface={surface}
        data-availability="available"
        data-testid="atm-session-widget"
      >
        <em>Aucune séance prévue</em>
        <small>Source Sport disponible — jour sans séance planifiée.</small>
      </div>
    );
  }

  const canMutate = Boolean(auth?.canMutate);
  const allowPersist = Boolean(auth?.allowPersist);
  const source = session.source || 'fixture';
  const exercises = session.exercises || [];

  // SIZE-07 : utiliser la hauteur — ne pas masquer d'exercices s'il reste de la place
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
      onChange?.({ ...session, status: 'draft', savedAt: null });
      setNotice('Brouillon local — pas d’écriture sur le profil (porte mutation)');
      return;
    }
    setSaving(true);
    try {
      onChange?.({ ...session, status: 'saved', savedAt: new Date().toISOString() });
      setNotice('Enregistré');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      ref={rootRef}
      className="atm-sport-widget atm-session"
      data-density={density}
      data-surface={surface}
      data-source={source}
      data-testid="atm-session-widget"
    >
      <header className="atm-sport-head">
        <div>
          <strong>{session.programName}</strong>
          <small>
            {session.date} · {session.progress?.done}/{session.progress?.total}
            {session.restDay ? ' · repos / hors programme' : ''}
          </small>
        </div>
        <span className="atm-sport-badge" data-status={session.status}>
          {source === 'active-program' || source === 'canonical-readonly' ? 'programme' : session.status}
        </span>
      </header>

      <ul className="atm-session-list" data-scroll={scrollHint ? '1' : '0'}>
        {visible.map((ex) => {
          const open = expandedId === ex.id || density === 'extended';
          return (
            <li key={ex.id} className="atm-session-row" data-checked={ex.checked ? '1' : '0'}>
              <button
                type="button"
                className="atm-session-check"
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
                {density !== 'compact' ? (
                  <small>
                    {ex.variant}
                    {ex.autofill ? ' · autofill proposé' : ''}
                  </small>
                ) : null}
                {open && Array.isArray(ex.sets) && ex.sets.length ? (
                  <div className="atm-session-sets">
                    {ex.sets.map((s, i) => (
                      <span key={i} data-done={s.done ? '1' : '0'}>
                        {s.reps}
                        {s.unit || ''}
                        {s.weight != null ? `×${s.weight}` : ''}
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
        >
          {saving ? '…' : allowPersist ? 'Enregistrer' : 'Brouillon'}
        </button>
      </div>
      {notice ? <p className="atm-sport-notice">{notice}</p> : null}
    </div>
  );
}
