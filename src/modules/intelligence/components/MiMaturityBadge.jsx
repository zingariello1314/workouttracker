import React from 'react';

const LABELS = {
  0: 'Non implémenté',
  1: 'Interface préparée',
  2: 'Interaction locale',
  3: 'Raccordée',
  4: 'Consolidée',
};

/** Badge honnête maturité 0–4 — ne confond pas avec la disponibilité. */
export default function MiMaturityBadge({ level = 0, compact = false }) {
  const n = Math.min(4, Math.max(0, Number(level) || 0));
  return (
    <span
      className={`mi-maturity mi-maturity--${n}${compact ? ' mi-maturity--compact' : ''}`}
      title={`Maturité ${n}/4 — ${LABELS[n]}`}
    >
      <span className="mi-mono">M{n}</span>
      {!compact ? <span className="mi-maturity__label">{LABELS[n]}</span> : null}
    </span>
  );
}
