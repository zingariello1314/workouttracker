/** Délai max avant message « sauvegarde trop longue » (Aujourd'hui + Calendrier). */
export const SESSION_SAVE_TIMEOUT_MS = 25000;

/**
 * @param {Promise<unknown>} promise
 * @param {number} [timeoutMs]
 * @returns {Promise<unknown>}
 */
export function withSessionSaveTimeout(promise, timeoutMs = SESSION_SAVE_TIMEOUT_MS) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('SESSION_SAVE_TIMEOUT')), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export function isSessionSaveTimeoutError(error) {
  return error?.message === 'SESSION_SAVE_TIMEOUT';
}

const IDB_OPERATION_TIMEOUT_MS = 8000;
/** Recette Playwright isolée : seed historique plus lourd, éviter faux timeout. */
const IDB_OPERATION_TIMEOUT_RECIPE_MS = 30000;

function resolveIdbTimeoutMs(timeoutMs) {
  if (timeoutMs != null) return timeoutMs;
  if (typeof window !== 'undefined' && window.__P8_RECIPE_ENABLE__) {
    return IDB_OPERATION_TIMEOUT_RECIPE_MS;
  }
  return IDB_OPERATION_TIMEOUT_MS;
}

/**
 * Évite qu’une transaction IndexedDB bloquée fige l’UI indéfiniment.
 * @param {Promise<unknown>} promise
 * @param {number} [timeoutMs]
 */
export function withIdbOperationTimeout(promise, timeoutMs) {
  const ms = resolveIdbTimeoutMs(timeoutMs);
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('IDB_OPERATION_TIMEOUT')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
