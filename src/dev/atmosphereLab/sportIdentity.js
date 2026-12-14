/**
 * Résolution d'identité / scope alignée sur WorkoutContext.
 * Ne choisit PAS le scope « le plus riche » — uniquement le contexte d'autorisation Momentum.
 */

import { isAdminUser } from '../../utils/accessControl.js';

/** États métier partagés Calendrier / Aujourd'hui / Défis / GTG */
export const SPORT_AVAILABILITY = Object.freeze({
  INIT: 'init',
  LOADING: 'loading',
  AUTH_MISSING: 'auth_missing',
  SESSION_LOCKED: 'session_locked',
  SOURCE_UNAVAILABLE: 'source_unavailable',
  ERROR: 'error',
  AVAILABLE: 'available',
  EMPTY_HISTORY: 'empty_history'
});

export function fingerprintIdentity(id) {
  const s = String(id || '');
  if (!s) return null;
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fp:${(h >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Même règle que WorkoutContext.storageKey (admin → main, sinon user-{id}).
 * @returns {string|null} null si aucune identité autorisée
 */
export function resolveWorkoutScopeKey({
  currentUser = null,
  isAuthenticated = false,
  forceScopeKey = null
} = {}) {
  if (forceScopeKey && String(forceScopeKey).startsWith('atm-iso-')) {
    return String(forceScopeKey);
  }
  if (!isAuthenticated || !currentUser) return null;
  if (isAdminUser(currentUser)) return 'main';
  if (currentUser.id) return `user-${currentUser.id}`;
  return null;
}

export function describeIdentityMeta({ currentUser = null, isAuthenticated = false, scopeKey = null } = {}) {
  return {
    isAuthenticated: Boolean(isAuthenticated),
    isAdmin: isAdminUser(currentUser),
    identityFingerprint: fingerprintIdentity(currentUser?.id),
    scopeKey: scopeKey || null,
    role: currentUser?.role || null
  };
}

/**
 * Messages utilisateur (cause technique dans details uniquement).
 */
export function userFacingSportMessage(code, extra = {}) {
  switch (code) {
    case 'no_workout_row':
      return {
        title: 'Impossible d’accéder à tes données Sport.',
        body: 'Aucune ligne d’entraînement n’est disponible pour ce profil sur cette origin.',
        actions: ['retry', 'openPreferredOrigin', 'details']
      };
    case 'auth_identity_missing':
      return {
        title: 'Impossible d’accéder à tes données Sport.',
        body: 'Aucune session Momentum active sur cette origin. Ouvre Sport sur la même adresse, puis réessaie.',
        actions: ['openSport', 'openPreferredOrigin', 'details']
      };
    case 'origin_mismatch_hint':
      return {
        title: 'Impossible d’accéder à tes données Sport.',
        body: `Cette page est sur ${extra.hostname || 'une autre origin'}. IndexedDB ne partage pas les données avec localhost.`,
        actions: ['openPreferredOrigin', 'retry', 'details']
      };
    case 'empty_aggregate':
      return {
        title: 'Historique Sport vide pour ce profil.',
        body: 'Le profil est reconnu, mais aucune séance n’est enregistrée dans ce scope.',
        actions: ['retry', 'details']
      };
    case 'load_failed':
    case 'error':
      return {
        title: 'Impossible d’accéder à tes données Sport.',
        body: 'Une erreur technique a interrompu la lecture. Réessaie ou ouvre les détails.',
        actions: ['retry', 'details']
      };
    default:
      return {
        title: 'Impossible d’accéder à tes données Sport.',
        body: 'Vérifie la connexion à Momentum sur la même origin que Sport.',
        actions: ['retry', 'openPreferredOrigin', 'details']
      };
  }
}
