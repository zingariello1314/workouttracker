/**
 * Faits APE partageables avec le moteur Analyse (§13.1–13.2).
 * Pas de mutation programme ; pas d'appel récursif pack Analyse → APE.
 */

import { APE_SCHEMA_VERSION } from './apeConstants.js';
import { formatFingerprint } from './apeFormatSignature.js';
import { readApeDecisionMemory } from './apeDecisionStore.js';

export const APE_FACT_FAMILIES = Object.freeze({
  PROGRAM_PRACTICE_MISMATCH: 'ape_program_practice_mismatch',
  PROGRESSION_MECHANISM: 'ape_progression_mechanism',
  FORMAT_EMERGENCE: 'ape_format_emergence',
  SLOT_SPECIALIZATION: 'ape_slot_specialization',
  FORMAT_VARIABILITY: 'ape_format_variability',
  EXPERIMENTATION: 'ape_experimentation',
  EFFECTIVE_REVISION: 'ape_effective_revision',
  ADOPTION_AFTER_REVISION: 'ape_adoption_after_revision',
  SESSION_CONTENT_INTERACTION: 'ape_session_content_interaction',
  PERSISTENT_BELOW: 'ape_persistent_below',
  PROGRESSION_STRATEGIES: 'ape_progression_strategies',
  PROGRAM_TRAJECTORIES: 'ape_program_trajectories',
  PLANNING_QUALITY: 'ape_planning_quality'
});

/**
 * Paquet versionné par phénomène pour consommation analytique.
 */
export function buildAdaptationFactPacket({
  phenomenonId,
  family,
  movementId = null,
  occurrenceIds = [],
  window = null,
  evidenceAsOf = null,
  planProof = null,
  beforeSignature = null,
  afterSignature = null,
  counts = {},
  measures = {},
  decisions = [],
  revisions = [],
  limitations = [],
  policyVersion = null
} = {}) {
  return {
    schemaVersion: APE_SCHEMA_VERSION,
    kind: 'adaptation_fact',
    family,
    phenomenonId,
    movementId,
    occurrenceIds,
    window,
    evidenceAsOf,
    planProof,
    formatBefore: beforeSignature
      ? { fingerprint: formatFingerprint(beforeSignature), signature: beforeSignature }
      : null,
    formatAfter: afterSignature
      ? { fingerprint: formatFingerprint(afterSignature), signature: afterSignature }
      : null,
    counts,
    measures,
    decisions,
    revisions,
    limitations,
    policyVersion,
    // catégories strictes
    epistemic: {
      isRecommendation: false,
      isDecision: decisions.length > 0,
      isRevision: revisions.length > 0,
      isRealization: false
    }
  };
}

/**
 * Extrait les faits décisionnels / essais depuis la mémoire APE (lecture seule).
 */
export function getAdaptationFactsFromMemory(workoutData) {
  const memory = readApeDecisionMemory(workoutData);
  const facts = [];

  // Mémoire décisions = contexte ; les collecteurs §13.3 (silent + revision/planning)
  // produisent les faits sportifs complets. Ici : empreinte minimale des décisions seules.
  for (const d of Object.values(memory.decisions || {})) {
    const isTrial = d.action === 'accept_trial';
    facts.push(
      buildAdaptationFactPacket({
        phenomenonId: `decision:${d.id || d.phenomenonId || d.proposalId}`,
        family: isTrial
          ? APE_FACT_FAMILIES.EXPERIMENTATION
          : APE_FACT_FAMILIES.EFFECTIVE_REVISION,
        decisions: [
          {
            id: d.id,
            action: d.action,
            decidedAt: d.decidedAt,
            persistStatus: d.persistStatus || null,
            resultingRevisionId: d.resultingRevisionId || null
          }
        ],
        revisions: d.resultingRevisionId
          ? [{ revisionId: d.resultingRevisionId, at: d.decidedAt }]
          : [],
        measures: {
          decisionAlone: !d.resultingRevisionId,
          acceptTrialIsNotRealization: isTrial
        },
        limitations: [
          ...(d.persistStatus === 'uncertain'
            ? ['persist_uncertain']
            : d.persistStatus === 'failed'
              ? ['persist_failed']
              : []),
          ...(isTrial ? ['accept_trial_is_not_realization'] : []),
          ...(!isTrial && !d.resultingRevisionId ? ['decision_is_not_durable_revision'] : [])
        ]
      })
    );
  }

  return facts;
}

/**
 * Adaptateur nominal pour Trinity / Analyse — lecture seule.
 */
export function getAdaptationFacts(workoutData) {
  return {
    schemaVersion: APE_SCHEMA_VERSION,
    facts: getAdaptationFactsFromMemory(workoutData),
    families: Object.values(APE_FACT_FAMILIES)
  };
}

export function getFormatEpisodes(workoutData) {
  return {
    schemaVersion: APE_SCHEMA_VERSION,
    episodes: Object.values(readApeDecisionMemory(workoutData).followUps || {}),
    note: 'Épisodes de suivi post-révision ; pas une reconstruction de toute l’histoire sportive'
  };
}

export function getRevisionOutcomes(workoutData) {
  const memory = readApeDecisionMemory(workoutData);
  return {
    schemaVersion: APE_SCHEMA_VERSION,
    outcomes: Object.values(memory.followUps || {}).map((fu) => ({
      id: fu.id,
      revisionId: fu.revisionId,
      status: fu.status,
      effectiveFrom: fu.effectiveFrom
    })),
    operations: Object.values(memory.operations || {})
  };
}
