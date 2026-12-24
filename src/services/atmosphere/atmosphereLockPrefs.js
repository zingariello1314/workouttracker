/**
 * Préférence produit : écran de verrouillage Momentum (historique | Atmosphere).
 * Distinct des flags expérimentaux A4 (Welcome / Loading / boot).
 * Persisté par compte. Défaut : historique — ne change jamais une préférence existante tout seul.
 */

export const ATMOSPHERE_LOCK_PREFS_KEY = 'momentum.atmosphere.lockScreen.v1';
export const ATMOSPHERE_LOCK_PREFS_EVENT = 'momentum:atmosphere-lock-prefs';
export const ATMOSPHERE_SESSION_LOCK_KEY = 'momentum.appLock.sessionLocked';
export const ATMOSPHERE_BOOT_USER_KEY = 'momentum.atmosphere.bootUser';

const SCREENS = new Set(['historical', 'atmosphere']);
const SCENE_POLICIES = new Set(['shared', 'distinct']);

function asScreen(value) {
  return value === 'atmosphere' ? 'atmosphere' : 'historical';
}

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

/** Atmosphere peut servir d’écran de verrouillage même sans code App Lock. */
export function canEngageAtmosphereLockWithoutCode(
  userId,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  return Boolean(userId) && isAtmosphereLockScreenSelected(userId, storage);
}

export function readSurfacePrefs(
  userId,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  const row = userId ? readLockScreenStore(storage).byUser[String(userId)] || {} : {};
  const scenes = row.scenes && typeof row.scenes === 'object' ? row.scenes : {};
  return {
    screen: asScreen(row.screen),
    loading: asScreen(row.loading),
    welcome: asScreen(row.welcome),
    scenePolicy: SCENE_POLICIES.has(row.scenePolicy) ? row.scenePolicy : 'shared',
    scenes: {
      lock: typeof scenes.lock === 'string' ? scenes.lock : null,
      loading: typeof scenes.loading === 'string' ? scenes.loading : null,
      welcome: typeof scenes.welcome === 'string' ? scenes.welcome : null
    }
  };
}

export function saveSurfacePrefs(
  userId,
  partial = {},
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  if (!userId) throw new Error('user_required');
  if (!storage) throw new Error('storage_unavailable');
  const store = readLockScreenStore(storage);
  const prev = store.byUser[String(userId)] || {};
  const nextScenes = {
    ...(prev.scenes && typeof prev.scenes === 'object' ? prev.scenes : {}),
    ...(partial.scenes && typeof partial.scenes === 'object' ? partial.scenes : {})
  };
  const next = {
    ...prev,
    screen: partial.screen != null ? asScreen(partial.screen) : asScreen(prev.screen),
    loading: partial.loading != null ? asScreen(partial.loading) : asScreen(prev.loading),
    welcome: partial.welcome != null ? asScreen(partial.welcome) : asScreen(prev.welcome),
    scenePolicy:
      partial.scenePolicy === 'distinct' || partial.scenePolicy === 'shared'
        ? partial.scenePolicy
        : SCENE_POLICIES.has(prev.scenePolicy)
          ? prev.scenePolicy
          : 'shared',
    scenes: nextScenes,
    updatedAt: new Date().toISOString()
  };
  store.byUser[String(userId)] = next;
  storage.setItem(ATMOSPHERE_LOCK_PREFS_KEY, JSON.stringify(store));
  try {
    storage.setItem(ATMOSPHERE_BOOT_USER_KEY, String(userId));
  } catch {
    /* ignore */
  }
  try {
    window.dispatchEvent(
      new CustomEvent(ATMOSPHERE_LOCK_PREFS_EVENT, {
        detail: { userId: String(userId), screen: next.screen, prefs: readSurfacePrefs(userId, storage) }
      })
    );
  } catch {
    /* ignore */
  }
  return readSurfacePrefs(userId, storage);
}

export function readRememberedAtmosphereUserId(
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  if (!storage) return null;
  try {
    const id = storage.getItem('momentum:rememberedUserId');
    const exp = storage.getItem('momentum:rememberedUserExpiresAt');
    if (exp && Number(exp) <= Date.now()) return null;
    return id || null;
  } catch {
    return null;
  }
}

export function readAtmosphereBootUserId(
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  const remembered = readRememberedAtmosphereUserId(storage);
  if (remembered) return remembered;
  if (!storage) return null;
  try {
    return storage.getItem(ATMOSPHERE_BOOT_USER_KEY) || null;
  } catch {
    return null;
  }
}

export function shouldShowAtmosphereProductionLoading(
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  const userId = readAtmosphereBootUserId(storage);
  if (!userId) return false;
  return readSurfacePrefs(userId, storage).loading === 'atmosphere';
}

export function resolveSurfaceSceneId(prefs, surface, pack) {
  const active = pack?.activeSceneId || pack?.scenes?.[0]?.id || null;
  if (!prefs || prefs.scenePolicy !== 'distinct') return active;
  const chosen = prefs.scenes?.[surface] || null;
  if (chosen && (pack?.scenes || []).some((scene) => scene.id === chosen)) return chosen;
  return active;
}

export function saveLockScreenChoice(
  userId,
  screen,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  if (!userId) throw new Error('user_required');
  if (!SCREENS.has(screen)) throw new Error('invalid_screen');
  if (!storage) throw new Error('storage_unavailable');
  saveSurfacePrefs(userId, { screen }, storage);
  const verified = readLockScreenChoice(userId, storage);
  if (verified !== screen) throw new Error('persist_mismatch');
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
