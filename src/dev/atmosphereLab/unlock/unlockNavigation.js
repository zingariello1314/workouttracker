/**
 * Navigation post-déverrouillage — réutilise les destinations historiques.
 *
 * Welcome Gate (HomePage.onUnlockHomeWelcome) :
 *   - introPlaybackDone
 *   - event momentum:home-unlocked
 *   - lockNow() si lockReady
 *
 * Destination demandée R016 : écran d'accueil Momentum (`/`), pas Sport / Lab / diagnostic.
 */

import { writeUnlockHandoff } from './unlockHandoff.js';
import { exitViaOverlay } from '../boot/atmosphereOverlayBridge.js';
import { markBootDone } from '../boot/atmosphereBootFlags.js';

export const UNLOCK_HOME_PATH = '/';

/**
 * Quitte Atmosphere Lab / preview et atterrit sur l’accueil.
 * N’écrit jamais de code. N’active pas App Lock.
 * Handoff = contexte de navigation uniquement (UNLOCK-29) — pas une autorisation.
 */
export function navigateToMomentumHome({ reason = 'atmosphere-unlock', replace = true } = {}) {
  // R024 : overlay transversal → simple fermeture (pas de handoff, pas de navigation de page).
  if (exitViaOverlay({ kind: 'home', reason })) {
    return { ok: true, destination: null, overlay: true };
  }
  markBootDone();
  writeUnlockHandoff({ reason, destination: UNLOCK_HOME_PATH });
  try {
    window.dispatchEvent(
      new CustomEvent('momentum:home-unlocked', {
        detail: { source: 'atmosphere', reason }
      })
    );
  } catch {
    /* ignore */
  }
  try {
    window.dispatchEvent(
      new CustomEvent('momentum:atmosphere-unlock-navigate', {
        detail: { destination: UNLOCK_HOME_PATH, reason }
      })
    );
  } catch {
    /* ignore */
  }

  const url = new URL(window.location.href);
  // Retirer les flags lab / preview — rester sur l’origine actuelle (localhost)
  url.searchParams.delete('atmosphereLab');
  url.searchParams.delete('atmosphereLockPreview');
  url.searchParams.delete('atmosphereExperimentalLock');
  url.searchParams.delete('atmosphereBoot');
  url.searchParams.delete('atmosphereTransversal');
  url.pathname = UNLOCK_HOME_PATH;
  url.hash = '';
  const target = `${url.origin}${UNLOCK_HOME_PATH}`;
  if (replace) window.location.replace(target);
  else window.location.assign(target);
  return { ok: true, destination: UNLOCK_HOME_PATH };
}

/**
 * Retour au contexte Momentum déjà autorisé (pas le bouton Déverrouiller historique).
 */
export function returnToMomentumContext({ path = UNLOCK_HOME_PATH } = {}) {
  // R024 : retour sans remount — l'app (onglet, filtres, scroll) est restée montée sous l'overlay.
  if (exitViaOverlay({ kind: 'return-context', path })) {
    return { ok: true, destination: null, overlay: true };
  }
  markBootDone();
  try {
    window.dispatchEvent(
      new CustomEvent('momentum:atmosphere-return-context', { detail: { path } })
    );
  } catch {
    /* ignore */
  }
  const target = `${window.location.origin}${path.startsWith('/') ? path : `/${path}`}`;
  window.location.assign(target);
  return { ok: true, destination: path };
}

/**
 * Accès de secours permanent (UNLOCK-09) — même destination, hors scène.
 */
export function emergencyUnlockAccess({ previewOnly = false } = {}) {
  if (previewOnly) {
    return { ok: true, preview: true, destination: null };
  }
  return navigateToMomentumHome({ reason: 'emergency-fallback' });
}
