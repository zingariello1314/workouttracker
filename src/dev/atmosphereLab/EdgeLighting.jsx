import React, { useEffect, useRef } from 'react';

/**
 * Edge Lighting A1 — matière lumineuse organique (canvas 2D).
 * Audio via ref level 0..1 + bands optionnelles — pas de setState haute fréquence.
 */
export default function EdgeLighting({
  enabled,
  style = 'ambient',
  intensity = 0.8,
  speed = 1,
  width = 48,
  color = 'oklch(0.75 0.14 85)',
  audioLevel = 0.2,
  bands = null,
  visible = true,
  reducedMotion = false,
  sourceLabel = 'sim'
}) {
  const ref = useRef(null);
  const levelRef = useRef(audioLevel);
  const bandsRef = useRef(bands);
  levelRef.current = audioLevel;
  bandsRef.current = bands;

  useEffect(() => {
    if (!enabled || !visible) return undefined;
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let raf = 0;
    let t0 = performance.now();

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const mix = (a) => `color-mix(in oklab, ${color} ${Math.round(a)}%, transparent)`;

    const drawOrganicRim = (w, h, t, beat, alpha, edge, bass, treble) => {
      // Contour déformé par segments + blobs de circulation
      const segs = 48;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let side = 0; side < 4; side += 1) {
        for (let i = 0; i < segs; i += 1) {
          const u = i / segs;
          const wobble =
            Math.sin(t * 1.3 + u * 12 + side) * 0.35 +
            Math.sin(t * 0.7 + u * 5 + side * 2) * 0.25;
          const localW =
            edge *
            (0.55 + 0.45 * beat) *
            (0.7 + 0.45 * wobble + bass * 0.35 * Math.sin(u * Math.PI) + treble * 0.2);
          let x = 0;
          let y = 0;
          let gx0 = 0;
          let gy0 = 0;
          let gx1 = 0;
          let gy1 = 0;
          if (side === 0) {
            x = u * w;
            y = 0;
            gx0 = x;
            gy0 = 0;
            gx1 = x;
            gy1 = localW;
          } else if (side === 1) {
            x = w;
            y = u * h;
            gx0 = w;
            gy0 = y;
            gx1 = w - localW;
            gy1 = y;
          } else if (side === 2) {
            x = (1 - u) * w;
            y = h;
            gx0 = x;
            gy0 = h;
            gx1 = x;
            gy1 = h - localW;
          } else {
            x = 0;
            y = (1 - u) * h;
            gx0 = 0;
            gy0 = y;
            gx1 = localW;
            gy1 = y;
          }
          const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.2 + u * 8 + side));
          const g = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
          g.addColorStop(0, mix(alpha * pulse * 70));
          g.addColorStop(0.55, mix(alpha * pulse * 28));
          g.addColorStop(1, 'transparent');
          ctx.fillStyle = g;
          const pad = Math.max(4, localW * 0.9);
          if (side === 0 || side === 2) {
            ctx.fillRect(x - pad * 0.5, Math.min(gy0, gy1), pad, Math.abs(gy1 - gy0) + 1);
          } else {
            ctx.fillRect(Math.min(gx0, gx1), y - pad * 0.5, Math.abs(gx1 - gx0) + 1, pad);
          }
        }
      }
      // Circulation le long des bords
      for (let k = 0; k < 3; k += 1) {
        const pathU = (t * (0.08 + k * 0.03) + k * 0.33) % 1;
        const perimeter = 2 * (w + h);
        const dist = pathU * perimeter;
        let px;
        let py;
        if (dist < w) {
          px = dist;
          py = edge * 0.4;
        } else if (dist < w + h) {
          px = w - edge * 0.4;
          py = dist - w;
        } else if (dist < 2 * w + h) {
          px = w - (dist - w - h);
          py = h - edge * 0.4;
        } else {
          px = edge * 0.4;
          py = h - (dist - 2 * w - h);
        }
        const r = edge * (1.1 + 0.9 * beat + bass);
        const g = ctx.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, mix(22 * intensity * (0.5 + beat)));
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Coins
      const corners = [
        [0, 0],
        [w, 0],
        [w, h],
        [0, h]
      ];
      corners.forEach(([cx, cy], i) => {
        const r = edge * (1.8 + 1.2 * beat * (0.5 + 0.5 * Math.sin(t + i)));
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, mix(18 * intensity * beat));
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    };

    const draw = (ts) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const motion = reducedMotion ? 0.12 : 1;
      const t = (ts - t0) * 0.001 * speed * motion;
      const level = Math.min(1, Math.max(0, levelRef.current));
      const b = bandsRef.current;
      const bass = Array.isArray(b) && b.length ? Math.min(1, (b[0] + b[1]) / 2) : level;
      const treble = Array.isArray(b) && b.length ? Math.min(1, (b[b.length - 1] + b[b.length - 2]) / 2) : level * 0.6;
      const beat = 0.18 + 0.82 * level;
      ctx.clearRect(0, 0, w, h);

      const edge = Math.max(10, width * (0.55 + 0.45 * beat));
      const alpha = intensity * (0.35 + 0.65 * beat);

      if (style === 'minimal') {
        // Véritablement minimal : liseré très fin, faible alpha
        ctx.strokeStyle = mix(Math.round(alpha * 28));
        ctx.lineWidth = 1.25;
        ctx.strokeRect(10, 10, w - 20, h - 20);
      } else if (style === 'pulse') {
        drawOrganicRim(w, h, t * 1.4, beat, alpha, edge * 1.1, bass, treble);
      } else if (style === 'spectrum') {
        const n = 40;
        for (let i = 0; i < n; i += 1) {
          const x = (i / n) * w;
          const bandV = Array.isArray(b) ? b[i % b.length] : Math.abs(Math.sin(t * 2 + i * 0.4));
          const hh = edge * (0.3 + 0.9 * bandV * beat);
          const g = ctx.createLinearGradient(0, 0, 0, hh);
          g.addColorStop(0, mix(alpha * 65));
          g.addColorStop(1, 'transparent');
          ctx.fillStyle = g;
          ctx.fillRect(x, 0, w / n + 1, hh);
          ctx.fillRect(x, h - hh, w / n + 1, hh);
        }
      } else if (style === 'aurora' || style === 'liquid') {
        drawOrganicRim(w, h, t, beat, alpha * 0.85, edge, bass, treble);
        for (let i = 0; i < 4; i += 1) {
          const y = ((Math.sin(t * 0.35 + i) * 0.5 + 0.5) * h * 0.4 + i * 50) % h;
          const g = ctx.createRadialGradient(w * 0.15 + i * 90, y, 0, w * 0.15 + i * 90, y, edge * 5);
          g.addColorStop(0, mix(14 * intensity * beat));
          g.addColorStop(1, 'transparent');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        }
      } else {
        // ambient — matière organique par défaut
        drawOrganicRim(w, h, t, beat, alpha, edge, bass, treble);
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [enabled, style, intensity, speed, width, color, visible, reducedMotion]);

  if (!enabled) return null;
  return <canvas ref={ref} className="atm-edge" data-audio-source={sourceLabel} aria-hidden />;
}
