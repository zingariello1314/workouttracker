import React from 'react';

export default function MiEmptyState({
  title = 'Rien pour le moment',
  children,
  phase = null,
  action = null,
}) {
  return (
    <div className="mi-empty-state mi-empty-state--structured">
      {phase ? <p className="mi-kicker">Phase {phase}</p> : null}
      <h3 className="mi-title mi-title--panel">{title}</h3>
      <div className="mi-empty-quiet">{children}</div>
      {action}
    </div>
  );
}
