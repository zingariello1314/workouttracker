import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { resolveAdaptiveLayout } from '../widgetSizing.js';

export default function AtmosphereChallengesWidget({
  challenges = [],
  auth = { canMutate: false },
  onChange,
  surface = 'glass',
  showCompleted = false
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
    () => resolveAdaptiveLayout('challenges', 'compact', { w: box.w, h: box.h }),
    [box.w, box.h]
  );
  const density = adaptive.density;
  const list = useMemo(
    () => (challenges || []).filter((c) => showCompleted || c.status !== 'completed'),
    [challenges, showCompleted]
  );
  // Afficher autant que la hauteur le permet — pas de coupe arbitraire à 1
  const rowH = density === 'extended' ? 64 : density === 'compact' ? 44 : 52;
  const maxRows = Math.max(1, Math.floor((Math.max(box.h, 100) - 48) / rowH));
  const visible = list.slice(0, maxRows);
  const hiddenCount = Math.max(0, list.length - visible.length);
  const source = challenges?.[0]?.source || (challenges?.length ? 'fixture' : 'empty');

  const bump = (id, delta) => {
    if (!auth?.canMutate) return;
    // Une seule source de vérité pour l’incrément : progress absolu dérivé du snapshot affiché.
    // La persistance isolée écrit ce progress (setChallengeProgress), sans rejouer un delta IDB.
    const nextList = challenges.map((c) => {
      if (String(c.id) !== String(id)) return c;
      if (c.mode !== 'manual') return c;
      const target = Number(c.target || c.targetValue || c.quota || 1);
      const progress = Math.max(0, Math.min(target, (Number(c.progress) || 0) + delta));
      return {
        ...c,
        progress,
        status: progress >= target ? 'completed' : 'active'
      };
    });
    onChange?.(nextList);
  };

  return (
    <div
      ref={rootRef}
      className="atm-sport-widget atm-challenges"
      data-density={density}
      data-layout={adaptive.layout}
      data-surface={surface}
      data-testid="atm-challenges-widget"
    >
      <header className="atm-sport-head">
        <strong>Défis</strong>
        <span className="atm-sport-badge">
          {source === 'canonical-readonly' ? 'canonique' : 'fixture'}
          {hiddenCount > 0 ? ` · +${hiddenCount}` : ''}
        </span>
      </header>
      {!list.length ? (
        <em className="atm-sport-notice">Aucun défi actif</em>
      ) : (
        <ul className="atm-challenge-list">
          {visible.map((c) => {
            const pct = Math.min(100, Math.round((100 * (c.progress || 0)) / Math.max(1, c.target)));
            return (
              <li key={c.id} className="atm-challenge-row" data-status={c.status}>
                <div className="atm-challenge-meta">
                  <strong>{c.title}</strong>
                  <small>
                    {c.progress}/{c.target}
                    {c.unit ? ` ${c.unit}` : ''}
                    {c.mode === 'auto' ? ' · automatique' : c.mode === 'manual' ? ' · manuel' : ''}
                  </small>
                  <div className="atm-challenge-bar" aria-hidden>
                    <i style={{ width: `${pct}%` }} />
                  </div>
                </div>
                {c.mode === 'manual' && auth?.canMutate ? (
                  <div className="atm-chip-row" data-density={density}>
                    <button type="button" className="atm-chip" data-testid={`atm-challenge-plus-${c.id}`} onClick={() => bump(c.id, 1)}>
                      +1
                    </button>
                    <button type="button" className="atm-chip" data-testid={`atm-challenge-minus-${c.id}`} onClick={() => bump(c.id, -1)}>
                      −1
                    </button>
                  </div>
                ) : c.mode === 'auto' ? (
                  <span className="atm-sport-badge" title="Validation automatique — pas de mutation manuelle">
                    auto
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      {list.length > visible.length ? (
        <p className="atm-sport-notice">+{list.length - visible.length} autres</p>
      ) : null}
    </div>
  );
}
