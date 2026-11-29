/**
 * Préférences de cycle de vie côté navigateur — locales, non synchronisées distant (MA3-A).
 * Ne pas confondre avec les sync settings Momentum cloud.
 */

const KEY = 'mi.assistant.lifecycle.v1';

export const DEFAULT_LIFECYCLE_PREFS = Object.freeze({
  schemaVersion: 1,
  enabled: false,
  startMode: 'manual',
  startWithWindows: false,
  keepAliveAfterHost: false,
  preloadModel: false,
  modelKeepAlive: '5m',
  localOnly: true,
  baseUrl: 'http://127.0.0.1:8791',
});

export function readLifecyclePreferences() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_LIFECYCLE_PREFS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_LIFECYCLE_PREFS,
      ...parsed,
      // Force prudent defaults that require explicit future authorization
      startWithWindows: false,
      schemaVersion: 1,
    };
  } catch {
    return { ...DEFAULT_LIFECYCLE_PREFS };
  }
}

export function writeLifecyclePreferences(patch) {
  const next = {
    ...readLifecyclePreferences(),
    ...patch,
    startWithWindows: false,
    schemaVersion: 1,
  };
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}
