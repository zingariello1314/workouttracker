/**
 * Préférences UI Momentum Intelligence (hors didacticiel TRINITY).
 * Scopées par utilisateur. Ne touchent pas aux données sport / Garmin / etc.
 */

export const MI_UI_PREFS_PREFIX = 'momentum.intelligence.ui.v1';
export const MI_UI_PREFS_EVENT = 'miUiPreferencesUpdated';

const DEFAULTS = Object.freeze({
  trinityVisibleInWorkspace: true,
  labRepresentation: 'spectre',
  labDensity: 0.55,
  labConnections: 0.4,
  labSize: 0.7,
  labBrightness: 0.6,
  analysisModeDefault: 'normal',
  memoryView: 'cards',
  systemSection: 'overview',
  labSection: 'appearance',
  hiddenTechMetrics: [],
  drafts: [],
  activeDraftId: null,
});

function scopeKey(userId) {
  const id = userId != null && String(userId).trim() !== '' ? String(userId) : 'anonymous';
  return `${MI_UI_PREFS_PREFIX}:${id}`;
}

function normalize(raw) {
  const base = { ...DEFAULTS, drafts: [], hiddenTechMetrics: [] };
  if (!raw || typeof raw !== 'object') return base;
  if (typeof raw.trinityVisibleInWorkspace === 'boolean') {
    base.trinityVisibleInWorkspace = raw.trinityVisibleInWorkspace;
  }
  if (['spectre', 'flux', 'constellation'].includes(raw.labRepresentation)) {
    base.labRepresentation = raw.labRepresentation;
  }
  for (const k of ['labDensity', 'labConnections', 'labSize', 'labBrightness']) {
    if (typeof raw[k] === 'number' && Number.isFinite(raw[k])) {
      base[k] = Math.min(1, Math.max(0, raw[k]));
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
