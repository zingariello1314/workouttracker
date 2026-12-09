/** Niveaux de qualité — pointSizePx = pixels CSS (pas unités monde). */

export const QUALITY_PRESETS = {
  eco: {
    id: 'eco',
    label: 'Économique',
    filaments: 420,
    steps: 42,
    stepSize: 0.048,
    particles: 110,
    dpr: 1,
    pointSizePx: 2.6,
  },
  balanced: {
    id: 'balanced',
    label: 'Équilibré',
    filaments: 920,
    steps: 64,
    stepSize: 0.042,
    particles: 220,
    dpr: 1.5,
    pointSizePx: 3.0,
  },
  high: {
    id: 'high',
    label: 'Haute qualité',
    filaments: 1480,
    steps: 84,
    stepSize: 0.036,
    particles: 320,
    dpr: 2,
    pointSizePx: 3.4,
  },
};

export function resolveQuality(id) {
  return QUALITY_PRESETS[id] || QUALITY_PRESETS.balanced;
}
