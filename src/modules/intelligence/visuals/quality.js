/** Niveaux de qualité — pointPixelSize = pixels CSS (pas unités monde). */

export const QUALITY_PRESETS = {
  eco: {
    id: 'eco',
    label: 'Économique',
    filaments: 420,
    steps: 42,
    stepSize: 0.048,
    particles: 120,
    dpr: 1,
    /** @deprecated world-unit mistake — keep alias for migration */
    pointSize: 0.012,
    pointPixelSize: 1.6,
  },
  balanced: {
    id: 'balanced',
    label: 'Équilibré',
    filaments: 920,
    steps: 64,
    stepSize: 0.042,
    particles: 280,
    dpr: 1.5,
    pointSize: 0.014,
    pointPixelSize: 2.0,
  },
  high: {
    id: 'high',
    label: 'Haute qualité',
    filaments: 1480,
    steps: 84,
    stepSize: 0.036,
    particles: 480,
    dpr: 2,
    pointSize: 0.016,
    pointPixelSize: 2.35,
  },
};

export function resolveQuality(id) {
  return QUALITY_PRESETS[id] || QUALITY_PRESETS.balanced;
}
