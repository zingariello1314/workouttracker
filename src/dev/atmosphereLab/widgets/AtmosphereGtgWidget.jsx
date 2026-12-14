import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { resolveAdaptiveLayout } from '../widgetSizing.js';

export default function AtmosphereGtgWidget({
  gtg,
  auth = { canMutate: false },
  onChange,
  surface = 'glass'
}) {
  const rootRef = useRef(null);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (!cr) return;
      setBox({ w: cr.width, h: cr.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const adaptive = useMemo(
    () => resolveAdaptiveLayout('gtg', 'extended', { w: box.w, h: box.h }),
    [box.w, box.h]
  );

  if (!gtg || gtg.source === 'unavailable') {
    return (
      <div className="atm-sport-widget" data-surface={surface}>
        <em>GTG indisponible</em>
      </div>
    );
  }

  const density = adaptive.density;
  const source = gtg.source || 'fixture';

  const toggleSlot = (exerciseId) => {
    if (!auth?.canMutate) return;
    onChange?.({
      ...gtg,
      exercises: gtg.exercises.map((ex) => {
        if (String(ex.id) !== String(exerciseId)) return ex;
        // Passages ad hoc autorisés même sans créneau planifié (parité Sport).
        const cap = Math.max(1, Number(ex.plannedSlots) || 0);
        const doneSlots = Math.min(cap, (Number(ex.doneSlots) || 0) + 1);
        const plannedReps = Math.max(1, Number(ex.plannedReps) || 1);
        const ratio = doneSlots / cap;
        return {
          ...ex,
          doneSlots,
          doneReps: Math.max(1, Math.round(plannedReps * ratio))
        };
      })
    });
  };

  return (
    <div
      ref={rootRef}
      className="atm-sport-widget atm-gtg"
      data-density={density}
      data-layout={adaptive.layout}
      data-surface={surface}
      data-testid="atm-gtg-widget"
    >
      <header className="atm-sport-head">
        <div>
          <strong>GTG</strong>
          <small>indépendant du renforcement</small>
        </div>
        <span className="atm-sport-badge">
          {source === 'canonical-readonly' ? 'canonique' : 'fixture'}
        </span>
      </header>
      <ul className="atm-gtg-list">
        {(gtg.exercises || []).map((ex) => (
          <li key={ex.id} className="atm-gtg-row">
            <div className="atm-gtg-meta">
              <strong>{ex.label}</strong>
              <small className="atm-gtg-counters">
                <span>
                  {ex.doneSlots}/{ex.plannedSlots} passages
                </span>
                <span>
                  {ex.doneReps}/{ex.plannedReps} {ex.unit || 'reps'}
                </span>
              </small>
              {density === 'extended' && ex.nextWindow ? (
                <small>Prochaine plage · {ex.nextWindow}</small>
              ) : null}
            </div>
            <button
              type="button"
              className="atm-chip"
              data-testid={`atm-gtg-pass-${ex.id}`}
              data-density={density}
              disabled={!auth?.canMutate}
              onClick={() => toggleSlot(ex.id)}
              title={
                auth?.canMutate
                  ? 'Ajouter un passage (brouillon)'
                  : 'Lecture seule — porte mutation'
              }
              aria-label="Ajouter un passage GTG"
            >
              {density === 'compact' ? '+' : '+ Passage'}
            </button>
          </li>
        ))}
      </ul>
      {!gtg.exercises?.length ? (
        <em className="atm-sport-notice">Aucun exercice GTG sélectionné</em>
      ) : null}
    </div>
  );
}
