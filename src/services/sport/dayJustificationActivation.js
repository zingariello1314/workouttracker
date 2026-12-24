/**
 * Activation contrôlée du stockage dédié des justifications.
 * Défaut : désactivé, pour ne pas migrer le profil réel.
 */

export const CSC_DAY_JUSTIFICATION_STORE_FLAG = 'csc.dayJustificationStore.v2';

export function isDayJustificationStoreV2Enabled() {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location?.search || '');
    if (params.get('cscJustificationStore') === '1') return true;
    return window.localStorage?.getItem(CSC_DAY_JUSTIFICATION_STORE_FLAG) === '1';
  } catch {
    return false;
  }
}

export function enableDayJustificationStoreV2ForIsolatedTests() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CSC_DAY_JUSTIFICATION_STORE_FLAG, '1');
  } catch {
    /* ignore */
  }
}
