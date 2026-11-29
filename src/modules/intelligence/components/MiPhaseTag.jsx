import React from 'react';

export default function MiPhaseTag({ phase, note }) {
  if (!phase) return null;
  return (
    <span className="mi-phase-tag mi-mono" title={note || ''}>
      {phase}
    </span>
  );
}
