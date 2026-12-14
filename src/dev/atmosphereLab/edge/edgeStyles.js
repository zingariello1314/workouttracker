/**
 * Familles Edge Lighting IAE-01 — identité artistique (pas de simples teintes).
 * renderer: 'webgl' | 'canvas2d'
 */

export const EDGE_STYLE_META = {
  ambient: {
    id: 'ambient',
    label: 'Ambient Cinematic',
    family: 'ambient-cinematic',
    renderer: 'webgl',
    blurb: 'Lumière profonde, diffuse et élégante'
  },
  'ambient-cinematic': {
    id: 'ambient-cinematic',
    label: 'Ambient Cinematic',
    family: 'ambient-cinematic',
    renderer: 'webgl',
    blurb: 'Lumière profonde, diffuse et élégante'
  },
  pulse: {
    id: 'pulse',
    label: 'Travelling Pulse',
    family: 'travelling-pulse',
    renderer: 'webgl',
    blurb: 'Impulsions parcourant le périmètre'
  },
  liquid: {
    id: 'liquid',
    label: 'Liquid Energy',
    family: 'liquid-energy',
    renderer: 'webgl',
    blurb: 'Matière fluide et tourbillons'
  },
  'liquid-wave': {
    id: 'liquid-wave',
    label: 'Liquid Energy',
    family: 'liquid-energy',
    renderer: 'webgl',
    blurb: 'Matière fluide et tourbillons'
  },
  aurora: {
    id: 'aurora',
    label: 'Aurora Volumetric',
    family: 'aurora-volumetric',
    renderer: 'webgl',
    blurb: 'Rubans lumineux organiques'
  },
  'aurora-volumetric': {
    id: 'aurora-volumetric',
    label: 'Aurora Volumetric',
    family: 'aurora-volumetric',
    renderer: 'webgl',
    blurb: 'Rubans lumineux organiques'
  },
  spectrum: {
    id: 'spectrum',
    label: 'Spectrum',
    family: 'spectrum',
    renderer: 'canvas2d',
    blurb: 'Répartition spectrale périphérique'
  },
  minimal: {
    id: 'minimal',
    label: 'Minimal',
    family: 'minimal',
    renderer: 'canvas2d',
    blurb: 'Trait discret'
  },
  nebula: {
    id: 'nebula',
    label: 'Nebula',
    family: 'nebula',
    renderer: 'webgl',
    blurb: 'Nuages lumineux'
  },
  ember: {
    id: 'ember',
    label: 'Ember',
    family: 'ember',
    renderer: 'webgl',
    blurb: 'Particules de profondeur'
  },
  filaments: {
    id: 'filaments',
    label: 'Electric Filaments',
    family: 'electric-filaments',
    renderer: 'webgl',
    blurb: 'Filaments fins ramifiés'
  },
  prismatic: {
    id: 'prismatic',
    label: 'Prismatic Silk',
    family: 'prismatic-silk',
    renderer: 'webgl',
    blurb: 'Rubans irisés'
  }
};

export const EDGE_PRESETS = {
  doux: { intensity: 0.4, depth: 0.5, diffusion: 0.65, musicalSensitivity: 0.4, speedFactor: 0.7 },
  naturel: { intensity: 0.62, depth: 0.55, diffusion: 0.5, musicalSensitivity: 0.65, speedFactor: 1 },
  dynamique: { intensity: 0.78, depth: 0.5, diffusion: 0.42, musicalSensitivity: 0.85, speedFactor: 1.2 },
  /* Spectaculaire mais utilisable — pas d’écran saturé */
  intense: { intensity: 0.88, depth: 0.62, diffusion: 0.38, musicalSensitivity: 0.95, speedFactor: 1.35 }
};

export function resolveEdgeStyleKey(style) {
  const s = String(style || 'ambient');
  if (s === 'liquid-wave' || s === 'liquidWave' || s === 'wave' || s === 'liquid-energy') return 'liquid';
  if (s === 'ambient-cinematic') return 'ambient';
  if (s === 'aurora-volumetric') return 'aurora';
  if (s === 'electric-filaments') return 'filaments';
  if (s === 'prismatic-silk') return 'prismatic';
  if (s === 'travelling-pulse') return 'pulse';
  return s;
}

export function edgeStyleMeta(style) {
  const key = resolveEdgeStyleKey(style);
  return EDGE_STYLE_META[style] || EDGE_STYLE_META[key] || EDGE_STYLE_META.ambient;
}
