import React, { useEffect, useRef } from 'react';

/**
 * Edge Lighting — matière lumineuse organique (canvas 2D).
 * Familles SPEC : Ambient / Pulse / Liquid-Wave (+ extensions aurora, spectrum, minimal).
 * Audio via ref level 0..1 + bands — enveloppe attack/release, silence gate, pas de fausse réactivité.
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
  sourceLabel = 'sim',
  /** Attaque enveloppe (ms) — montée vers le niveau audio réel */
  attackMs = 90,
  /** Relâche enveloppe (ms) — descente quand le niveau baisse / silence */
  releaseMs = 420,
  /** Diffusion spatiale du halo (0..1) */
  diffusion = 0.55,
  /** Décalage spatial des blobs (0..1) */
  spatial = 0.45,
  /** Seuil sous lequel on considère silence (0..1) */
  silenceThreshold = 0.045
}) {
  const ref = useRef(null);
  const levelRef = useRef(audioLevel);
  const bandsRef = useRef(bands);
  levelRef.current = audioLevel;
  bandsRef.current = bands;

  // Normaliser liquid-wave → branche Liquid/Wave
  const styleKey =
    style === 'liquid-wave' || style === 'liquidWave' || style === 'wave' ? 'liquid' : style;

  useEffect(() => {
    if (!enabled || !visible) return undefined;
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let raf = 0;
    let t0 = performance.now();
    let env = 0;
    let lastTs = performance.now();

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

    const drawOrganicRim = (w, h, t, beat, alpha, edge, bass, treble, spatialAmt) => {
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
          const pad = localW * (0.35 + spatialAmt * 0.4);
          if (side === 0 || side === 2) {
            ctx.fillRect(x - pad * 0.15, Math.min(gy0, gy1), pad * 0.5 + 2, Math.abs(gy1 - gy0) + 1);
          } else {
            ctx.fillRect(Math.min(gx0, gx1), y - pad * 0.15, Math.abs(gx1 - gx0) + 1, pad * 0.5 + 2);
          }
        }
      }
      // Blobs de circulation spatiale
      const blobN = 3 + Math.round(spatialAmt * 3);
      for (let i = 0; i < blobN; i += 1) {
        const ang = t * 0.4 + i * ((Math.PI * 2) / blobN);
        const cx = w * (0.5 + 0.42 * Math.cos(ang + spatialAmt));
        const cy = h * (0.5 + 0.38 * Math.sin(ang * 1.1));
        const r = edge * (1.8 + bass * 1.4 + spatialAmt);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, mix(18 * intensity * beat));
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    /** Liquid/Wave — déformations + vagues de circulation distinctes du rim ambient */
    const drawLiquidWave = (w, h, t, beat, alpha, edge, bass, treble, spatialAmt, diffAmt) => {
      drawOrganicRim(w, h, t, beat, alpha * 0.85, edge, bass, treble, spatialAmt);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const waves = 5 + Math.round(diffAmt * 3);
      for (let i = 0; i < waves; i += 1) {
        const phase = t * (0.55 + i * 0.08) + i * 1.7;
        const yBase = ((Math.sin(phase) * 0.5 + 0.5) * h * 0.55 + i * (h / waves)) % h;
        const amp = edge * (2.2 + diffAmt * 3) * (0.5 + 0.5 * beat);
        const g = ctx.createRadialGradient(
          w * (0.12 + (i % 3) * 0.28 + spatialAmt * 0.1),
          yBase,
          0,
          w * (0.12 + (i % 3) * 0.28),
          yBase,
          amp
        );
        g.addColorStop(0, mix(16 * intensity * beat * (0.7 + treble * 0.3)));
        g.addColorStop(0.55, mix(8 * intensity * beat));
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.fillRect(0, yBase - amp, w, amp * 2);
      }
      ctx.restore();
    };

    const draw = (ts) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const motion = reducedMotion ? 0.12 : 1;
      const t = (ts - t0) * 0.001 * speed * motion;
      const dt = Math.max(0.001, (ts - lastTs) / 1000);
      lastTs = ts;

      const raw = Math.min(1, Math.max(0, levelRef.current));
      const b = bandsRef.current;
      const hasBands = Array.isArray(b) && b.length > 0;
      // Pas de fausse réactivité : sans signal audio réel, enveloppe → 0 (pas de simulation décorative)
      const target = raw;
      const atk = Math.max(0.02, Number(attackMs) || 90) / 1000;
      const rel = Math.max(0.05, Number(releaseMs) || 420) / 1000;
      const tau = target > env ? atk : rel;
      const k = 1 - Math.exp(-dt / tau);
      env += (target - env) * k;

      const silent = env < silenceThreshold && raw < silenceThreshold;
      const level = silent ? 0 : env;

      const bass = hasBands ? Math.min(1, (b[0] + b[1]) / 2) * (level > 0 ? 1 : 0) : level;
      const treble = hasBands
        ? Math.min(1, (b[b.length - 1] + b[b.length - 2]) / 2) * (level > 0 ? 1 : 0)
        : level * 0.6;
      const beat = silent ? 0 : 0.18 + 0.82 * level;

      const diffAmt = Math.min(1, Math.max(0, Number(diffusion) || 0.55));
      const spatialAmt = Math.min(1, Math.max(0, Number(spatial) || 0.45));

      canvas.dataset.level = level.toFixed(3);
      canvas.dataset.env = env.toFixed(3);
      canvas.dataset.silence = silent ? '1' : '0';
      canvas.dataset.reactive = hasBands ? 'bands' : 'energy';
      canvas.dataset.attack = String(Math.round(attackMs));
      canvas.dataset.release = String(Math.round(releaseMs));
      canvas.dataset.diffusion = diffAmt.toFixed(2);
      canvas.dataset.spatial = spatialAmt.toFixed(2);
      canvas.dataset.styleKey = styleKey;

      ctx.clearRect(0, 0, w, h);

      if (silent && styleKey !== 'minimal') {
        // Silence : pas de faux rim — éventuellement un résidu minimal pendant la relâche
        if (env > 0.01) {
          const edge = Math.max(6, width * 0.35 * env);
          const alpha = intensity * env * 0.25;
          drawOrganicRim(w, h, t, env, alpha, edge, 0, 0, spatialAmt * 0.3);
        }
        raf = requestAnimationFrame(draw);
        return;
      }

      const edge = Math.max(10, width * (0.55 + 0.45 * beat) * (0.7 + diffAmt * 0.55));
      const alpha = intensity * (0.35 + 0.65 * beat);

      if (styleKey === 'minimal') {
        ctx.strokeStyle = mix(Math.round(alpha * 28));
        ctx.lineWidth = 1.25;
        ctx.strokeRect(10, 10, w - 20, h - 20);
      } else if (styleKey === 'pulse') {
        // Pulse : attaque visuelle plus sèche (rim amplifié par beat)
        drawOrganicRim(w, h, t * 1.4, beat, alpha, edge * (1.05 + beat * 0.25), bass, treble, spatialAmt);
      } else if (styleKey === 'spectrum') {
        const n = 40;
        for (let i = 0; i < n; i += 1) {
          const x = (i / n) * w;
          const bandV = hasBands ? b[i % b.length] : Math.abs(Math.sin(t * 2 + i * 0.4)) * level;
          const hh = edge * (0.3 + 0.9 * bandV * beat);
          const g = ctx.createLinearGradient(0, 0, 0, hh);
          g.addColorStop(0, mix(alpha * 65));
          g.addColorStop(1, 'transparent');
          ctx.fillStyle = g;
          ctx.fillRect(x, 0, w / n + 1, hh);
          ctx.fillRect(x, h - hh, w / n + 1, hh);
        }
      } else if (styleKey === 'aurora') {
        drawOrganicRim(w, h, t, beat, alpha * 0.85, edge, bass, treble, spatialAmt);
        for (let i = 0; i < 4; i += 1) {
          const y = ((Math.sin(t * 0.35 + i) * 0.5 + 0.5) * h * 0.4 + i * 50) % h;
          const g = ctx.createRadialGradient(w * 0.15 + i * 90, y, 0, w * 0.15 + i * 90, y, edge * 5);
          g.addColorStop(0, mix(14 * intensity * beat));
          g.addColorStop(1, 'transparent');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        }
      } else if (styleKey === 'liquid') {
        drawLiquidWave(w, h, t, beat, alpha, edge, bass, treble, spatialAmt, diffAmt);
      } else {
        // ambient — matière organique diffuse
        drawOrganicRim(w, h, t, beat, alpha, edge * (0.9 + diffAmt * 0.35), bass, treble, spatialAmt);
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [
    enabled,
    styleKey,
    intensity,
    speed,
    width,
    color,
    visible,
    reducedMotion,
    attackMs,
    releaseMs,
    diffusion,
    spatial,
    silenceThreshold
  ]);

  if (!enabled) return null;
  return (
    <canvas
      ref={ref}
      className="atm-edge"
      data-audio-source={sourceLabel}
      data-style={style}
      data-style-family={styleKey}
      aria-hidden
    />
  );
}
