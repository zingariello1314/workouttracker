/**
 * Clés stables d'occurrence APE.
 * Ne jamais construire une identité durable depuis un nom, un index seul ou un jour de semaine.
 */

/**
 * Identité d'occurrence de prescription dans le programme.
 * @param {{
 *   programId: string,
 *   scheduleVariantId?: string|null,
 *   slotId: string,
 *   exerciseOccurrenceId: string
 * }} parts
 */
export function buildPrescriptionTargetKey(parts) {
  const programId = parts?.programId != null ? String(parts.programId) : '';
  const variant = parts?.scheduleVariantId != null ? String(parts.scheduleVariantId) : 'main';
  const slotId = parts?.slotId != null ? String(parts.slotId) : '';
  const occurrenceId = parts?.exerciseOccurrenceId != null ? String(parts.exerciseOccurrenceId) : '';
  if (!programId || !slotId || !occurrenceId) return null;
  return `ape:tgt:${programId}|${variant}|${slotId}|${occurrenceId}`;
}

/**
 * Identité de phénomène (évolution) — indépendante de la preuve du jour.
 * @param {{
 *   programId: string,
 *   targetsKey: string,
 *   dimension: string,
 *   formatFingerprint: string
 * }} parts
 */
export function buildPhenomenonId(parts) {
  const programId = parts?.programId != null ? String(parts.programId) : '';
  const targetsKey = parts?.targetsKey != null ? String(parts.targetsKey) : '';
  const dimension = parts?.dimension != null ? String(parts.dimension) : 'format';
  const formatFingerprint = parts?.formatFingerprint != null ? String(parts.formatFingerprint) : '';
  if (!programId || !targetsKey || !formatFingerprint) return null;
  return `ape:ph:${programId}|${targetsKey}|${dimension}|${formatFingerprint}`;
}

/**
 * Signature de base pour idempotence (réévaluation si une preuve change).
 */
export function buildBasisSignature({
  phenomenonId,
  policyVersion,
  evidenceVersions = [],
  expectedRevisionId = null,
  preferenceEpoch = null
} = {}) {
  const ev = [...(evidenceVersions || [])].map(String).sort().join(',');
  return [
    phenomenonId || '',
    policyVersion || '',
    expectedRevisionId || '',
    preferenceEpoch || '',
    ev
  ].join('::');
}

/**
 * Résout l'ID d'occurrence exercice depuis le modèle programme réel.
 * Préfère exercise.id (stable) ; refuse le seul index de tableau.
 */
export function resolveExerciseOccurrenceId(exercise, { indexFallback = false, index = null } = {}) {
  if (exercise?.id != null && String(exercise.id).trim() !== '') {
    return String(exercise.id);
  }
  if (exercise?.exerciseOccurrenceId != null) {
    return String(exercise.exerciseOccurrenceId);
  }
  if (indexFallback && index != null && Number.isFinite(Number(index))) {
    return null; // index seul = pas d'écriture ciblée fiable
  }
  return null;
}

/**
 * Slot = jour de schedule (lundi…) + variante A/B éventuelle.
 * Le nom du jour n'est qu'un label de slot, pas une logique métier codée en dur.
 */
export function buildSlotId(dayKey, scheduleVariantId = null) {
  const day = dayKey != null ? String(dayKey) : '';
  if (!day) return null;
  const variant = scheduleVariantId != null ? String(scheduleVariantId) : 'main';
  return `slot:${day}|${variant}`;
}
