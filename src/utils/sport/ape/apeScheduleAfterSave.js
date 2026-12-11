/**
 * Planifie l'évaluation APE hors chemin critique (idle / timeout).
 * Aucun calcul pendant coche/frappe.
 */

import { evaluateApeAfterConfirmedSave } from './apeEvaluateAfterSave.js';

/**
 * @param {object} args — mêmes args que evaluateApeAfterConfirmedSave
 * @param {(result: object) => void} onDone
 * @returns {() => void} cancel
 */
export function scheduleApeEvaluateAfterSave(args, onDone) {
  let cancelled = false;
  const run = () => {
    if (cancelled) return;
    try {
      const result = evaluateApeAfterConfirmedSave(args);
      if (!cancelled) onDone?.(result);
    } catch (error) {
      if (!cancelled) onDone?.({ error, proposals: [], skipped: [], workoutData: args.workoutData });
    }
  };

  let idleId = null;
  let timeoutId = null;
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    idleId = window.requestIdleCallback(run, { timeout: 1200 });
  } else {
    timeoutId = setTimeout(run, 0);
  }

  return () => {
    cancelled = true;
    if (idleId != null && typeof window !== 'undefined' && window.cancelIdleCallback) {
      window.cancelIdleCallback(idleId);
    }
    if (timeoutId != null) clearTimeout(timeoutId);
  };
}
