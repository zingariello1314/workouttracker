import React, { useMemo } from 'react';

/**
 * Représentation abstraite Trinity — Piste A « Spectre ».
 * SVG procédural local, pas de WebGL, pas de boucle permanente.
 */
export default function TrinitySpectre({
  variant = 'spectre',
  density = 0.55,
  connections = 0.4,
  size = 0.7,
  brightness = 0.6,
  width = 320,
  height = 320,
}) {
  const nodes = useMemo(() => {
    const count = Math.round(28 + density * 52);
    const pts = [];
    // volume irrégulier (pas une sphère) — graine stable
    let seed = variant === 'flux' ? 17 : variant === 'constellation' ? 41 : 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < count; i += 1) {
      const a = rand() * Math.PI * 2;
      const b = (rand() - 0.5) * Math.PI;
      const stretch = variant === 'flux' ? 1.35 : variant === 'constellation' ? 1.1 : 1.2;
      const r = (0.25 + rand() * 0.55) * size;
      const x = 0.5 + Math.cos(a) * Math.cos(b) * r * stretch;
      const y = 0.5 + Math.sin(b) * r * (variant === 'spectre' ? 1.15 : 1);
      const z = Math.sin(a) * Math.cos(b) * r;
      pts.push({ x, y, z, r: 1.2 + rand() * 2.2 * density });
    }
    return pts;
  }, [variant, density, size]);

  const edges = useMemo(() => {
    const maxDist = 0.12 + connections * 0.18;
    const out = [];
    const limit = Math.floor(nodes.length * (0.35 + connections * 0.5));
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const d = Math.hypot(dx, dy);
        if (d < maxDist) out.push([i, j, d]);
      }
    }
    out.sort((a, b) => a[2] - b[2]);
    return out.slice(0, limit);
  }, [nodes, connections]);

  const opacity = 0.35 + brightness * 0.55;

  return (
    <svg
      className="mi-source-map"
      width={width}
      height={height}
      viewBox="0 0 1 1"
      role="img"
      aria-label={`Représentation Trinity — ${variant}`}
    >
      <defs>
        <radialGradient id="mi-spectre-glow" cx="45%" cy="40%" r="55%">
          <stop offset="0%" stopColor={`rgba(142,200,216,${0.18 * brightness})`} />
          <stop offset="100%" stopColor="rgba(11,15,20,0)" />
        </radialGradient>
      </defs>
      <rect width="1" height="1" fill="url(#mi-spectre-glow)" />
      {edges.map(([i, j], k) => (
        <line
          key={`e-${k}`}
          x1={nodes[i].x}
          y1={nodes[i].y}
          x2={nodes[j].x}
          y2={nodes[j].y}
          stroke={`rgba(168,180,196,${0.12 + connections * 0.2})`}
          strokeWidth={0.0015}
        />
      ))}
      {nodes.map((n, i) => (
        <circle
          key={`n-${i}`}
          cx={n.x}
          cy={n.y}
          r={n.r / 500}
          fill={
            n.z > 0
              ? `rgba(238,243,248,${opacity})`
              : `rgba(126,182,214,${opacity * 0.85})`
          }
        />
      ))}
    </svg>
  );
}
