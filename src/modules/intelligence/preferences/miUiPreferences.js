/**
 * Préférences UI Momentum Intelligence (hors didacticiel TRINITY).
 * Scopées par utilisateur. Ne touchent pas aux données sport / Garmin / etc.
 */

export const MI_UI_PREFS_PREFIX = 'momentum.intelligence.ui.v1';
export const MI_UI_PREFS_EVENT = 'miUiPreferencesUpdated';

const DEFAULTS = Object.freeze({
  trinityVisibleInWorkspace: true,
  trinityHidden: false,
  labRepresentation: 'flux',
  labDensity: 0.72,
  labConnections: 0.45,
  labSize: 0.85,
  labBrightness: 0.92,
  analysisModeDefault: 'normal',
  memoryView: 'cards',
  systemSection: 'overview',
  labSection: 'appearance',
  activityFilter: 'all',
  hiddenTechMetrics: [],
  drafts: [],
  activeDraftId: null,
  /* Flux / MI-ART */
  fluxPreset: 'obsidienne',
  fluxShape: 'vortex',
  fluxMaterial: 'obsidian',
  fluxTwist: 1.28,
  fluxTurbulence: 0.42,
  fluxElongation: 1.18,
  fluxAsymmetry: 0.22,
  fluxQuality: 'balanced',
  fluxSeed: 1103,
  /* Particules / isolation couches (MI-ART v3.1) */
  showParticles: true,
  particlePixelSize: 2.6,
  fluxDebugLayer: 'full',
  fluxRenderMode: 'lines',
  /* Personnalité — config locale (non appliquée au moteur tant que MA3-C) */
  personality: Object.freeze({
    franchise: 0.55,
    formalite: 0.45,
    chaleur: 0.5,
    humour: 0.35,
    concision: 0.5,
    profondeur: 0.55,
  }),
  personalityAppliedNote:
    'Configuration enregistrée localement — appliquée aux prochaines générations (style uniquement).',
});

const FLUX_SHAPES = new Set(['entrelacs', 'vortex', 'organisme']);
const FLUX_MATERIALS = new Set(['silver', 'iridescent', 'incandescent', 'spectral', 'obsidian']);
const FLUX_QUALITIES = new Set(['eco', 'balanced', 'high']);
const FLUX_PRESETS = new Set([
  'obsidienne',
  'chrome_spectral',
  'titane_incandescent',
  'ultraviolet',
  'entrelacs_mineral',
  'custom',
]);

function scopeKey(userId) {
  const id = userId != null && String(userId).trim() !== '' ? String(userId) : 'anonymous';
  return `${MI_UI_PREFS_PREFIX}:${id}`;
}

function clamp01(n) {
  return Math.min(1, Math.max(0, n));
}

function normalize(raw) {
  const base = { ...DEFAULTS, drafts: [], hiddenTechMetrics: [] };
  if (!raw || typeof raw !== 'object') return base;

  if (typeof raw.trinityVisibleInWorkspace === 'boolean') {
    base.trinityVisibleInWorkspace = raw.trinityVisibleInWorkspace;
  }
  if (typeof raw.trinityHidden === 'boolean') {
    base.trinityHidden = raw.trinityHidden;
  }
  if (typeof raw.activityFilter === 'string') base.activityFilter = raw.activityFilter;
  if (['spectre', 'flux', 'constellation'].includes(raw.labRepresentation)) {
    base.labRepresentation = raw.labRepresentation;
  }
  for (const k of ['labDensity', 'labConnections', 'labSize', 'labBrightness']) {
    if (typeof raw[k] === 'number' && Number.isFinite(raw[k])) {
      base[k] = clamp01(raw[k]);
    }
  }
  if (['normal', 'deep'].includes(raw.analysisModeDefault)) {
    base.analysisModeDefault = raw.analysisModeDefault;
  }
  if (['cards', 'timeline', 'profile', 'map'].includes(raw.memoryView)) {
    base.memoryView = raw.memoryView;
  }
  if (typeof raw.systemSection === 'string') base.systemSection = raw.systemSection;
  if (typeof raw.labSection === 'string') base.labSection = raw.labSection;
  if (Array.isArray(raw.hiddenTechMetrics)) base.hiddenTechMetrics = raw.hiddenTechMetrics.map(String);
  if (Array.isArray(raw.drafts)) base.drafts = raw.drafts;
  if (raw.activeDraftId == null || typeof raw.activeDraftId === 'string') {
    base.activeDraftId = raw.activeDraftId ?? null;
  }

  /* Migration douce : anciennes prefs spectre → flux si jamais écrites */
  if (FLUX_PRESETS.has(raw.fluxPreset)) base.fluxPreset = raw.fluxPreset;
  if (FLUX_SHAPES.has(raw.fluxShape)) base.fluxShape = raw.fluxShape;
  if (FLUX_MATERIALS.has(raw.fluxMaterial)) base.fluxMaterial = raw.fluxMaterial;
  if (FLUX_QUALITIES.has(raw.fluxQuality)) base.fluxQuality = raw.fluxQuality;
  for (const k of ['fluxTwist', 'fluxTurbulence', 'fluxElongation', 'fluxAsymmetry']) {
    if (typeof raw[k] === 'number' && Number.isFinite(raw[k])) {
      base[k] = Math.min(2.5, Math.max(0, raw[k]));
    }
  }
  if (typeof raw.fluxSeed === 'number' && Number.isFinite(raw.fluxSeed)) {
    base.fluxSeed = raw.fluxSeed >>> 0;
  }

  if (typeof raw.showParticles === 'boolean') base.showParticles = raw.showParticles;
  /* Migration : anciennes tailles monde / densités ne doivent PAS devenir pixelSize */
  if (typeof raw.particlePixelSize === 'number' && Number.isFinite(raw.particlePixelSize)) {
    base.particlePixelSize = Math.min(5.5, Math.max(1.2, raw.particlePixelSize));
  }
  if (['full', 'filaments', 'particles', 'filaments+particles'].includes(raw.fluxDebugLayer)) {
    base.fluxDebugLayer = raw.fluxDebugLayer;
  }
  if (['lines', 'hybrid', 'tubes'].includes(raw.fluxRenderMode)) {
    base.fluxRenderMode = raw.fluxRenderMode;
  }

  if (raw.personality && typeof raw.personality === 'object') {
    const p = { ...DEFAULTS.personality };
    for (const k of Object.keys(p)) {
      if (typeof raw.personality[k] === 'number' && Number.isFinite(raw.personality[k])) {
        p[k] = clamp01(raw.personality[k]);
      }
    }
    base.personality = p;
  }

  return base;
}

export function readMiUiPreferences(userId) {
  try {
    const raw = localStorage.getItem(scopeKey(userId));
    if (!raw) return normalize(null);
    return normalize(JSON.parse(raw));
  } catch {
    return normalize(null);
  }
}

export function writeMiUiPreferences(patch, userId) {
  const next = normalize({ ...readMiUiPreferences(userId), ...patch });
  try {
    localStorage.setItem(scopeKey(userId), JSON.stringify(next));
    window.dispatchEvent(
      new CustomEvent(MI_UI_PREFS_EVENT, { detail: { prefs: next, userId: userId ?? null } })
    );
  } catch (e) {
    console.warn('[miUiPreferences] write failed', e?.message || e);
  }
  return next;
}

export function getMiUiDefaults() {
  return { ...DEFAULTS, drafts: [], hiddenTechMetrics: [] };
}
