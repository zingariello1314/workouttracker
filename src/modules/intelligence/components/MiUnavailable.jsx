import React from 'react';

export default function MiUnavailable({ title, children, phase }) {
  return (
    <div className="mi-unavailable" role="status">
      <strong>{title}</strong>
      {typeof children === 'string' ? <p>{children}</p> : children}
      {phase ? <div className="mi-phase">Préparé pour {phase} — non opérationnel.</div> : null}
    </div>
  );
}
