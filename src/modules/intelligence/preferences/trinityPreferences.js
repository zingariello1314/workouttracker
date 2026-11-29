/**
 * Préférences persistantes du didacticiel TRINITY (Momentum Intelligence).
 * Clé dédiée, scopée par utilisateur — n'altère pas les autres persistances Momentum.
 */

export const TRINITY_PREFS_KEY_PREFIX = 'momentum.intelligence.trinity.v1';
export const TRINITY_PREFS_EVENT = 'trinityPreferencesUpdated';

/** @deprecated alias lecture clé anonyme */
export const TRINITY_PREFS_KEY = TRINITY_PREFS_KEY_PREFIX;

/** @typedef {'first_open' | 'every_open' | 'on_demand' | 'never'} TrinityFrequency */

/** @typedef {{
 *  enabled: boolean,
 *  frequency: TrinityFrequency,
 *  hasSeenIntro: boolean,
 *  audioEnabled: boolean,
 *  volume: number,
 *  reduceMotion: boolean,
 *  autoPlay: boolean,
 * }} TrinityPreferences */

/** @type {TrinityPreferences} */
export const DEFAULT_TRINITY_PREFERENCES = {
  enabled: true,
  frequency: 'first_open',
  hasSeenIntro: false,
  audioEnabled: true,
  volume: 1,
  reduceMotion: false,
  autoPlay: false,
};

function clampVolume(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 1;
  return Math.min(1, Math.max(0, n));
}

function scopeKey(userId) {
  const id = userId != null && String(userId).trim() !== '' ? String(userId) : 'anonymous';
  return `${TRINITY_PREFS_KEY_PREFIX}:${id}`;
}

function normalize(raw) {
  const base = { ...DEFAULT_TRINITY_PREFERENCES };
  if (!raw || typeof raw !== 'object') return base;
  if (typeof raw.enabled === 'boolean') base.enabled = raw.enabled;
  if (['first_open', 'every_open', 'on_demand', 'never'].includes(raw.frequency)) {
    base.frequency = raw.frequency;
  }
  if (typeof raw.hasSeenIntro === 'boolean') base.hasSeenIntro = raw.hasSeenIntro;
  if (typeof raw.audioEnabled === 'boolean') base.audioEnabled = raw.audioEnabled;
  if (raw.volume != null) base.volume = clampVolume(raw.volume);
  if (typeof raw.reduceMotion === 'boolean') base.reduceMotion = raw.reduceMotion;
  if (typeof raw.autoPlay === 'boolean') base.autoPlay = raw.autoPlay;
  return base;
}

/** Migre l'ancienne clé globale vers le scope utilisateur si besoin. */
function migrateLegacyIfNeeded(storageKey) {
  try {
    if (localStorage.getItem(storageKey)) return;
    const legacy = localStorage.getItem(TRINITY_PREFS_KEY_PREFIX);
    if (!legacy) return;
    localStorage.setItem(storageKey, legacy);
  } catch {
    /* ignore */
  }
}

export function readTrinityPreferences(userId) {
  const key = scopeKey(userId);
  try {
    migrateLegacyIfNeeded(key);
    const raw = localStorage.getItem(key);
    if (!raw) return { ...DEFAULT_TRINITY_PREFERENCES };
    return normalize(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_TRINITY_PREFERENCES };
  }
}

export function writeTrinityPreferences(patch, userId) {
  const key = scopeKey(userId);
  const next = normalize({ ...readTrinityPreferences(userId), ...patch });
  try {
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(
      new CustomEvent(TRINITY_PREFS_EVENT, { detail: { prefs: next, userId: userId ?? null } })
    );
  } catch (e) {
    console.warn('[trinityPreferences] write failed', e?.message || e);
  }
  return next;
}

/**
 * @param {TrinityPreferences} [prefs]
 * @param {{ forceReplay?: boolean }} [opts]
 */
export function shouldPlayTrinityIntro(prefs = readTrinityPreferences(), opts = {}) {
  if (opts.forceReplay) return true;
  if (!prefs.enabled) return false;
  if (prefs.frequency === 'never') return false;
  if (prefs.frequency === 'on_demand') return false;
  if (prefs.frequency === 'every_open') return true;
  return !prefs.hasSeenIntro;
}

export function markTrinityIntroSeen(userId) {
  return writeTrinityPreferences({ hasSeenIntro: true }, userId);
}

export function resetTrinityIntroDiscovery(userId) {
  return writeTrinityPreferences({ hasSeenIntro: false }, userId);
}
