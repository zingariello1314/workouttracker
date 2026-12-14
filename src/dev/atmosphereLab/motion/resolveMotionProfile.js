/**
 * Profils PERF Atmosphere — Économie / Équilibré / Qualité / Auto.
 * Chaque profil doit modifier des coûts réels (DPR, skip-frame, lerp, vidéo).
 */

export const MOTION_PROFILES = Object.freeze(['economy', 'balanced', 'quality', 'auto']);

/**
 * @param {string} raw
 * @param {{ reducedMotion?: boolean, fpsHint?: number|null }} [opts]
 * @returns {'economy'|'balanced'|'quality'}
 */
export function resolveEffectiveMotionProfile(raw, opts = {}) {
  if (opts.reducedMotion) return 'economy';
  const p = String(raw || 'balanced').toLowerCase();
  if (p === 'economy' || p === 'quality' || p === 'balanced') return p;
  if (p === 'auto') {
    const fps = Number(opts.fpsHint);
    if (Number.isFinite(fps) && fps > 0 && fps < 40) return 'economy';
    if (Number.isFinite(fps) && fps >= 55) return 'quality';
    return 'balanced';
  }
  return 'balanced';
}

/** Facteurs de coût par profil (consommés Edge / CoverFlow / vidéo). */
export function motionProfileCosts(effective) {
  switch (effective) {
    case 'economy':
      return {
        dprCap: 1,
        skipFrameMod: 2,
        coverLerp: 0.28,
        coverIdleStop: true,
        videoMaxFps: 24,
        edgeSegs: 24
      };
    case 'quality':
      return {
        dprCap: 2,
        skipFrameMod: 1,
        coverLerp: 0.14,
        coverIdleStop: false,
        videoMaxFps: 60,
        edgeSegs: 64
      };
    case 'balanced':
    default:
      return {
        dprCap: 1.5,
        skipFrameMod: 1,
        coverLerp: 0.18,
        coverIdleStop: true,
        videoMaxFps: 30,
        edgeSegs: 48
      };
  }
}
