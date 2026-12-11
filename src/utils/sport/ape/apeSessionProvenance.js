/**
 * Provenance de séance pour APE.
 *
 * Constat audit : `workoutDayOverride` est un état React éphémère
 * (WorkoutContext) — il ne survit PAS au reload. Les snapshots P3.3 peuvent
 * porter `sourceDay` sur les exercices du plan, mais ce n'est pas une preuve
 * de réalisation.
 *
 * Contrat additif (nouvelles réalisations uniquement) :
 * workoutData.apeSessionProvenance[dateStr] = {
 *   schemaVersion, recordedAt, calendarDayKey, sourceSlotKeys[],
 *   combined, reliability
 * }
 * Jamais de backfill inventé sur l'historique antérieur à introducedAt.
 */

export const APE_SESSION_PROVENANCE_KEY = 'apeSessionProvenance';
export const APE_SESSION_PROVENANCE_SCHEMA = 1;

export function readSessionProvenance(workoutData, dateStr) {
  const bag = workoutData?.[APE_SESSION_PROVENANCE_KEY];
  if (!bag || typeof bag !== 'object') return null;
  const row = bag[dateStr];
  if (!row || typeof row !== 'object') return null;
  return row;
}

/**
 * Construit une entrée de provenance à persister lors d'une sauvegarde confirmée.
 * @param {object} args
 * @param {string} args.dateStr — date calendaire de la réalisation
 * @param {string|string[]|null} args.workoutDayOverride — état React au moment du save
 * @param {string} [args.calendarDayKey] — jour ISO du calendrier (lundi…)
 */
export function buildSessionProvenanceEntry({
  dateStr,
  workoutDayOverride = null,
  calendarDayKey = null,
  recordedAt = null
} = {}) {
  const sources = normalizeOverrideList(workoutDayOverride);
  const combined = sources.length > 1;
  const calendarDay = calendarDayKey || null;
  const effectiveSources = sources.length ? sources : calendarDay ? [calendarDay] : [];

  let reliability = 'calendar_day';
  if (sources.length === 1) reliability = 'override_single';
  if (combined) reliability = 'override_combined';
  if (!effectiveSources.length) reliability = 'unknown';

  return {
    schemaVersion: APE_SESSION_PROVENANCE_SCHEMA,
    dateStr,
    recordedAt: recordedAt || new Date().toISOString(),
    calendarDayKey: calendarDay,
    sourceSlotKeys: effectiveSources,
    combined,
    reliability,
    // true seulement si override React était actif au save
    overrideCaptured: sources.length > 0
  };
}

/**
 * Fusion additive — n'écrase pas une provenance plus riche déjà démontrée.
 */
export function mergeSessionProvenance(workoutData, dateStr, entry) {
  if (!dateStr || !entry) return workoutData || {};
  const bag = { ...(workoutData?.[APE_SESSION_PROVENANCE_KEY] || {}) };
  const prev = bag[dateStr];
  if (prev && provenanceRank(prev) > provenanceRank(entry)) {
    return workoutData;
  }
  // Ne pas rétrograder unknown → unknown inutilement
  bag[dateStr] = prev ? { ...prev, ...entry, sourceSlotKeys: entry.sourceSlotKeys } : entry;
  return {
    ...(workoutData || {}),
    [APE_SESSION_PROVENANCE_KEY]: bag
  };
}

/**
 * Résout le slot source pour une mutation ciblée.
 * Ambigu / inconnu → aucune recommandation de mutation ciblée.
 */
export function resolveProvenanceForMutation(workoutData, dateStr, { fallbackCalendarDay = null } = {}) {
  const row = readSessionProvenance(workoutData, dateStr);
  if (!row) {
    return {
      ok: false,
      ambiguous: true,
      reason: 'provenance_not_persisted',
      sourceSlotKeys: fallbackCalendarDay ? [fallbackCalendarDay] : [],
      // fallback calendaire n'autorise PAS une mutation ciblée d'emprunt
      canTargetMutation: false,
      note: 'workoutDayOverride était éphémère ; anciennes séances sans apeSessionProvenance'
    };
  }
  if (row.reliability === 'unknown' || !row.sourceSlotKeys?.length) {
    return {
      ok: false,
      ambiguous: true,
      reason: 'provenance_unknown',
      sourceSlotKeys: [],
      canTargetMutation: false
    };
  }
  if (row.combined) {
    return {
      ok: true,
      ambiguous: true,
      reason: 'combined_sources',
      sourceSlotKeys: row.sourceSlotKeys,
      canTargetMutation: false,
      note: 'sélection multiple : occurrences à traiter séparément ou ambiguïté déclarée'
    };
  }
  return {
    ok: true,
    ambiguous: false,
    reason: null,
    sourceSlotKeys: row.sourceSlotKeys,
    canTargetMutation: true,
    reliability: row.reliability
  };
}

function normalizeOverrideList(override) {
  if (override == null) return [];
  if (Array.isArray(override)) {
    return override.filter((d) => typeof d === 'string' && d);
  }
  if (typeof override === 'string' && override) return [override];
  return [];
}

function provenanceRank(row) {
  if (!row) return 0;
  if (row.reliability === 'override_single') return 3;
  if (row.reliability === 'override_combined') return 2;
  if (row.reliability === 'calendar_day') return 1;
  return 0;
}
