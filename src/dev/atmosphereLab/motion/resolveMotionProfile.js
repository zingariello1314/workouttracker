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
  // reducedMotion est un mode d’accessibilité distinct du profil Économie.
  const p = String(raw || 'balanced').toLowerCase();
  if (p === 'economy' || p === 'quality' || p === 'balanced') return p;
  if (p === 'auto') {
    return nextAutoMotionProfile(opts.currentProfile || 'balanced', opts.fpsHint);
  }
  return 'balanced';
}

/**
 * Auto sous charge : descente rapide, remontée plus exigeante (hystérésis).
 * Évite le yo-yo qualité autour des seuils 40/55 fps.
 */
export function nextAutoMotionProfile(current, fpsHint) {
  const cur =
    current === 'economy' || current === 'quality' || current === 'balanced' ? current : 'balanced';
  const fps = Number(fpsHint);
  if (!Number.isFinite(fps) || fps <= 0) return cur;
  if (cur === 'quality') {
    if (fps < 32) return 'economy';
    if (fps < 42) return 'balanced';
    return 'quality';
  }
  if (cur === 'economy') {
    if (fps >= 58) return 'quality';
    if (fps >= 50) return 'balanced';
    return 'economy';
  }
  if (fps < 36) return 'economy';
  if (fps >= 58) return 'quality';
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
