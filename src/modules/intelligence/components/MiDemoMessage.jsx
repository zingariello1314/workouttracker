import React, { useState } from 'react';
import { MI_DEMO_DISCLAIMER } from '../demo/miDemoFixtures';

/** Rendu des messages de démonstration — jamais persistés. */
export default function MiDemoMessage({ msg }) {
  const [sim, setSim] = useState(50);
  if (!msg) return null;

  if (msg.role === 'user') {
    return <div className="mi-ws-msg mi-ws-msg--user">{msg.text}</div>;
  }

  return (
    <div className="mi-ws-msg mi-ws-msg--assistant mi-demo-block">
      <p className="mi-demo-banner">{MI_DEMO_DISCLAIMER}</p>

      {msg.kind === 'plain' && <p>{msg.text}</p>}

      {msg.kind === 'chart' && (
        <>
          <p>{msg.text}</p>
          <div className="mi-demo-chart" role="img" aria-label="Graphique de démonstration">
            {msg.chart.bars.map((v, i) => (
              <div key={msg.chart.labels[i]} className="mi-demo-chart__col">
                <div className="mi-demo-chart__bar" style={{ height: `${v}%` }} />
                <span>{msg.chart.labels[i]}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {msg.kind === 'sections' &&
        msg.sections.map((s) => (
          <section key={s.title} className="mi-demo-section">
            <h3>{s.title}</h3>
            <p>{s.body}</p>
          </section>
        ))}

      {msg.kind === 'table' && (
        <table className="mi-table">
          <thead>
            <tr>
              {msg.headers.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {msg.rows.map((row) => (
              <tr key={row.join('-')}>
                {row.map((cell) => (
                  <td key={cell}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {msg.kind === 'sources' && (
        <>
          <p>{msg.text}</p>
          <ul className="mi-detail-list">
            {msg.sources.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </>
      )}

      {msg.kind === 'proposal' && (
        <div className="mi-demo-compare">
          <p>{msg.text}</p>
          <div className="mi-demo-compare__cols">
            <div>
              <p className="mi-kicker">Avant</p>
              <p>{msg.before}</p>
            </div>
            <div>
              <p className="mi-kicker">Après</p>
              <p>{msg.after}</p>
            </div>
          </div>
          <button type="button" className="mi-btn mi-btn--ghost" disabled>
            Appliquer (non branché)
          </button>
        </div>
      )}

      {msg.kind === 'simulator' && (
        <div>
          <p>{msg.text}</p>
          <label className="mi-meta">
            Volume relatif : {sim}%
            <input
              type="range"
              min={0}
              max={100}
              value={sim}
              onChange={(e) => setSim(Number(e.target.value))}
            />
          </label>
        </div>
      )}

      {msg.kind === 'error' && <p className="mi-demo-error">{msg.text}</p>}
      {msg.kind === 'interrupted' && <p className="mi-demo-interrupted">{msg.text}</p>}
      {msg.kind === 'loading' && (
        <p className="mi-demo-loading" aria-busy="true">
          {msg.text}
        </p>
      )}
    </div>
  );
}
