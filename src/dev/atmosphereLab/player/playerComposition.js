/**
 * IAE-03 — composition adaptative des lecteurs.
 * Chaque famille dispose d’une présentation selon le ratio du module.
 */

export const PLAYER_ASPECT = {
  horizontal: 'horizontal',
  vertical: 'vertical',
  square: 'square',
  compact: 'compact',
  xl: 'xl'
};

export function resolvePlayerAspect(w, h) {
  if (!w || !h) return PLAYER_ASPECT.horizontal;
  const r = w / h;
  const area = w * h;
  if (area < 140 * 90 || w < 220 || h < 72) return PLAYER_ASPECT.compact;
  if (r < 0.85) return PLAYER_ASPECT.vertical;
  if (r >= 0.85 && r <= 1.2) return PLAYER_ASPECT.square;
  if (w >= 560 && h >= 160) return PLAYER_ASPECT.xl;
  return PLAYER_ASPECT.horizontal;
}

/** Dimensions recommandées (fractions de scène) — action explicite Studio. */
export const PLAYER_RECOMMENDED_SIZE = {
  floating: { w: 0.42, h: 0.12 },
  'liquid-glass': { w: 0.44, h: 0.16 },
  editorial: { w: 0.48, h: 0.28 },
  showcase: { w: 0.36, h: 0.42 },
  cover: { w: 0.36, h: 0.42 },
  vinyl: { w: 0.46, h: 0.22 },
  hifi: { w: 0.5, h: 0.2 },
  minimal: { w: 0.34, h: 0.08 },
  compact: { w: 0.28, h: 0.1 },
  vertical: { w: 0.22, h: 0.48 }
};

/**
 * Plan de composition : qui afficher, densités art/meta/controls.
 * @returns {{ aspect: string, showArt: boolean, artWeight: number, metaWeight: number, controls: 'full'|'play'|'hidden', progress: boolean, density: string, grid: string }}
 */
export function planPlayerComposition(layout, boxW, boxH) {
  const aspect = resolvePlayerAspect(boxW, boxH);
  const base = {
    aspect,
    showArt: true,
    artWeight: 0.38,
    metaWeight: 0.42,
    controls: 'full',
    progress: true,
    density: aspect === PLAYER_ASPECT.compact ? 'compact' : aspect === PLAYER_ASPECT.xl ? 'wide' : 'standard',
    grid: 'row'
  };

  if (layout === 'minimal') {
    return { ...base, showArt: false, controls: 'play', progress: aspect !== PLAYER_ASPECT.compact, grid: 'row', artWeight: 0 };
  }
  if (layout === 'vinyl') {
    if (aspect === PLAYER_ASPECT.vertical || aspect === PLAYER_ASPECT.square) {
      return { ...base, grid: 'stack', artWeight: 0.55, metaWeight: 0.3, showArt: true };
    }
    return { ...base, grid: 'row', artWeight: 0.4, showArt: true };
  }
  if (layout === 'hifi') {
    return {
      ...base,
      grid: aspect === PLAYER_ASPECT.vertical ? 'stack' : 'row',
      showArt: aspect !== PLAYER_ASPECT.compact,
      artWeight: 0.28,
      metaWeight: 0.45
    };
  }
  if (layout === 'editorial') {
    return {
      ...base,
      grid: aspect === PLAYER_ASPECT.vertical ? 'stack' : 'split',
      artWeight: aspect === PLAYER_ASPECT.horizontal || aspect === PLAYER_ASPECT.xl ? 0.42 : 0.55,
      metaWeight: 0.48,
      showArt: true
    };
  }
  if (layout === 'showcase' || layout === 'cover') {
    return {
      ...base,
      grid: 'overlay',
      artWeight: 1,
      metaWeight: 0.35,
      showArt: true,
      controls: aspect === PLAYER_ASPECT.compact ? 'play' : 'full'
    };
  }
  if (layout === 'floating') {
    return {
      ...base,
      grid: 'capsule',
      showArt: aspect !== PLAYER_ASPECT.compact,
      artWeight: 0.22,
      controls: aspect === PLAYER_ASPECT.compact ? 'play' : 'full',
      progress: aspect === PLAYER_ASPECT.xl || aspect === PLAYER_ASPECT.horizontal
    };
  }
  if (layout === 'vertical') {
    return { ...base, grid: 'stack', artWeight: 0.58, metaWeight: 0.28, showArt: true };
  }
  if (layout === 'liquid-glass') {
    return {
      ...base,
      grid: aspect === PLAYER_ASPECT.vertical ? 'stack' : 'row',
      artWeight: 0.36,
      showArt: aspect !== PLAYER_ASPECT.compact
    };
  }
  // compact / default
  return {
    ...base,
    showArt: aspect !== PLAYER_ASPECT.compact,
    controls: aspect === PLAYER_ASPECT.compact ? 'play' : 'full',
    progress: true
  };
}
