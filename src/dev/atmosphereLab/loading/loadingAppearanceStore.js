import { resolveLoadingAppearance } from './loadingModels.js';

const KEY = 'momentum.atmosphere.loadingAppearance.v1';

export function loadLoadingAppearance() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    return resolveLoadingAppearance(raw || {});
  } catch {
    return resolveLoadingAppearance({});
  }
}

export function saveLoadingAppearance(partial) {
  const next = resolveLoadingAppearance({ ...loadLoadingAppearance(), ...partial });
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return next;
}

export function resetLoadingAppearance() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  return resolveLoadingAppearance({});
}
