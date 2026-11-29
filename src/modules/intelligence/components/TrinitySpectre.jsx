import React, { useEffect, useMemo, useRef } from 'react';

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildGeometry(variant, density, connections, size) {
  const seed =
    variant === 'flux' ? 1703 : variant === 'constellation' ? 4109 : 709;
  const rand = mulberry32(seed);
  const count = Math.round(48 + density * 90);
  const nodes = [];

  for (let i = 0; i < count; i += 1) {
    const a = rand() * Math.PI * 2;
    const b = (rand() - 0.5) * Math.PI;
    let r = (0.22 + rand() * 0.62) * size;
    // densités irrégulières — lobes
    if (variant === 'spectre') {
      r *= 0.85 + 0.35 * Math.abs(Math.sin(a * 2 + b));
    }
    if (variant === 'flux') {
      r *= 0.7 + 0.5 * Math.abs(Math.cos(b * 3));
    }
    const stretch = variant === 'flux' ? 1.45 : variant === 'constellation' ? 1.15 : 1.22;
    nodes.push({
      x: Math.cos(a) * Math.cos(b) * r * stretch,
      y: Math.sin(b) * r * (variant === 'spectre' ? 1.2 : 1),
      z: Math.sin(a) * Math.cos(b) * r,
      pr: 1.1 + rand() * 2.4 * density,
      filament: variant === 'flux' ? Math.floor(rand() * 5) : -1,
    });
  }

  const edges = [];
  if (variant === 'constellation' || connections > 0.05) {
    const maxDist = 0.18 + connections * 0.22;
    const limit = Math.floor(nodes.length * (0.25 + connections * 0.55));
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const dz = nodes[i].z - nodes[j].z;
        const d = Math.hypot(dx, dy, dz);
        if (d < maxDist) edges.push([i, j, d]);
      }
    }
    edges.sort((a, b) => a[2] - b[2]);
    edges.length = Math.min(edges.length, limit);
  }

  // filaments flux
  const filaments = [];
  if (variant === 'flux') {
    for (let f = 0; f < 5; f += 1) {
      const pts = nodes.filter((n) => n.filament === f);
      if (pts.length >= 3) {
        pts.sort((a, b) => a.y - b.y);
        filaments.push(pts);
      }
    }
  }

  return { nodes, edges, filaments };
}

/**
 * Représentation Trinity — Spectre / Flux / Constellation.
 * Projection 3D Canvas déterministe, sans boucle permanente.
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
  const canvasRef = useRef(null);
  const geo = useMemo(
    () => buildGeometry(variant, density, connections, size),
    [variant, density, connections, size]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const yaw = 0.4;
    const pitch = -0.25;
    const project = (p) => {
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cx = Math.cos(pitch);
      const sx = Math.sin(pitch);
      let x = p.x * cy - p.z * sy;
      let z = p.x * sy + p.z * cy;
      let y = p.y * cx - z * sx;
      z = p.y * sx + z * cx;
      const zc = z + 2.35;
      const sc = (Math.min(width, height) * 0.48) / zc;
      return {
        sx: width * 0.5 + x * sc,
        sy: height * 0.5 - y * sc,
        depth: zc,
        sc,
      };
    };

    const g = ctx.createRadialGradient(
      width * 0.45,
      height * 0.4,
      4,
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.45
    );
    g.addColorStop(0, `rgba(142,200,216,${0.16 * brightness})`);
    g.addColorStop(1, 'rgba(9,12,18,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);

    const projected = geo.nodes.map((n) => ({ n, pr: project(n) }));
    projected.sort((a, b) => b.pr.depth - a.pr.depth);

    if (variant === 'flux') {
      geo.filaments.forEach((pts) => {
        ctx.beginPath();
        pts.forEach((p, i) => {
          const pr = project(p);
          if (i === 0) ctx.moveTo(pr.sx, pr.sy);
          else ctx.lineTo(pr.sx, pr.sy);
        });
        ctx.strokeStyle = `rgba(142,200,216,${0.25 + brightness * 0.25})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      });
    }

    geo.edges.forEach(([i, j]) => {
      const a = project(geo.nodes[i]);
      const b = project(geo.nodes[j]);
      ctx.strokeStyle = `rgba(168,180,196,${0.1 + connections * 0.22})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    });

    const opacity = 0.4 + brightness * 0.5;
    projected.forEach(({ n, pr }) => {
      const r = Math.max(0.7, (n.pr * pr.sc) / 14);
      const front = pr.depth < 2.5;
      ctx.beginPath();
      ctx.fillStyle = front
        ? `rgba(238,243,248,${opacity})`
        : `rgba(126,182,214,${opacity * 0.8})`;
      ctx.arc(pr.sx, pr.sy, r, 0, Math.PI * 2);
      ctx.fill();
    });

    return undefined;
  }, [geo, variant, connections, brightness, width, height]);

  return (
    <canvas
      ref={canvasRef}
      className="mi-trinity-canvas"
      role="img"
      aria-label={`Représentation Trinity — ${variant}`}
    />
  );
}
