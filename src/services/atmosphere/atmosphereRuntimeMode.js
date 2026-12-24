/**
 * Sépare apparence, protection et surface.
 * Un mode immersif sans code n’est jamais un App Lock.
 */

import { readSurfacePrefs } from './atmosphereLockPrefs.js';

export function resolveAtmosphereRuntime({
  userId = null,
  lockReady = false,
  isLocked = false,
  surface = 'lock',
  prefs = null
} = {}) {
  const resolved = prefs || readSurfacePrefs(userId);
  const appearance =
    surface === 'loading'
      ? resolved.loading
      : surface === 'welcome'
        ? resolved.welcome
        : resolved.screen;
  const protection = lockReady ? 'app-lock' : 'none';
  let mode = 'historical';
  if (appearance === 'atmosphere') {
    if (surface === 'loading') mode = 'loading';
    else if (surface === 'welcome') mode = 'welcome';
    else if (lockReady && isLocked) mode = 'secure-lock';
    else mode = 'immersive-unsecured';
  }
  return {
    surface,
    appearance,
    protection,
    mode,
    secured: mode === 'secure-lock',
    unsecuredImmersive: mode === 'immersive-unsecured',
    pinRequired: Boolean(lockReady && (surface === 'lock' || isLocked)),
    canBypassActiveLock: false
  };
}

export function publishAtmosphereRuntime(snapshot) {
  if (typeof window === 'undefined') return snapshot;
  window.__ATM_RUNTIME__ = snapshot;
  try {
    document.documentElement.dataset.atmMode = snapshot?.mode || 'historical';
    document.documentElement.dataset.atmProtection = snapshot?.protection || 'none';
  } catch {
    /* ignore */
  }
  return snapshot;
}
