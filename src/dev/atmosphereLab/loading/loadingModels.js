/**
 * Bibliothèque de chargements Atmosphere (A4.2 / LOAD-04).
 * Directions graphiques distinctes — pas de faux pourcentage.
 */

export const LOADING_MODELS = {
  L01: {
    id: 'L01',
    label: 'Minimal Line',
    description: 'Fine ligne de progression, typographie discrète.',
    defaults: {
      indicator: 'line',
      showBrand: false,
      showClock: true,
      showDate: false,
      intensity: 0.35,
      typography: 'instrument'
    }
  },
  L02: {
    id: 'L02',
    label: 'Editorial',
    description: 'Identité typographique Momentum, hiérarchie éditoriale.',
    defaults: {
      indicator: 'text',
      showBrand: true,
      showClock: false,
      showDate: false,
      intensity: 0.4,
      typography: 'newsreader'
    }
  },
  L03: {
    id: 'L03',
    label: 'Wallpaper Reveal',
    description: 'Apparition progressive du fond puis des éléments autorisés.',
    defaults: {
      indicator: 'veil',
      showBrand: false,
      showClock: true,
      showDate: true,
      intensity: 0.55,
      typography: 'instrument'
    }
  },
  L04: {
    id: 'L04',
    label: 'Ambient',
    description: 'Transition lumineuse légère et organique.',
    defaults: {
      indicator: 'glow',
      showBrand: false,
      showClock: true,
      showDate: false,
      intensity: 0.45,
      typography: 'instrument'
    }
  },
  L05: {
    id: 'L05',
    label: 'Cinematic',
    description: 'Transition maîtrisée entre identité Momentum et Atmosphere.',
    defaults: {
      indicator: 'depth',
      showBrand: true,
      showClock: true,
      showDate: false,
      intensity: 0.6,
      typography: 'space'
    }
  },
  L06: {
    id: 'L06',
    label: 'Instant',
    description: 'Affichage immédiat des éléments disponibles, sans animation décorative.',
    defaults: {
      indicator: 'none',
      showBrand: false,
      showClock: true,
      showDate: true,
      intensity: 0,
      typography: 'instrument'
    }
  },
  L07: {
    id: 'L07',
    label: 'Legacy',
    description: 'Expérience historique Momentum lorsque compatible.',
    defaults: {
      indicator: 'legacy',
      showBrand: true,
      showClock: false,
      showDate: false,
      intensity: 0.5,
      typography: 'instrument'
    }
  }
};

/** Couches de disponibilité honnêtes (LOAD-02 / LOAD-07) */
export const LOADING_LAYERS = [
  { id: 'immediate', label: 'Immédiat', items: ['background', 'clock', 'date', 'identity', 'indicator'] },
  { id: 'interactive', label: 'Interactif', items: ['unlock', 'essential-controls'] },
  { id: 'media', label: 'Musical', items: ['source', 'metadata', 'cover', 'lyrics', 'audio'] },
  { id: 'sport', label: 'Métier', items: ['calendar', 'program', 'today', 'challenges', 'gtg'] }
];

export function resolveLoadingAppearance(partial = {}) {
  const modelId = LOADING_MODELS[partial.modelId] ? partial.modelId : 'L01';
  const base = LOADING_MODELS[modelId].defaults;
  return {
    modelId,
    reducedMotion: Boolean(partial.reducedMotion),
    showSteps: partial.showSteps !== false,
    ...base,
    ...partial,
    modelId
  };
}

/**
 * Progression honnête — jamais de faux %.
 * @param {{ layers?: Record<string, 'pending'|'ready'|'error'|'skipped'> }} state
 */
export function computeHonestLoadingProgress(state = {}) {
  const layers = state.layers || {};
  const order = LOADING_LAYERS.map((l) => l.id);
  const known = order.filter((id) => layers[id] != null);
  if (!known.length) {
    return { kind: 'indeterminate', label: 'Chargement…', ratio: null, ready: false };
  }
  const readyCount = known.filter((id) => layers[id] === 'ready' || layers[id] === 'skipped').length;
  const blocked = known.some((id) => layers[id] === 'error');
  const allReady = known.length === order.length && readyCount === known.length;
  // Ratio seulement si toutes les couches trackées ont un état défini
  const ratio = known.length ? readyCount / known.length : null;
  return {
    kind: ratio == null ? 'indeterminate' : 'determined',
    ratio,
    label: blocked
      ? 'Certaines ressources sont indisponibles'
      : allReady
        ? 'Prêt'
        : 'Chargement…',
    ready: allReady && !blocked,
    layers: { ...layers }
  };
}
