import React from 'react';

/**
 * Grammaire visuelle préparée (MA5 bis) — rendu contrôlé uniquement.
 * Fixtures synthétiques doivent passer `demo={true}`.
 * Aucune exécution de HTML/JS issu du modèle.
 */

export function MiTextBlock({ children }) {
  return <div className="mi-rb mi-rb--text">{children}</div>;
}

export function MiIndicatorBlock({ label, value, unit, demo = false }) {
  return (
    <div className={`mi-rb mi-rb--indicator${demo ? ' mi-rb--demo' : ''}`}>
      {demo ? <span className="mi-demo-chip">Démo</span> : null}
      <span className="mi-rb__label">{label}</span>
      <strong className="mi-mono">
        {value}
        {unit ? ` ${unit}` : ''}
      </strong>
    </div>
  );
}

export function MiSourceBlock({ label, phase }) {
  return (
    <div className="mi-rb mi-rb--source">
      <span className="mi-kicker">Source</span>
      <p>{label}</p>
      {phase ? <span className="mi-phase-tag mi-mono">{phase}</span> : null}
    </div>
  );
}

export function MiHypothesisBlock({ children }) {
  return (
    <div className="mi-rb mi-rb--hypothesis">
      <span className="mi-kicker">Hypothèse</span>
      <p>{children}</p>
    </div>
  );
}

export function MiLimitationBlock({ children }) {
  return (
    <div className="mi-rb mi-rb--limitation">
      <span className="mi-kicker">Limite</span>
      <p>{children}</p>
    </div>
  );
}

export function MiRecommendationBlock({ children, disabled = true }) {
  return (
    <div className="mi-rb mi-rb--reco">
      <span className="mi-kicker">Recommandation</span>
      <p>{children}</p>
      {disabled ? (
        <p className="mi-meta">Application métier réservée aux phases ultérieures.</p>
      ) : null}
    </div>
  );
}

export function MiTableBlock({ columns = [], rows = [], demo = false }) {
  return (
    <div className={`mi-rb mi-rb--table${demo ? ' mi-rb--demo' : ''}`}>
      {demo ? <span className="mi-demo-chip">Démo</span> : null}
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
