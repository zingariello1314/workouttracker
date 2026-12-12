/**
 * Parcours canonique de déverrouillage (UNLOCK-01 / UNLOCK-18).
 * Bouton principal, secours, clavier et swipe convergent ici.
 *
 * Ne contourne jamais App Lock. Ne valide jamais un PIN en local.
 */

import { navigateToMomentumHome, returnToMomentumContext } from './unlockNavigation.js';
import { resolveAtmosphereUnlockMode } from './unlockModes.js';

/**
 * @param {{
 *   appLock?: object|null,
 *   isAuthenticated?: boolean,
 *   mode?: 'off'|'preview'|'experimental',
 *   intent?: 'unlock'|'emergency'|'keyboard'|'swipe'|'return-context',
 *   returnPath?: string,
 * }} opts
 */
export function classifyUnlockSituation(opts = {}) {
  const mode = opts.mode || resolveAtmosphereUnlockMode();
  const authenticated = Boolean(opts.isAuthenticated);
  const record = opts.appLock?.record;
  const lockConfigured = Boolean(
    opts.appLock?.lockReady ||
      (record?.codeHash && record?.salt && record?.mode && record.mode !== 'disabled')
  );
  const isLocked = Boolean(opts.appLock?.isLocked);
  return {
    mode,
    authenticated,
    lockConfigured,
    isLocked,
    intent: opts.intent || 'unlock',
    requiresAuth: !authenticated,
    requiresCode: authenticated && lockConfigured && (isLocked || mode === 'experimental'),
    canNavigateHome: mode === 'experimental' && authenticated && (!lockConfigured || !isLocked)
  };
}

/**
 * Démarre le parcours — retourne une action pour l’UI.
 * @returns {Promise<{
 *   action: 'preview-ok'|'show-pin'|'navigate-home'|'require-auth'|'denied'|'return-context'|'show-recovery',
 *   reason: string,
 *   result?: object
 * }>}
 */
export async function beginCanonicalUnlock(opts = {}) {
  const sit = classifyUnlockSituation(opts);
  const intent = sit.intent;

  // Aperçu : jamais de navigation ni d’App Lock
  if (sit.mode === 'preview' || opts.previewOnly) {
    if (intent === 'emergency') {
      return { action: 'preview-ok', reason: 'emergency-preview-no-security-bypass' };
    }
    return { action: 'preview-ok', reason: 'preview-appearance-only' };
  }

  if (sit.requiresAuth) {
    return { action: 'require-auth', reason: 'account-auth-required' };
  }

  // Retour contexte (Atmosphere ouvert depuis module autorisé) — distinct du Déverrouiller historique
  if (intent === 'return-context') {
    if (sit.lockConfigured && sit.isLocked) {
      return { action: 'show-pin', reason: 'app-lock-active-before-return' };
    }
    return { action: 'return-context', reason: 'authorized-session-return', path: opts.returnPath || '/' };
  }

  // Mode experimental / réel : code requis si configuré
  // IMPORTANT : même si isLocked===false au démarrage Lab, un code configuré
  // en mode experimental lock-screen doit passer par unlockWithCode (Mode B).
  if (sit.lockConfigured) {
    // Si déjà déverrouillé côté App Lock et intent emergency/unlock depuis lab immersif
    // sans isLocked — on exige quand même le PIN en experimental lock screen
    // sauf si appLock.isLocked === false ET opts.skipPinIfUnlocked === true (Welcome sans code path)
    if (opts.treatAsLockScreen !== false) {
      return { action: 'show-pin', reason: 'code-configured' };
    }
  }

  // Mode A — aucun code
  if (sit.mode === 'experimental' || opts.allowNavigate) {
    return { action: 'navigate-home', reason: 'no-code-configured' };
  }

  return { action: 'denied', reason: 'experimental-not-enabled' };
}

/**
 * Après saisie PIN — uniquement unlockWithCode.
 */
export async function completeCanonicalUnlockWithCode(appLock, plainCode) {
  if (!appLock?.unlockWithCode) {
    return { success: false, error: 'NO_APP_LOCK' };
  }
  return appLock.unlockWithCode(plainCode);
}

/**
 * Exécute l’action de sortie après autorisation réelle.
 */
export function executeAuthorizedExit(action, { reason = 'canonical', returnPath = '/' } = {}) {
  if (action === 'return-context') {
    return returnToMomentumContext({ path: returnPath });
  }
  if (action === 'navigate-home') {
    // sessionStorage flag — survit au changement de document (UNLOCK-21)
    try {
      sessionStorage.setItem(
        'momentum.atmosphere.unlockHandoff',
        JSON.stringify({ at: Date.now(), reason, destination: '/' })
      );
    } catch {
      /* ignore */
    }
    return navigateToMomentumHome({ reason });
  }
  return { ok: false, reason: 'no-exit' };
}
