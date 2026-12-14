/**
 * IAE-02 — interprétation musicale par famille Edge.
 * Même signal, poids et temporalités différents (pas un simple gain).
 */

export const EDGE_AUDIO_PROFILES = {
  ambient: {
    punch: 0.15,
    body: 1.0,
    bass: 0.85,
    mid: 0.35,
    treble: 0.2,
    remanence: 0.72,
    ambienceSlow: 1.35
  },
  pulse: {
    punch: 1.25,
    body: 0.45,
    bass: 0.4,
    mid: 0.3,
    treble: 0.55,
    remanence: 0.25,
    ambienceSlow: 0.6
  },
  liquid: {
    punch: 0.45,
    body: 0.9,
    bass: 1.2,
    mid: 0.95,
    treble: 0.35,
    remanence: 0.55,
    ambienceSlow: 1.1
  },
  aurora: {
    punch: 0.35,
    body: 0.85,
    bass: 0.55,
    mid: 0.75,
    treble: 0.65,
    remanence: 0.6,
    ambienceSlow: 1.2
  },
  nebula: {
    punch: 0.2,
    body: 1.05,
    bass: 0.95,
    mid: 0.5,
    treble: 0.25,
    remanence: 0.8,
    ambienceSlow: 1.45
  },
  ember: {
    punch: 1.1,
    body: 0.5,
    bass: 0.35,
    mid: 0.4,
    treble: 0.9,
    remanence: 0.35,
    ambienceSlow: 0.7
  },
  filaments: {
    punch: 0.7,
    body: 0.4,
    bass: 0.25,
    mid: 0.55,
    treble: 1.25,
    remanence: 0.3,
    ambienceSlow: 0.65
  },
  prismatic: {
    punch: 0.4,
    body: 0.7,
    bass: 0.35,
    mid: 0.85,
    treble: 1.0,
    remanence: 0.5,
    ambienceSlow: 0.95
  },
  spectrum: {
    punch: 0.6,
    body: 0.8,
    bass: 0.8,
    mid: 0.8,
    treble: 0.8,
    remanence: 0.4,
    ambienceSlow: 0.9
  },
  minimal: {
    punch: 0.2,
    body: 0.5,
    bass: 0.3,
    mid: 0.3,
    treble: 0.25,
    remanence: 0.2,
    ambienceSlow: 0.5
  }
};

export function applyEdgeAudioProfile(styleKey, mod) {
  const p = EDGE_AUDIO_PROFILES[styleKey] || EDGE_AUDIO_PROFILES.ambient;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  return {
    ...mod,
    punch: clamp01(mod.punch * p.punch),
    body: clamp01(mod.body * p.body),
    bass: clamp01(mod.bass * p.bass),
    mid: clamp01(mod.mid * p.mid),
    treble: clamp01(mod.treble * p.treble),
    depth: clamp01(mod.depth * (0.65 + p.bass * 0.35)),
    detail: clamp01(mod.detail * (0.5 + p.treble * 0.5)),
    remanence: p.remanence,
    ambienceSlow: p.ambienceSlow
  };
}
