/**
 * Contrats de dimensionnement A3 — stratégie par type, pas un scale universel.
 */

export const SIZING_POLICIES = {
  INDEPENDENT_AXIS: 'independent-axis',
  PRESERVE_RATIO: 'preserve-ratio',
  RESPONSIVE_LAYOUT: 'responsive-layout',
  TEXT_FIT: 'text-fit',
  TYPO_FILL: 'typo-fill',
  ADAPTIVE_GRID: 'adaptive-grid'
};

/** @type {Record<string, object>} */
export const WIDGET_SIZING = {
  clock: {
    minW: 0.1,
    minH: 0.08,
    preferredW: 0.34,
    preferredH: 0.22,
    resizePolicy: SIZING_POLICIES.TYPO_FILL,
    supportedLayouts: ['monumental', 'apple', 'editorial', 'vertical', 'vertical-rotated', 'momentum'],
    contentFillsBox: true,
    notes: 'Chiffres proportionnels à la boîte ; scaleX/scaleY = condensation'
  },
  date: {
    minW: 0.08,
    minH: 0.04,
    preferredW: 0.28,
    preferredH: 0.08,
    resizePolicy: SIZING_POLICIES.TYPO_FILL,
    supportedLayouts: ['long', 'short', 'numeric', 'weekday', 'day', 'editorial', 'vertical'],
    contentFillsBox: true
  },
  lyrics: {
    minW: 0.18,
    minH: 0.1,
    preferredW: 0.55,
    preferredH: 0.28,
    resizePolicy: SIZING_POLICIES.TEXT_FIT,
    supportedLayouts: ['monumental', 'flow', 'cinema', 'echo', 'karaoke', 'spread', 'typewriter', 'minimal'],
    contentFillsBox: true
  },
  player: {
    minW: 0.18,
    minH: 0.08,
    preferredW: 0.42,
    preferredH: 0.12,
    aspectRatio: null,
    resizePolicy: SIZING_POLICIES.RESPONSIVE_LAYOUT,
    supportedLayouts: ['floating', 'cover', 'minimal', 'compact', 'editorial', 'vertical'],
    contentFillsBox: true
  },
  coverFlow: {
    minW: 0.12,
    minH: 0.12,
    preferredW: 0.28,
    preferredH: 0.22,
    aspectRatio: 1.2,
    resizePolicy: SIZING_POLICIES.PRESERVE_RATIO,
    supportedLayouts: ['solo', 'flow', 'history'],
    contentFillsBox: true
  },
  edge: {
    minW: 1,
    minH: 1,
    resizePolicy: SIZING_POLICIES.INDEPENDENT_AXIS,
    contentFillsBox: true
  },
  background: {
    minW: 1,
    minH: 1,
    resizePolicy: SIZING_POLICIES.INDEPENDENT_AXIS,
    contentFillsBox: true
  },
  calendar: {
    minW: 0.2,
    minH: 0.22,
    preferredW: 0.36,
    preferredH: 0.4,
    resizePolicy: SIZING_POLICIES.ADAPTIVE_GRID,
    supportedLayouts: ['heatmap', 'month', 'quarter', 'stats'],
    contentFillsBox: true
  },
  sessionToday: {
    minW: 0.2,
    minH: 0.16,
    preferredW: 0.32,
    preferredH: 0.36,
    resizePolicy: SIZING_POLICIES.RESPONSIVE_LAYOUT,
    supportedLayouts: ['compact', 'standard', 'extended'],
    contentFillsBox: true
  },
  challenges: {
    minW: 0.16,
    minH: 0.12,
    preferredW: 0.28,
    preferredH: 0.28,
    resizePolicy: SIZING_POLICIES.RESPONSIVE_LAYOUT,
    supportedLayouts: ['compact', 'standard', 'extended'],
    contentFillsBox: true
  },
  gtg: {
    minW: 0.16,
    minH: 0.12,
    preferredW: 0.28,
    preferredH: 0.24,
    resizePolicy: SIZING_POLICIES.RESPONSIVE_LAYOUT,
    supportedLayouts: ['compact', 'standard', 'extended'],
    contentFillsBox: true
  },
  unlockButton: {
    minW: 0.12,
    minH: 0.06,
    preferredW: 0.22,
    preferredH: 0.08,
    resizePolicy: SIZING_POLICIES.RESPONSIVE_LAYOUT,
    supportedLayouts: ['U01', 'U02', 'U03', 'U04', 'U05', 'U06', 'U07', 'U08', 'U09', 'U10'],
    contentFillsBox: true,
    notes: 'U10 conserve dimensions intrinsèques Legacy ; min zone interactive 44px'
  }
};

/**
 * Contrats par variante (§20 complément R018).
 * Complète WIDGET_SIZING sans seconde architecture.
 */
export const VARIANT_SIZING = {
  'player:cover': {
    preferredAspectRatio: 0.85,
    supportedLayouts: ['stack-cover', 'side-cover'],
    densityModes: ['compact', 'standard', 'extended'],
    overflowPolicy: 'reflow',
    contentFitPolicy: 'fit-container',
    essentialContent: ['controls', 'title'],
    secondaryContent: ['cover', 'progress', 'artist']
  },
  'player:minimal': {
    preferredAspectRatio: 4.5,
    supportedLayouts: ['inline'],
    densityModes: ['compact', 'standard'],
    overflowPolicy: 'ellipsis',
    contentFitPolicy: 'fit-content',
    essentialContent: ['controls', 'title'],
    secondaryContent: ['progress']
  },
  'player:floating': {
    preferredAspectRatio: 3.2,
    supportedLayouts: ['floating-bar'],
    densityModes: ['compact', 'standard'],
    overflowPolicy: 'reflow',
    contentFitPolicy: 'fit-container',
    essentialContent: ['controls'],
    secondaryContent: ['title', 'cover']
  },
  'player:compact': {
    preferredAspectRatio: 3.8,
    supportedLayouts: ['compact-row'],
    densityModes: ['compact'],
    overflowPolicy: 'ellipsis',
    contentFitPolicy: 'fit-content',
    essentialContent: ['controls', 'title'],
    secondaryContent: []
  },
  'player:vertical': {
    preferredAspectRatio: 0.7,
    supportedLayouts: ['stack-vertical'],
    densityModes: ['standard', 'extended'],
    overflowPolicy: 'reflow',
    contentFitPolicy: 'fit-container',
    essentialContent: ['cover', 'controls'],
    secondaryContent: ['title', 'artist', 'progress']
  },
  'lyrics:monumental': {
    preferredAspectRatio: null,
    supportedLayouts: ['monumental-center'],
    densityModes: ['standard', 'extended'],
    overflowPolicy: 'text-fit',
    contentFitPolicy: 'fit-container',
    essentialContent: ['active-line'],
    secondaryContent: ['prev-line', 'next-line']
  },
  'lyrics:flow': {
    preferredAspectRatio: null,
    supportedLayouts: ['flow-scroll'],
    densityModes: ['compact', 'standard', 'extended'],
    overflowPolicy: 'internal-scroll',
    contentFitPolicy: 'fit-container',
    essentialContent: ['active-line'],
    secondaryContent: ['context-lines']
  },
  'lyrics:minimal': {
    preferredAspectRatio: null,
    supportedLayouts: ['single-line'],
    densityModes: ['compact'],
    overflowPolicy: 'ellipsis',
    contentFitPolicy: 'fit-content',
    essentialContent: ['active-line'],
    secondaryContent: []
  },
  'coverFlow:solo': {
    preferredAspectRatio: 1,
    supportedLayouts: ['solo'],
    densityModes: ['standard'],
    overflowPolicy: 'intrinsic',
    contentFitPolicy: 'preserve-ratio',
    essentialContent: ['cover'],
    secondaryContent: []
  },
  'coverFlow:flow': {
    preferredAspectRatio: 1.4,
    supportedLayouts: ['perspective-row'],
    densityModes: ['compact', 'standard', 'extended'],
    overflowPolicy: 'intentional-overlap',
    contentFitPolicy: 'preserve-ratio',
    essentialContent: ['active-cover'],
    secondaryContent: ['neighbors']
  },
  'clock:monumental': {
    preferredAspectRatio: 2.8,
    supportedLayouts: ['horizontal-fill'],
    densityModes: ['standard', 'extended'],
    overflowPolicy: 'typo-fill',
    contentFitPolicy: 'fit-container',
    essentialContent: ['time'],
    secondaryContent: ['separator']
  },
  'clock:vertical': {
    preferredAspectRatio: 0.55,
    supportedLayouts: ['stacked-digits'],
    densityModes: ['standard', 'extended'],
    overflowPolicy: 'typo-fill',
    contentFitPolicy: 'fit-container',
    essentialContent: ['hours', 'minutes'],
    secondaryContent: ['separator']
  },
  'date:long': {
    preferredAspectRatio: 4,
    supportedLayouts: ['single-line', 'wrapped'],
    densityModes: ['compact', 'standard'],
    overflowPolicy: 'wrap-or-fit',
    contentFitPolicy: 'fit-container',
    essentialContent: ['weekday', 'day', 'month'],
    secondaryContent: ['year']
  },
  'date:vertical': {
    preferredAspectRatio: 0.7,
    supportedLayouts: ['stacked'],
    densityModes: ['standard', 'extended'],
    overflowPolicy: 'typo-fill',
    contentFitPolicy: 'fit-container',
    essentialContent: ['day'],
    secondaryContent: ['weekday', 'month', 'year']
  },
  'sessionToday:compact': {
    preferredAspectRatio: null,
    supportedLayouts: ['list-compact'],
    densityModes: ['compact'],
    overflowPolicy: 'internal-scroll',
    contentFitPolicy: 'fit-container',
    essentialContent: ['title', 'progress', 'exercise-rows'],
    secondaryContent: ['sets']
  },
  'sessionToday:extended': {
    preferredAspectRatio: null,
    supportedLayouts: ['list-detail'],
    densityModes: ['extended'],
    overflowPolicy: 'internal-scroll',
    contentFitPolicy: 'fit-container',
    essentialContent: ['title', 'progress', 'exercise-rows', 'sets', 'actions'],
    secondaryContent: ['weights', 'notes']
  },
  'challenges:compact': {
    preferredAspectRatio: null,
    supportedLayouts: ['chips'],
    densityModes: ['compact'],
    overflowPolicy: 'internal-scroll',
    contentFitPolicy: 'fit-container',
    essentialContent: ['name', 'progress'],
    secondaryContent: []
  },
  'challenges:extended': {
    preferredAspectRatio: null,
    supportedLayouts: ['list-detail', 'cards'],
    densityModes: ['standard', 'extended'],
    overflowPolicy: 'internal-scroll',
    contentFitPolicy: 'fit-container',
    essentialContent: ['name', 'progress', 'actions'],
    secondaryContent: ['unit', 'mode', 'reward']
  },
  'gtg:compact': {
    preferredAspectRatio: null,
    supportedLayouts: ['segmented-compact'],
    densityModes: ['compact'],
    overflowPolicy: 'internal-scroll',
    contentFitPolicy: 'fit-container',
    essentialContent: ['exercise', 'passes'],
    secondaryContent: ['reps-or-duration']
  },
  'gtg:extended': {
    preferredAspectRatio: null,
    supportedLayouts: ['segmented-passes'],
    densityModes: ['extended'],
    overflowPolicy: 'internal-scroll',
    contentFitPolicy: 'fit-container',
    essentialContent: ['exercise', 'passes', 'reps-or-duration'],
    secondaryContent: ['windows', 'quota']
  },
  'unlockButton:U10': {
    preferredAspectRatio: 4.2,
    minWidthPx: 180,
    minHeightPx: 44,
    supportedLayouts: ['legacy-intrinsic'],
    densityModes: ['historical', 'adapted'],
    overflowPolicy: 'intrinsic',
    contentFitPolicy: 'fit-content',
    essentialContent: ['label', 'icon'],
    secondaryContent: []
  },
  'calendar:heatmap': {
    preferredAspectRatio: null,
    supportedLayouts: ['grid-7col'],
    densityModes: ['compact', 'standard', 'extended'],
    overflowPolicy: 'adaptive-cell',
    contentFitPolicy: 'fit-container',
    essentialContent: ['cells', 'day-numbers'],
    secondaryContent: ['stripes', 'stats']
  }
};

export function getSizingContract(type, variant = null) {
  const base = WIDGET_SIZING[type] || {
    minW: 0.08,
    minH: 0.06,
    resizePolicy: SIZING_POLICIES.INDEPENDENT_AXIS,
    contentFillsBox: false
  };
  if (!variant) return base;
  const key = `${type}:${variant}`;
  const v = VARIANT_SIZING[key];
  if (!v) return base;
  return { ...base, ...v, variant };
}

/**
 * Stratégie de disposition recommandée selon boîte (complément §20).
 */
export function resolveAdaptiveLayout(type, variant, box = {}) {
  const contract = getSizingContract(type, variant);
  const w = box.w || 0;
  const h = box.h || 0;
  const density =
    h < 140 || w < 180 ? 'compact' : h > 420 && w > 280 ? 'extended' : 'standard';
  const layouts = contract.supportedLayouts || ['default'];
  let layout = layouts[0];
  if (type === 'player') {
    if (variant === 'cover' || variant === 'vertical') {
      layout = w >= h * 1.1 ? 'side-cover' : 'stack-cover';
    } else if (w < 220) layout = 'compact-row';
  }
  if (type === 'sessionToday') {
    layout = density === 'extended' ? 'list-detail' : density === 'compact' ? 'list-compact' : 'list-standard';
  }
  if (type === 'unlockButton' && variant === 'U10') {
    layout = 'legacy-intrinsic';
  }
  return {
    density,
    layout,
    contract,
    forbidden: ['scale-whole-widget', 'overflow-hidden-as-only-fix', 'silent-content-drop']
  };
}

/**
 * Estime une taille typo pour remplir une boîte (horloge monumentale).
 * @returns {{ fontPx: number, scaleX: number, scaleY: number }}
 */
export function clockTypoFromBox(boxW, boxH, { model = 'monumental', preserveRatio = false } = {}) {
  if (!boxW || !boxH) return { fontPx: 96, scaleX: 0.78, scaleY: 1.2 };
  const isVertical = model === 'vertical' || model === 'vertical-rotated';
  if (isVertical) {
    const fontPx = Math.max(28, Math.min(220, Math.floor(boxH * 0.42)));
    const scaleX = preserveRatio ? 1 : Math.max(0.45, Math.min(1.35, boxW / Math.max(40, fontPx * 1.6)));
    const scaleY = preserveRatio ? 1 : Math.max(0.7, Math.min(1.6, boxH / Math.max(40, fontPx * 2.2)));
    return { fontPx, scaleX, scaleY };
  }
  // HH:MM ≈ 4.5 glyphes
  const fontPx = Math.max(24, Math.min(240, Math.floor(Math.min(boxH * 0.72, boxW / 3.2))));
  const scaleX = preserveRatio
    ? 1
    : Math.max(0.45, Math.min(1.4, (boxW / Math.max(1, fontPx * 3.4)) * 0.95));
  const scaleY = preserveRatio
    ? 1
    : Math.max(0.65, Math.min(1.85, (boxH / Math.max(1, fontPx)) * 0.92));
  return { fontPx, scaleX, scaleY };
}

export function dateTypoFromBox(boxW, boxH) {
  if (!boxW || !boxH) return { fontPx: 18 };
  return { fontPx: Math.max(11, Math.min(64, Math.floor(Math.min(boxH * 0.55, boxW / 12)))) };
}
