/**
 * Modes Atmosphere Unlock — séparation stricte aperçu / expérimental réel (UNLOCK-19).
 *
 * - preview  : apparence uniquement — jamais d’état App Lock, jamais de navigation réelle
 * - experimental : utilise App Lock / Welcome canoniques — activation explicite
 * - off : pas de prototype lock screen
 *
 * Une query string n’est PAS une autorisation métier Sport.
 */

const EXP_KEY = 'momentum.atmosphere.experimentalLock';

/**
 * Aperçu graphique uniquement (UNLOCK Studio, animations, PIN fictif).
 * Ne déverrouille jamais. Ne consomme aucune tentative.
 */
export function isAtmosphereLockPreview() {
  if (typeof window === 'undefined') return false;
  try {
    const q = new URLSearchParams(window.location.search);
    return q.get('atmosphereLockPreview') === '1';
  } catch {
    return false;
  }
}

/**
 * Mode expérimental réel (réversible) — App Lock / navigation réels.
 * Ne doit PAS être activé implicitement par atmosphereLockPreview.
 */
export function isExperimentalLockEnabled() {
  if (typeof window === 'undefined') return false;
  try {
    const q = new URLSearchParams(window.location.search);
    if (q.get('atmosphereExperimentalLock') === '1') return true;
    return localStorage.getItem(EXP_KEY) === '1';
  } catch {
    return false;
  }
}

export function setExperimentalLockEnabled(on) {
  try {
    if (on) localStorage.setItem(EXP_KEY, '1');
    else localStorage.removeItem(EXP_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Mode production : Atmosphere choisi comme écran de verrouillage Momentum.
 * N’active ni Welcome Gate ni Loading expérimental.
 */
export function isProductionAtmosphereLockActive() {
  if (typeof window === 'undefined') return false;
  try {
    return document?.documentElement?.dataset?.atmProductionLock === '1';
  } catch {
    return false;
  }
}

/**
 * @returns {'off'|'preview'|'experimental'|'production'}
 */
export function resolveAtmosphereUnlockMode() {
  if (isProductionAtmosphereLockActive()) return 'production';
  if (isExperimentalLockEnabled()) return 'experimental';
  if (isAtmosphereLockPreview()) return 'preview';
  return 'off';
}

export function isLiveAtmosphereUnlockMode(mode = resolveAtmosphereUnlockMode()) {
  return mode === 'experimental' || mode === 'production';
}

export function describeUnlockModes() {
  return {
    preview: {
      query: 'atmosphereLockPreview=1',
      realAppLock: false,
      realNavigate: false,
      pinValidation: 'demo-isolated',
      note: 'Apparence / animations / UI code fictive uniquement'
    },
    experimental: {
      query: 'atmosphereExperimentalLock=1',
      localStorage: EXP_KEY,
      realAppLock: true,
      realNavigate: true,
      pinValidation: 'unlockWithCode',
      note: 'Réutilise AppLockContext — activation réversible, pas production'
    },
    off: {
      realAppLock: false,
      realNavigate: false,
      note: 'Lab normal — bouton unlock en previewOnly par défaut'
    }
  };
}
