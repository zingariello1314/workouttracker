import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { MI_SOURCE_NODES, MI_SOURCE_STATUS_META } from '../miTheme';

const STATUS_RGB = {
  reachable: [111, 158, 138],
  prepared: [201, 162, 75],
  partial: [201, 162, 75],
  pending: [126, 182, 214],
  unavailable: [90, 101, 115],
  authorized: [111, 158, 138],
  denied: [196, 92, 92],
  error: [196, 92, 92],
};

/** Fibonacci sphere — points déterministes. */
function fibSphere(n, radius) {
  const pts = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i += 1) {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    pts.push({
      x: Math.cos(theta) * r * radius,
      y: y * radius,
      z: Math.sin(theta) * r * radius,
    });
  }
  return pts;
}

function mulberry32(a) {
  return function rand() {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildCloud(semanticNodes) {
  const rand = mulberry32(0x4d495f33); // "MI_3"
  const decor = fibSphere(96, 1).map((p, i) => ({
    ...p,
    id: `d-${i}`,
    semantic: false,
    r: 0.012 + rand() * 0.018,
  }));

  const families = {};
  semanticNodes.forEach((n) => {
    const f = n.family || 'core';
    if (!families[f]) families[f] = [];
    families[f].push(n);
  });

  const familyKeys = Object.keys(families);
  const semantic = [];
  familyKeys.forEach((fk, fi) => {
    const members = families[fk];
    const yaw = (fi / familyKeys.length) * Math.PI * 2;
    const pitch = ((fi % 3) - 1) * 0.35;
    members.forEach((n, mi) => {
      const spread = 0.22 + mi * 0.08;
      const a = yaw + mi * 0.45;
      semantic.push({
        ...n,
        semantic: true,
        x: Math.cos(a) * Math.cos(pitch) * (0.72 + spread * 0.3),
        y: Math.sin(pitch) * 0.85 + (mi - 1) * 0.12,
        z: Math.sin(a) * Math.cos(pitch) * (0.72 + spread * 0.3),
        r: 0.045,
      });
    });
  });

  // Connexions structurelles (décor) + quelques liens famille (sémantique faible)
  const structEdges = [];
  for (let i = 0; i < decor.length; i += 3) {
    const j = (i + 7) % decor.length;
    const k = (i + 13) % decor.length;
    structEdges.push([i, j], [i, k]);
  }

  const familyEdges = [];
  const byFamily = {};
  semantic.forEach((n, i) => {
    if (!byFamily[n.family]) byFamily[n.family] = [];
    byFamily[n.family].push(i);
  });
  Object.values(byFamily).forEach((idxs) => {
    for (let i = 0; i < idxs.length - 1; i += 1) {
      familyEdges.push([idxs[i], idxs[i + 1]]);
    }
  });

  return { decor, semantic, structEdges, familyEdges };
}

function rotateY(p, a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { ...p, x: p.x * c - p.z * s, z: p.x * s + p.z * c };
}

function rotateX(p, a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { ...p, y: p.y * c - p.z * s, z: p.y * s + p.z * c };
}

/**
 * Cartographie 3D interactive (projection Canvas 2D).
 * Pas de WebGL — three.js disponible dans le monorepo mais non requis ici.
 * Pas de boucle permanente au repos ; rAF uniquement pendant drag / inertie.
 */
export default function MiSourceMap({
  nodes = MI_SOURCE_NODES,
  height = 420,
  onSelect,
  selectedId = null,
}) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const stateRef = useRef({
    yaw: 0.35,
    pitch: -0.2,
    vYaw: 0,
    vPitch: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    raf: 0,
    hoverId: null,
  });
  const [hoverId, setHoverId] = useState(null);
  const [localSelected, setLocalSelected] = useState(selectedId);
  const activeId = selectedId ?? localSelected;

  const cloud = useMemo(() => buildCloud(nodes.filter((n) => n.semantic !== false)), [nodes]);

  const project = useCallback((p, yaw, pitch, w, h) => {
    let q = rotateY(p, yaw);
    q = rotateX(q, pitch);
    const fov = 2.6;
    const scale = (Math.min(w, h) * 0.42) / fov;
    const z = q.z + 2.4;
    const s = scale / z;
    return {
      sx: w * 0.5 + q.x * s * fov,
      sy: h * 0.5 - q.y * s * fov,
      depth: z,
      scale: s,
      raw: q,
    };
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const { yaw, pitch, hoverId: hid } = stateRef.current;
    const sel = activeId;

    // halo central
    const g = ctx.createRadialGradient(w * 0.5, h * 0.48, 8, w * 0.5, h * 0.5, Math.min(w, h) * 0.38);
    g.addColorStop(0, 'rgba(126,182,214,0.12)');
    g.addColorStop(1, 'rgba(9,12,18,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const decorProj = cloud.decor.map((p) => ({ p, pr: project(p, yaw, pitch, w, h) }));
    decorProj.sort((a, b) => b.pr.depth - a.pr.depth);

    // connexions structurelles
    ctx.lineWidth = 0.6;
    cloud.structEdges.forEach(([i, j]) => {
      const a = decorProj[i]?.pr;
      const b = decorProj[j]?.pr;
      if (!a || !b) return;
      const alpha = Math.max(0.03, 0.12 - Math.abs(a.depth - b.depth) * 0.04);
      ctx.strokeStyle = `rgba(168,180,196,${alpha})`;
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    });

    decorProj.forEach(({ p, pr }) => {
      const alpha = Math.max(0.12, Math.min(0.55, 1.1 - pr.depth * 0.28));
      const r = Math.max(0.6, p.r * pr.scale * 55);
      ctx.beginPath();
      ctx.fillStyle = `rgba(168,180,196,${alpha})`;
      ctx.arc(pr.sx, pr.sy, r, 0, Math.PI * 2);
      ctx.fill();
    });

    const semProj = cloud.semantic.map((p) => ({ p, pr: project(p, yaw, pitch, w, h) }));
    semProj.sort((a, b) => b.pr.depth - a.pr.depth);

    cloud.familyEdges.forEach(([i, j]) => {
      const aa = project(cloud.semantic[i], yaw, pitch, w, h);
      const bb = project(cloud.semantic[j], yaw, pitch, w, h);
      ctx.strokeStyle = 'rgba(126,182,214,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(aa.sx, aa.sy);
      ctx.lineTo(bb.sx, bb.sy);
      ctx.stroke();
    });

    // hub Trinity
    const hub = project({ x: 0, y: 0, z: 0, r: 0.06 }, yaw, pitch, w, h);
    ctx.beginPath();
    ctx.fillStyle = 'rgba(126,182,214,0.35)';
    ctx.strokeStyle = '#7eb6d6';
    ctx.lineWidth = 1.5;
    ctx.arc(hub.sx, hub.sy, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(215,224,234,0.75)';
    ctx.font = '10px IBM Plex Sans, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Trinity', hub.sx, hub.sy + 22);

    semProj.forEach(({ p, pr }) => {
      const rgb = STATUS_RGB[p.status] || STATUS_RGB.unavailable;
      const dim = sel && sel !== p.id ? 0.35 : 1;
      const boost = hid === p.id || sel === p.id ? 1.25 : 1;
      const r = Math.max(4, 5.5 * boost * (1.4 - pr.depth * 0.15));
      ctx.beginPath();
      ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.85 * dim})`;
      ctx.strokeStyle = sel === p.id ? '#eef3f8' : `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.9 * dim})`;
      ctx.lineWidth = sel === p.id ? 2 : 1;
      ctx.arc(pr.sx, pr.sy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (hid === p.id || sel === p.id) {
        ctx.fillStyle = `rgba(238,243,248,${0.95 * dim})`;
        ctx.font = '11px IBM Plex Sans, Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.label, pr.sx, pr.sy - r - 6);
      }
    });

    // hit store
    stateRef.current.hits = semProj.map(({ p, pr }) => ({
      id: p.id,
      x: pr.sx,
      y: pr.sy,
      r: Math.max(8, 7),
      node: p,
    }));
  }, [activeId, cloud, project]);

  const stopLoop = useCallback(() => {
    if (stateRef.current.raf) {
      cancelAnimationFrame(stateRef.current.raf);
      stateRef.current.raf = 0;
    }
  }, []);

  const tick = useCallback(() => {
    const s = stateRef.current;
    if (!s.dragging) {
      s.yaw += s.vYaw;
      s.pitch += s.vPitch;
      s.vYaw *= 0.92;
      s.vPitch *= 0.92;
      if (Math.abs(s.vYaw) < 0.0002 && Math.abs(s.vPitch) < 0.0002) {
        s.vYaw = 0;
        s.vPitch = 0;
        draw();
        stopLoop();
        return;
      }
    }
    s.pitch = Math.max(-1.1, Math.min(1.1, s.pitch));
    draw();
    s.raf = requestAnimationFrame(tick);
  }, [draw, stopLoop]);

  const ensureLoop = useCallback(() => {
    if (!stateRef.current.raf) {
      stateRef.current.raf = requestAnimationFrame(tick);
    }
  }, [tick]);

  useEffect(() => {
    draw();
    const onResize = () => draw();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      stopLoop();
    };
  }, [draw, stopLoop]);

  useEffect(() => {
    draw();
  }, [activeId, draw]);

  const hitTest = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const hits = stateRef.current.hits || [];
    let best = null;
    let bestD = Infinity;
    hits.forEach((h) => {
      const d = Math.hypot(h.x - x, h.y - y);
      if (d < h.r + 6 && d < bestD) {
        best = h;
        bestD = d;
      }
    });
    return best;
  };

  const onPointerDown = (e) => {
    const s = stateRef.current;
    s.dragging = true;
    s.lastX = e.clientX;
    s.lastY = e.clientY;
    s.vYaw = 0;
    s.vPitch = 0;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    ensureLoop();
  };

  const onPointerMove = (e) => {
    const s = stateRef.current;
    if (s.dragging) {
      const dx = e.clientX - s.lastX;
      const dy = e.clientY - s.lastY;
      s.lastX = e.clientX;
      s.lastY = e.clientY;
      s.yaw += dx * 0.005;
      s.pitch += dy * 0.004;
      s.vYaw = dx * 0.0012;
      s.vPitch = dy * 0.001;
      return;
    }
    const hit = hitTest(e.clientX, e.clientY);
    const id = hit?.id || null;
    if (id !== s.hoverId) {
      s.hoverId = id;
      setHoverId(id);
      draw();
    }
  };

  const onPointerUp = (e) => {
    const s = stateRef.current;
    const wasDrag = Math.abs(s.vYaw) > 0.002 || Math.abs(s.vPitch) > 0.002;
    s.dragging = false;
    if (!wasDrag) {
      const hit = hitTest(e.clientX, e.clientY);
      if (hit) {
        setLocalSelected(hit.id);
        onSelect?.(hit.node);
      }
    }
    ensureLoop();
  };

  const resetView = () => {
    const s = stateRef.current;
    s.yaw = 0.35;
    s.pitch = -0.2;
    s.vYaw = 0;
    s.vPitch = 0;
    draw();
  };

  const listSelect = (id) => {
    const node = nodes.find((n) => n.id === id);
    if (!node) return;
    setLocalSelected(id);
    onSelect?.(node);
  };

  return (
    <div className="mi-source-map-root" ref={wrapRef}>
      <div className="mi-surface--viz mi-source-map-stage" style={{ height }}>
        <canvas
          ref={canvasRef}
          className="mi-source-map-canvas"
          style={{ width: '100%', height: '100%', touchAction: 'none', cursor: 'grab' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={() => {
            stateRef.current.dragging = false;
            stateRef.current.hoverId = null;
            setHoverId(null);
            draw();
          }}
          role="img"
          aria-label="Réseau tridimensionnel des sources Momentum — glisser pour pivoter"
        />
        <div className="mi-source-map-tools">
          <button type="button" className="mi-btn mi-btn--ghost" onClick={resetView}>
            Recentrer
          </button>
        </div>
      </div>

      <div className="mi-source-map-side">
        <p className="mi-kicker">Sources</p>
        <ul className="mi-source-list">
          {nodes.map((n) => {
            const meta = MI_SOURCE_STATUS_META[n.status] || MI_SOURCE_STATUS_META.unavailable;
            return (
              <li key={n.id}>
                <button
                  type="button"
                  className={`mi-source-list__btn${activeId === n.id ? ' is-active' : ''}`}
                  onClick={() => listSelect(n.id)}
                >
                  <span className={`mi-source-dot mi-source-dot--${meta.tone}`} aria-hidden />
                  <span>{n.label}</span>
                  <span className="mi-meta">{meta.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mi-source-legend">
          <span className="partial">Accès préparé</span>
          <span className="pending">En attente</span>
          <span className="off">Indisponible</span>
          <span className="ok">Accessible</span>
        </div>
        {hoverId && !activeId && (
          <p className="mi-meta" style={{ marginTop: '0.5rem' }}>
            Survol : {nodes.find((n) => n.id === hoverId)?.label}
          </p>
        )}
      </div>
    </div>
  );
}
