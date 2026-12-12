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
  }
};

export function getSizingContract(type) {
  return WIDGET_SIZING[type] || {
    minW: 0.08,
    minH: 0.06,
    resizePolicy: SIZING_POLICIES.INDEPENDENT_AXIS,
    contentFillsBox: false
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
