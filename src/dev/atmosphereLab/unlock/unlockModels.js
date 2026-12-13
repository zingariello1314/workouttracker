/**
 * Bibliothèque de modèles de bouton Déverrouiller (Unlock Studio).
 * Apparence uniquement — aucune règle de sécurité ici.
 */

export const UNLOCK_MODEL_IDS = [
  'U01',
  'U02',
  'U03',
  'U04',
  'U05',
  'U06',
  'U07',
  'U08',
  'U09',
  'U10'
];

/** @typedef {'U01'|'U02'|'U03'|'U04'|'U05'|'U06'|'U07'|'U08'|'U09'|'U10'} UnlockModelId */

/** Paramètre A — écran (UNLOCK-28) */
export const UNLOCK_SCREEN_MODES = [
  { id: 'atmosphere', label: 'Atmosphere' },
  { id: 'historical', label: 'Écran historique Momentum' }
];

/** Paramètre C — présentation du code */
export const UNLOCK_PIN_PRESENTATIONS = [
  { id: 'legacy', label: 'Interface historique Momentum' },
  { id: 'minimal', label: 'PIN minimal' },
  { id: 'glass', label: 'Panneau Glass' },
  { id: 'keypad', label: 'Clavier numérique' },
  { id: 'centered', label: 'Centrée' },
  { id: 'fullscreen', label: 'Plein écran' }
];

/**
 * @type {Record<UnlockModelId, {
 *   id: UnlockModelId,
 *   label: string,
 *   description: string,
 *   defaults: object
 * }>}
 */
export const UNLOCK_MODELS = {
  U01: {
    id: 'U01',
    label: 'Minimal Outline',
    description: 'Contour fin, surface transparente, texte discret.',
    defaults: {
      surface: 'outline',
      radius: 999,
      paddingX: 22,
      paddingY: 10,
      borderWidth: 1,
      opacity: 0.92,
      blur: 0,
      glow: 0,
      icon: 'none',
      iconPosition: 'before',
      fontWeight: 500,
      letterSpacing: 0.04,
      textTransform: 'none',
      hoverScale: 1.02
    }
  },
  U02: {
    id: 'U02',
    label: 'Glass Pill',
    description: 'Pilule translucide avec flou configurable.',
    defaults: {
      surface: 'glass',
      radius: 999,
      paddingX: 28,
      paddingY: 12,
      borderWidth: 1,
      opacity: 0.88,
      blur: 14,
      glow: 0.12,
      icon: 'chevron',
      iconPosition: 'after',
      fontWeight: 560,
      letterSpacing: 0.02,
      textTransform: 'none',
      hoverScale: 1.03
    }
  },
  U03: {
    id: 'U03',
    label: 'Solid Editorial',
    description: 'Surface pleine, typographie affirmée.',
    defaults: {
      surface: 'solid',
      radius: 8,
      paddingX: 26,
      paddingY: 14,
      borderWidth: 0,
      opacity: 1,
      blur: 0,
      glow: 0,
      icon: 'arrow',
      iconPosition: 'after',
      fontWeight: 650,
      letterSpacing: 0.06,
      textTransform: 'uppercase',
      hoverScale: 1.015
    }
  },
  U04: {
    id: 'U04',
    label: 'Circular Lock',
    description: 'Bouton circulaire avec cadenas.',
    defaults: {
      surface: 'glass',
      radius: 9999,
      paddingX: 18,
      paddingY: 18,
      borderWidth: 1,
      opacity: 0.9,
      blur: 10,
      glow: 0.18,
      icon: 'lock',
      iconPosition: 'only',
      fontWeight: 500,
      letterSpacing: 0,
      textTransform: 'none',
      hoverScale: 1.06,
      circular: true
    }
  },
  U05: {
    id: 'U05',
    label: 'Typography Only',
    description: 'Texte éditorial sans conteneur visible.',
    defaults: {
      surface: 'none',
      radius: 0,
      paddingX: 8,
      paddingY: 6,
      borderWidth: 0,
      opacity: 1,
      blur: 0,
      glow: 0,
      icon: 'none',
      iconPosition: 'before',
      fontWeight: 500,
      letterSpacing: 0.12,
      textTransform: 'uppercase',
      hoverScale: 1.01,
      underline: true
    }
  },
  U06: {
    id: 'U06',
    label: 'Immersive Chevron',
    description: 'Chevron d’accès, interaction clic ou glissement.',
    defaults: {
      surface: 'outline',
      radius: 16,
      paddingX: 20,
      paddingY: 14,
      borderWidth: 1,
      opacity: 0.85,
      blur: 0,
      glow: 0.08,
      icon: 'chevron',
      iconPosition: 'after',
      fontWeight: 520,
      letterSpacing: 0.03,
      textTransform: 'none',
      hoverScale: 1.04,
      allowSwipe: true
    }
  },
  U07: {
    id: 'U07',
    label: 'Compact Icon',
    description: 'Icône seule, faible encombrement.',
    defaults: {
      surface: 'glass',
      radius: 12,
      paddingX: 12,
      paddingY: 12,
      borderWidth: 1,
      opacity: 0.9,
      blur: 8,
      glow: 0,
      icon: 'lock',
      iconPosition: 'only',
      fontWeight: 500,
      letterSpacing: 0,
      textTransform: 'none',
      hoverScale: 1.08
    }
  },
  U08: {
    id: 'U08',
    label: 'Ambient Glow',
    description: 'Lumière subtile, accent adaptable.',
    defaults: {
      surface: 'glass',
      radius: 999,
      paddingX: 26,
      paddingY: 12,
      borderWidth: 0,
      opacity: 0.86,
      blur: 16,
      glow: 0.42,
      icon: 'none',
      iconPosition: 'before',
      fontWeight: 560,
      letterSpacing: 0.04,
      textTransform: 'none',
      hoverScale: 1.03
    }
  },
  U09: {
    id: 'U09',
    label: 'Custom',
    description: 'Partir d’un modèle et affiner les propriétés.',
    defaults: {
      surface: 'glass',
      radius: 14,
      paddingX: 24,
      paddingY: 12,
      borderWidth: 1,
      opacity: 0.9,
      blur: 10,
      glow: 0.1,
      icon: 'lock',
      iconPosition: 'before',
      fontWeight: 550,
      letterSpacing: 0.03,
      textTransform: 'none',
      hoverScale: 1.03,
      baseModel: 'U02'
    }
  },
  U10: {
    id: 'U10',
    label: 'Momentum Legacy',
    description: 'Véritable bouton Welcome Gate Momentum — pas une imitation.',
    defaults: {
      surface: 'legacy',
      radius: 12,
      paddingX: 20,
      paddingY: 14,
      borderWidth: 0,
      opacity: 1,
      blur: 0,
      glow: 0,
      icon: 'lock',
      iconPosition: 'before',
      fontWeight: 600,
      letterSpacing: 0,
      textTransform: 'none',
      hoverScale: 1,
      legacyFidelity: true,
      pinPresentation: 'legacy'
    }
  }
};

export const UNLOCK_LABEL_PRESETS = [
  { id: 'unlock', label: 'Déverrouiller' },
  { id: 'enter', label: 'Entrer' },
  { id: 'open', label: 'Ouvrir Momentum' },
  { id: 'custom', label: 'Personnalisé' },
  { id: 'hidden', label: 'Masqué (aria)' }
];

export const UNLOCK_ICONS = ['none', 'lock', 'lock-open', 'arrow', 'chevron'];

export const UNLOCK_TRANSITIONS = [
  { id: 'T01', label: 'Fondu' },
  { id: 'T02', label: 'Slide' },
  { id: 'T03', label: 'Depth' },
  { id: 'T04', label: 'Focus' },
  { id: 'T05', label: 'Wallpaper Continuity' },
  { id: 'T06', label: 'Instantané' }
];

export function resolveUnlockAppearance(partial = {}) {
  const modelId = UNLOCK_MODELS[partial.modelId] ? partial.modelId : 'U02';
  const base = UNLOCK_MODELS[modelId].defaults;
  const pinPresentation =
    partial.pinPresentation ||
    base.pinPresentation ||
    (modelId === 'U10' ? 'legacy' : 'glass');
  const screenMode =
    partial.screenMode === 'historical' ? 'historical' : 'atmosphere';
  return {
    modelId,
    screenMode,
    labelPreset: partial.labelPreset || 'unlock',
    customLabel: partial.customLabel || '',
    hideVisibleLabel: Boolean(partial.hideVisibleLabel),
    fontFamily: partial.fontFamily || "'Instrument Sans', system-ui, sans-serif",
    fontSize: Number.isFinite(partial.fontSize) ? partial.fontSize : 15,
    colorMode: partial.colorMode || 'auto',
    customColor: partial.customColor || '',
    accentFromMusic: Boolean(partial.accentFromMusic),
    visibility: partial.visibility || 'always',
    visibilityDelayMs: Number(partial.visibilityDelayMs) || 0,
    interaction: partial.interaction || 'click',
    animation: partial.animation || 'subtle',
    animationMs: Number(partial.animationMs) || 280,
    transition: partial.transition || 'T01',
    transitionMs: Number(partial.transitionMs) || 420,
    pinPresentation,
    positionLocked: Boolean(partial.positionLocked),
    legacyFidelity: partial.legacyFidelity !== false && modelId === 'U10',
    ...base,
    ...partial,
    modelId,
    screenMode,
    pinPresentation
  };
}
