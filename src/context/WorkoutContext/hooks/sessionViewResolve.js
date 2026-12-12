/**
 * Résolution de la vue séance (brouillon vs persisté vs pont post-save).
 * Isolé pour tests discriminants sans monter tout WorkoutContext.
 */

/**
 * @param {{
 *   dirty: { exercises?: boolean, stretches?: boolean },
 *   draft: object | null,
 *   persisted: object | null,
 *   lastConfirmed: object | null,
 *   overlay?: (draft: object, persisted: object) => object
 * }} args
 * @returns {object | null}
 */
export function resolveSessionViewData({
  dirty,
  draft,
  persisted,
  lastConfirmed = null,
  overlay = (d) => d
}) {
  const isDirty = !!(dirty?.exercises || dirty?.stretches);
  if (draft && isDirty) {
    return overlay(draft, persisted || {});
  }
  if (lastConfirmed && typeof lastConfirmed === 'object') {
    return lastConfirmed;
  }
  return persisted ?? null;
}

/**
 * Extrait un id d'exercice depuis une storageKey `YYYY-MM-DD_<id>(_semaineA|B)?`.
 * @param {string} storageKey
 * @returns {string}
 */
export function exerciseIdFromStorageKey(storageKey) {
  const raw = String(storageKey || '');
  const parts = raw.split('_');
  if (parts.length < 2) return '';
  return parts.slice(1).join('_').replace(/_semaine[AB]$/i, '');
}

/**
 * Empreinte légère reps + séries pour une date (ne pas se fier aux seuls totaux).
 * Ex. 6×5 et 5×6 ont le même total mais pas la même réalisation.
 * @param {object|null|undefined} data
 * @param {string} dateStr
 * @returns {string}
 */
export function sessionRealizationFingerprint(data, dateStr) {
  if (!data || !dateStr) return '';
  const prefix = `${dateStr}_`;
  const keys = Object.keys(data.reps || {})
    .filter((k) => String(k).startsWith(prefix))
    .sort();
  const rows = keys.map((k) => {
    const sets = data.exerciseSetLogs?.[k]?.sets;
    return {
      k,
      r: data.reps?.[k] ?? null,
      c: data.checkedExercises?.[k] === true,
      s: Array.isArray(sets)
        ? sets.map((x) => `${Math.max(0, Math.floor(Number(x?.reps) || 0))}:${x?.weight ?? ''}`)
        : null,
      w: data.exerciseWeights?.[k] ?? null
    };
  });
  return JSON.stringify(rows);
}

/**
 * Le pont post-save peut être levé seulement si la réalisation (reps+séries+charges)
 * du jour a rattrapé le snapshot confirmé — pas seulement les totaux.
 * @param {object|null} bridge
 * @param {object|null} live
 * @param {string} dateStr
 */
export function shouldClearPersistBridge(bridge, live, dateStr) {
  if (!bridge || !live || !dateStr) return false;
  return (
    sessionRealizationFingerprint(bridge, dateStr) ===
    sessionRealizationFingerprint(live, dateStr)
  );
}
