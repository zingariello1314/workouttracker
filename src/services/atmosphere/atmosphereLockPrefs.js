/**
 * Préférence produit : écran de verrouillage Momentum (historique | Atmosphere).
 * Distinct des flags expérimentaux A4 (Welcome / Loading / boot).
 * Persisté par compte. Défaut : historique — ne change jamais une préférence existante tout seul.
 */

export const ATMOSPHERE_LOCK_PREFS_KEY = 'momentum.atmosphere.lockScreen.v1';
export const ATMOSPHERE_LOCK_PREFS_EVENT = 'momentum:atmosphere-lock-prefs';
export const ATMOSPHERE_SESSION_LOCK_KEY = 'momentum.appLock.sessionLocked';

const SCREENS = new Set(['historical', 'atmosphere']);

function emptyStore() {
  return { schemaVersion: 1, byUser: {} };
}

function safeParse(raw) {
  try {
    const data = JSON.parse(raw || 'null');
    if (!data || typeof data !== 'object') return emptyStore();
    const byUser = data.byUser && typeof data.byUser === 'object' ? data.byUser : {};
    return { schemaVersion: 1, byUser };
  } catch {
    return emptyStore();
  }
}

export function readLockScreenStore(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return emptyStore();
  try {
    return safeParse(storage.getItem(ATMOSPHERE_LOCK_PREFS_KEY));
  } catch {
    return emptyStore();
  }
}

export function readLockScreenChoice(userId, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!userId) return 'historical';
  const row = readLockScreenStore(storage).byUser[String(userId)];
  return row?.screen === 'atmosphere' ? 'atmosphere' : 'historical';
}

export function isAtmosphereLockScreenSelected(
  userId,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  return readLockScreenChoice(userId, storage) === 'atmosphere';
}

export function saveLockScreenChoice(
  userId,
  screen,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  if (!userId) throw new Error('user_required');
  if (!SCREENS.has(screen)) throw new Error('invalid_screen');
  if (!storage) throw new Error('storage_unavailable');
  const store = readLockScreenStore(storage);
  store.byUser[String(userId)] = {
    screen,
    updatedAt: new Date().toISOString()
  };
  storage.setItem(ATMOSPHERE_LOCK_PREFS_KEY, JSON.stringify(store));
  const verified = readLockScreenChoice(userId, storage);
  if (verified !== screen) throw new Error('persist_mismatch');
  try {
    window.dispatchEvent(
      new CustomEvent(ATMOSPHERE_LOCK_PREFS_EVENT, { detail: { userId: String(userId), screen } })
    );
  } catch {
    /* ignore */
  }
  return verified;
}

export function markSessionLocked(userId) {
  if (!userId || typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(
      ATMOSPHERE_SESSION_LOCK_KEY,
      JSON.stringify({ userId: String(userId), at: Date.now() })
    );
  } catch {
    /* ignore */
  }
}

export function clearSessionLocked() {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.removeItem(ATMOSPHERE_SESSION_LOCK_KEY);
  } catch {
    /* ignore */
  }
}

export function readSessionLockedUserId() {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    const raw = JSON.parse(sessionStorage.getItem(ATMOSPHERE_SESSION_LOCK_KEY) || 'null');
    return raw?.userId ? String(raw.userId) : null;
  } catch {
    return null;
  }
}
