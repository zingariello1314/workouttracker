import React, { useMemo } from 'react';
import { MI_SOURCE_NODES } from '../miTheme';

const STATUS_COLOR = {
  reachable: '#6f9e8a',
  prepared: '#c9a24b',
  partial: '#c9a24b',
  pending: '#7eb6d6',
  unavailable: '#5a6573',
};

/**
 * Cartographie décorative des domaines Momentum — nœuds = domaines réels.
 * Pas de fausse analytique : états honnêtes (prepared / pending / unavailable).
 */
export default function MiSourceMap({ nodes = MI_SOURCE_NODES, height = 280 }) {
  const layout = useMemo(() => {
    const cx = 200;
    const cy = 140;
    const R = 105;
    return nodes.map((n, i) => {
      const a = (i / nodes.length) * Math.PI * 2 - Math.PI / 2;
      const jitter = ((i * 17) % 7) - 3;
      return {
        ...n,
        x: cx + Math.cos(a) * (R + jitter),
        y: cy + Math.sin(a) * (R * 0.72 + jitter * 0.4),
      };
    });
  }, [nodes]);

  const hub = { x: 200, y: 140 };

  return (
    <div>
      <svg
        className="mi-source-map"
        viewBox="0 0 400 280"
        width="100%"
        height={height}
        role="img"
        aria-label="Cartographie des sources Momentum Intelligence"
      >
        {layout.map((n) => (
          <line
            key={`l-${n.id}`}
            x1={hub.x}
            y1={hub.y}
            x2={n.x}
            y2={n.y}
            stroke="rgba(168,180,196,0.2)"
            strokeWidth="1"
          />
        ))}
        <circle cx={hub.x} cy={hub.y} r="10" fill="rgba(126,182,214,0.35)" stroke="#7eb6d6" />
        <text x={hub.x} y={hub.y + 28} textAnchor="middle" fill="#a8b4c4" fontSize="10">
          Trinity
        </text>
        {layout.map((n) => (
          <g key={n.id}>
            <circle
              cx={n.x}
              cy={n.y}
              r="5"
              fill={STATUS_COLOR[n.status] || STATUS_COLOR.unavailable}
            />
            <text
              x={n.x}
              y={n.y - 10}
              textAnchor="middle"
              fill="#d7e0ea"
              fontSize="8.5"
            >
              {n.label}
            </text>
          </g>
        ))}
      </svg>
      <div className="mi-source-legend">
        <span className="partial">Domaine Momentum — accès Trinity préparé (MA4)</span>
        <span className="pending">Service Assistant (MA1 prêt, UI non branchée)</span>
        <span className="off">Indisponible</span>
      </div>
    </div>
  );
}
