import React, { useEffect, useRef, useState } from 'react';
import { createEdgeAudioMod } from './edge/edgeAudioMod';
import { applyEdgeAudioProfile } from './edge/edgeStyleAudio';
import { createEdgeWebglRenderer } from './edge/edgeWebglRenderer';
import { edgeStyleMeta, resolveEdgeStyleKey } from './edge/edgeStyles';
import { getAtmosphereMotion, motionPresence, notePlaybackMotion } from './motion/atmosphereMotion';
import { nextAutoMotionProfile } from './motion/resolveMotionProfile';

/**
 * Edge Lighting IAE-01 — WebGL2 SDF/FBM (prioritaire) + fallback Canvas 2D.
 * Audio : enveloppes multi-bandes natives uniquement (pas de simulation décorative).
 */
export default function EdgeLighting({
  enabled,
  style = 'ambient',
  intensity = 0.8,
  speed = 1,
  width = 48,
  color = 'oklch(0.75 0.14 85)',
  audioLevel = 0,
  bands = null,
  visible = true,
  reducedMotion = false,
  motionProfile = 'balanced',
  sourceLabel = 'idle',
  attackMs = 90,
  releaseMs = 420,
  diffusion = 0.55,
  spatial = 0.45,
  silenceThreshold = 0.045,
  depth = 0.55,
  musicalSensitivity = 0.75,
  preferWebgl = true,
  zoneMask = 'full',
  zoneWeights = null,
  geometryMode = 'scene-perimeter'
}) {
  const ref = useRef(null);
  const levelRef = useRef(audioLevel);
  const bandsRef = useRef(bands);
  const [restoreKey, setRestoreKey] = useState(0);
  levelRef.current = audioLevel;
  bandsRef.current = bands;

  const styleKey = resolveEdgeStyleKey(style);
  const meta = edgeStyleMeta(style);

  useEffect(() => {
    if (!enabled || !visible) return undefined;
    const canvas = ref.current;
    if (!canvas) return undefined;

    const audioMod = createEdgeAudioMod({ attackMs, releaseMs, silenceThreshold });
    let raf = 0;
    let t0 = performance.now();
    let lastTs = performance.now();
    let skipTick = 0;
    let profile =
      motionProfile === 'quality' || motionProfile === 'economy'
        ? motionProfile
        : 'balanced';
    let fpsEma = 60;
    let fpsSamples = 0;

    const webglStyles = new Set([
      'ambient',
      'pulse',
      'liquid',
      'aurora',
      'nebula',
      'ember',
      'filaments',
      'prismatic'
    ]);
    const wantWebgl = preferWebgl && meta.renderer === 'webgl' && webglStyles.has(styleKey);
    let liveCanvas = canvas;
    let glRenderer = wantWebgl ? createEdgeWebglRenderer(liveCanvas) : null;
    let useGl = Boolean(glRenderer?.ok);
    let ctx = null;
    if (!useGl) {
      glRenderer = null;
      // Si un WebGL partiel a verrouillé le canvas, le remplacer pour récupérer le 2D.
      ctx = liveCanvas.getContext('2d');
      if (!ctx) {
        const next = liveCanvas.cloneNode(false);
        liveCanvas.replaceWith(next);
        ref.current = next;
        liveCanvas = next;
        ctx = liveCanvas.getContext('2d');
      }
    }
    if (!useGl && !ctx) return undefined;

    liveCanvas.dataset.backend = useGl ? 'webgl2' : 'canvas2d';
    liveCanvas.dataset.family = meta.family || styleKey;

    const measureCssSize = () => {
      const parent = liveCanvas.parentElement;
      if (geometryMode === 'local-frame' && parent) {
        const r = parent.getBoundingClientRect();
        return { w: Math.max(1, r.width), h: Math.max(1, r.height) };
      }
      return { w: window.innerWidth, h: window.innerHeight };
    };

    const resize = () => {
      const dprCap = profile === 'economy' ? 1 : profile === 'quality' ? 2 : 1.5;
      const dpr = Math.min(dprCap, window.devicePixelRatio || 1);
      const { w: cssW, h: cssH } = measureCssSize();
      if (useGl) {
        glRenderer.resize(cssW, cssH, dpr);
      } else if (ctx) {
        liveCanvas.width = Math.floor(cssW * dpr);
        liveCanvas.height = Math.floor(cssH * dpr);
        liveCanvas.style.width = '100%';
        liveCanvas.style.height = '100%';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    resize();
    window.addEventListener('resize', resize);
    glRenderer?.resetLiquid?.();

    const mix = (a) => `color-mix(in oklab, ${color} ${Math.round(a)}%, transparent)`;

    const drawOrganicRim = (w, h, t, beat, alpha, edge, bass, treble, spatialAmt) => {
      const segs = 64;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let side = 0; side < 4; side += 1) {
        for (let i = 0; i < segs; i += 1) {
          const u = i / segs;
          const wobble =
            Math.sin(t * 1.3 + u * 12 + side) * 0.35 + Math.sin(t * 0.7 + u * 5 + side * 2) * 0.25;
          const localW =
            edge *
            (0.55 + 0.45 * beat) *
            (0.7 + 0.45 * wobble + bass * 0.35 * Math.sin(u * Math.PI) + treble * 0.2);
          let gx0 = 0;
          let gy0 = 0;
          let gx1 = 0;
          let gy1 = 0;
          let x = 0;
          let y = 0;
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
      ctx.restore();
    };

    const draw = (ts) => {
      const frameDt = Math.max(0.001, (ts - lastTs) / 1000);
      const instFps = 1 / frameDt;
      fpsEma = fpsEma * 0.9 + instFps * 0.1;
      fpsSamples += 1;
      if (motionProfile === 'auto' && !reducedMotion && fpsSamples % 45 === 0) {
        const next = nextAutoMotionProfile(profile, fpsEma);
        if (next !== profile) {
          profile = next;
          resize();
        }
      }
      if (profile === 'economy') {
        skipTick += 1;
        if (skipTick % 2 === 0) {
          raf = requestAnimationFrame(draw);
          return;
        }
      }

      const { w, h } = measureCssSize();
      const motion = reducedMotion ? 0.12 : 1;
      const t = (ts - t0) * 0.001 * speed * motion;
      const dt = frameDt;
      lastTs = ts;

      const intensitySafe = Number.isFinite(Number(intensity)) ? Math.min(1, Math.max(0, Number(intensity))) : 0;
      if (intensitySafe <= 0.001) {
        if (useGl) {
          glRenderer.render({ intensity: 0, styleKey, color, dpr: 1, pipeline: 'analytic' });
        } else if (ctx) {
          ctx.clearRect(0, 0, w, h);
        }
        raf = requestAnimationFrame(draw);
        return;
      }

      const sens = Math.min(1, Math.max(0, Number(musicalSensitivity) || 0.75));
      const raw = Math.min(1, Math.max(0, levelRef.current)) * sens;
      const baseMod = audioMod.step({
        energy: raw,
        bands: bandsRef.current,
        dt,
        attackMs,
        releaseMs,
        silenceThreshold
      });
      const mod = applyEdgeAudioProfile(styleKey, baseMod);
      notePlaybackMotion({
        playback: mod.silent ? 'idle' : sourceLabel === 'idle' ? 'idle' : 'playing',
        silent: mod.silent
      });

      liveCanvas.dataset.motionProfile = profile;
      liveCanvas.dataset.reducedMotion = reducedMotion ? '1' : '0';
      liveCanvas.dataset.fpsHint = String(Math.round(fpsEma));
      liveCanvas.dataset.level = mod.energy.toFixed(3);
      liveCanvas.dataset.env = mod.energy.toFixed(3);
      liveCanvas.dataset.silence = mod.silent ? '1' : '0';
      liveCanvas.dataset.reactive = mod.reactive;
      liveCanvas.dataset.styleKey = styleKey;
      liveCanvas.dataset.family = meta.family || styleKey;
      liveCanvas.dataset.backend = useGl ? 'webgl2' : 'canvas2d';

      if (useGl) {
        const dprCap = profile === 'economy' ? 1 : profile === 'quality' ? 2 : 1.5;
        const dpr = Math.min(dprCap, window.devicePixelRatio || 1);
        const presence = motionPresence(getAtmosphereMotion());
        glRenderer.render({
          time: t,
          /* Intensité = émission ; ne gonfle pas la géométrie */
          intensity: intensitySafe * (0.42 + 0.58 * mod.body),
          width,
          depth,
          diffusion,
          speed: speed * motion * (0.55 + 0.45 * presence),
          styleKey,
          body: mod.body,
          punch: mod.punch,
          bass: mod.bass,
          mid: mod.mid,
          treble: mod.treble,
          silent: mod.silent && styleKey !== 'minimal',
          color,
          dpr,
          dt: frameDt,
          profile,
          pipeline: profile === 'economy' ? 'analytic' : 'premium',
          zoneMask,
          zoneWeights: zoneWeights || [1, 1, 1, 1],
          presence
        });
        raf = requestAnimationFrame(draw);
        return;
      }

      if (!ctx) {
        raf = requestAnimationFrame(draw);
        return;
      }
      ctx.clearRect(0, 0, w, h);
      const beat = mod.silent ? 0 : 0.18 + 0.82 * mod.energy;
      const bass = mod.bass;
      const treble = mod.treble;
      const spatialAmt = Math.min(1, Math.max(0, Number(spatial) || 0.45));
      const diffAmt = Math.min(1, Math.max(0, Number(diffusion) || 0.55));

      if (mod.silent && styleKey !== 'minimal') {
        if (mod.energy > 0.01) {
          drawOrganicRim(
            w,
            h,
            t,
            mod.energy,
            intensitySafe * mod.energy * 0.25,
            Math.max(6, width * 0.35 * mod.energy),
            0,
            0,
            spatialAmt * 0.3
          );
        }
        raf = requestAnimationFrame(draw);
        return;
      }

      const edge = Math.max(10, width * (0.55 + 0.45 * beat) * (0.7 + diffAmt * 0.55));
      const alpha = intensitySafe * (0.35 + 0.65 * beat);

      if (styleKey === 'minimal') {
        ctx.strokeStyle = mix(Math.round(alpha * 28));
        ctx.lineWidth = 1.25;
        ctx.strokeRect(10, 10, w - 20, h - 20);
      } else if (styleKey === 'spectrum') {
        const n = 40;
        const b = bandsRef.current;
        const hasBands = Array.isArray(b) && b.length > 0;
        for (let i = 0; i < n; i += 1) {
          const x = (i / n) * w;
          const bandV = hasBands ? b[i % b.length] : Math.abs(Math.sin(t * 2 + i * 0.4)) * mod.energy;
          const hh = edge * (0.3 + 0.9 * bandV * beat);
          const g = ctx.createLinearGradient(0, 0, 0, hh);
          g.addColorStop(0, mix(alpha * 65));
          g.addColorStop(1, 'transparent');
          ctx.fillStyle = g;
          ctx.fillRect(x, 0, w / n + 1, hh);
          ctx.fillRect(x, h - hh, w / n + 1, hh);
        }
      } else {
        drawOrganicRim(w, h, t, beat, alpha, edge, bass, treble, spatialAmt);
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    const onRestored = () => setRestoreKey((k) => k + 1);
    liveCanvas.addEventListener('atm-edge-context-restored', onRestored);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      liveCanvas.removeEventListener('atm-edge-context-restored', onRestored);
      glRenderer?.destroy?.();
      audioMod.reset();
    };
  }, [
    restoreKey,
    enabled,
    styleKey,
    intensity,
    speed,
    width,
    color,
    visible,
    reducedMotion,
    motionProfile,
    attackMs,
    releaseMs,
    diffusion,
    spatial,
    silenceThreshold,
    depth,
    musicalSensitivity,
    preferWebgl,
    meta.family,
    meta.renderer,
    zoneMask,
    zoneWeights,
    geometryMode
  ]);

  if (!enabled) return null;
  return (
    <canvas
      ref={ref}
      className="atm-edge"
      data-audio-source={sourceLabel}
      data-style={style}
      data-style-family={meta.family || styleKey}
      data-zone={zoneMask || 'full'}
      data-geometry={geometryMode || 'scene-perimeter'}
      data-testid="atm-edge-canvas"
      aria-hidden
    />
  );
}
