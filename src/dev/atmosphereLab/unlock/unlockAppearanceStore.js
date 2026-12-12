/**
 * Stockage apparence Unlock — jamais de code / hash / salt.
 * Séparé strictement d’App Lock (appLockStorage).
 */

import { resolveUnlockAppearance } from './unlockModels.js';
import {
  isAtmosphereLockPreview,
  isExperimentalLockEnabled,
  setExperimentalLockEnabled,
  resolveAtmosphereUnlockMode
} from './unlockModes.js';

export {
  isAtmosphereLockPreview,
  isExperimentalLockEnabled,
  setExperimentalLockEnabled,
  resolveAtmosphereUnlockMode
};

const KEY = 'momentum.atmosphere.unlockAppearance.v1';

const FORBIDDEN_KEYS = new Set([
  'code',
  'pin',
  'password',
  'salt',
  'codeHash',
  'hash',
  'plainCode',
  'lockoutUntil',
  'failedAttempts'
]);

function scrub(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    if (typeof v === 'string' && /code|pin|password|hash|salt/i.test(k)) continue;
    out[k] = v;
  }
  return out;
}

export function loadUnlockAppearance() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    return resolveUnlockAppearance(scrub(raw || {}));
  } catch {
    return resolveUnlockAppearance({});
  }
}

export function saveUnlockAppearance(partial) {
  const next = resolveUnlockAppearance(scrub({ ...loadUnlockAppearance(), ...partial }));
  try {
    localStorage.setItem(KEY, JSON.stringify(scrub(next)));
  } catch {
    /* ignore quota */
  }
  return next;
}

export function exportUnlockAppearanceSafe(appearance = loadUnlockAppearance()) {
  return scrub(resolveUnlockAppearance(appearance));
}

/** Réinitialise l’apparence sans toucher App Lock / code. */
export function resetUnlockAppearance() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  return resolveUnlockAppearance({});
}
