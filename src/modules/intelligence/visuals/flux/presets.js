/**
 * Préréglages artistiques Flux — géométrie + matière + présentation.
 */

export const FLUX_PRESETS = {
  obsidienne: {
    id: 'obsidienne',
    label: 'Obsidienne',
    hint: 'Prismatique sombre, reflets ambre localisés',
    shape: 'vortex',
    material: 'obsidian',
    twist: 1.28,
    turbulence: 0.42,
    elongation: 1.18,
    asymmetry: 0.22,
    density: 0.78,
    brightness: 0.92,
    seed: 1103,
  },
  chrome_spectral: {
    id: 'chrome_spectral',
    label: 'Chrome spectral',
    hint: 'Filaments iridescents, densité aérée',
    shape: 'entrelacs',
    material: 'iridescent',
    twist: 1.05,
    turbulence: 0.58,
    elongation: 1.05,
    asymmetry: 0.3,
    density: 0.7,
    brightness: 0.95,
    seed: 2207,
  },
  titane_incandescent: {
    id: 'titane_incandescent',
    label: 'Titane incandescent',
    hint: 'Argent minéral, accents ambre',
    shape: 'vortex',
    material: 'incandescent',
    twist: 1.4,
    turbulence: 0.35,
    elongation: 1.25,
    asymmetry: 0.18,
    density: 0.74,
    brightness: 1.0,
    seed: 3311,
  },
  ultraviolet: {
    id: 'ultraviolet',
    label: 'Ultraviolet',
    hint: 'Organisme spectral, violet froid',
    shape: 'organisme',
    material: 'spectral',
    twist: 0.9,
    turbulence: 0.62,
    elongation: 1.08,
    asymmetry: 0.35,
    density: 0.72,
    brightness: 0.9,
    seed: 4409,
  },
  entrelacs_mineral: {
    id: 'entrelacs_mineral',
    label: 'Entrelacs minéral',
    hint: 'Faisceaux argentés, silhouette asymétrique',
    shape: 'entrelacs',
    material: 'silver',
    twist: 1.12,
    turbulence: 0.5,
    elongation: 1.0,
    asymmetry: 0.28,
    density: 0.8,
    brightness: 0.94,
    seed: 5521,
  },
};

export const DEFAULT_FLUX_PRESET = 'obsidienne';

export function listFluxPresets() {
  return Object.values(FLUX_PRESETS);
}

export function resolveFluxPreset(id) {
  return FLUX_PRESETS[id] || FLUX_PRESETS[DEFAULT_FLUX_PRESET];
}

/** Fusion préréglage + overrides utilisateur */
export function mergeFluxParams(prefs = {}) {
  const base = resolveFluxPreset(prefs.fluxPreset || DEFAULT_FLUX_PRESET);
  return {
    ...base,
    shape: prefs.fluxShape || base.shape,
    material: prefs.fluxMaterial || base.material,
    twist: prefs.fluxTwist ?? base.twist,
    turbulence: prefs.fluxTurbulence ?? base.turbulence,
    elongation: prefs.fluxElongation ?? base.elongation,
    asymmetry: prefs.fluxAsymmetry ?? base.asymmetry,
    density: prefs.labDensity ?? prefs.fluxDensity ?? base.density,
    brightness: prefs.labBrightness ?? prefs.fluxBrightness ?? base.brightness,
    seed: prefs.fluxSeed ?? base.seed,
    quality: prefs.fluxQuality || 'balanced',
  };
}
