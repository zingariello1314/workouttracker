/**
 * Adaptive Progression Engine — constantes et contrats conceptuels (v1).
 * Aucune écriture programme ; lecture / décision uniquement.
 */

export const APE_SCHEMA_VERSION = 1;
export const APE_POLICY_VERSION = 'ape-policy-v1.0';

export const APE_KIND = Object.freeze({
  REACTIVE: 'reactive',
  ANTICIPATIVE: 'anticipative',
  REVIEW: 'review'
});

export const APE_MATURITY = Object.freeze({
  OBSERVED: 'observed',
  EMERGING: 'emerging',
  REPEATED: 'repeated',
  CONSOLIDATED: 'consolidated',
  VARIABLE: 'variable',
  DIFFERENTIATED: 'differentiated',
  BELOW: 'below',
  ABSTAIN: 'abstain'
});

export const APE_INTERVENTION = Object.freeze({
  SILENT: 'silent',
  OBSERVE: 'observe',
  TRIAL_OPTIONAL: 'trial_optional',
  REVISION_PRUDENT: 'revision_prudent',
  REVISION_PRIORITY: 'revision_priority',
  REVIEW: 'review',
  NONE: 'none'
});

export const APE_COMPARISON = Object.freeze({
  COMPATIBLE: 'compatible',
  LIMITED: 'limited',
  INCOMPATIBLE: 'incompatible',
  UNKNOWN: 'unknown'
});

export const APE_PROOF = Object.freeze({
  CONFIRMED: 'confirmed',
  DRAFT: 'draft',
  RECONSTRUCTED: 'reconstructed',
  TOTAL_ONLY: 'total_only',
  CONTRADICTORY: 'contradictory',
  EXCLUDED: 'excluded',
  UNKNOWN: 'unknown'
});

export const APE_LOAD_MODE = Object.freeze({
  BODYWEIGHT: 'bodyweight',
  ADDED: 'added',
  TOTAL: 'total',
  PER_ARM: 'per_arm',
  ASSISTED: 'assisted',
  UNKNOWN: 'unknown',
  ABSENT: 'absent'
});

export const APE_REASON = Object.freeze({
  SINGLE_VARIATION: 'single_variation',
  UNKNOWN_SET_STRUCTURE: 'unknown_set_structure',
  UNKNOWN_LOAD: 'unknown_load',
  IDENTITY_AMBIGUOUS: 'identity_ambiguous',
  PLAN_UNPROVEN: 'plan_unproven',
  SLOT_UNCOVERED: 'slot_uncovered',
  RECENT_DIVERGENCE: 'recent_divergence',
  REACTIVE_PRIORITY: 'reactive_priority',
  DECLINED_UNCHANGED: 'declined_unchanged',
  LOCKED: 'locked',
  TRIAL_PENDING: 'trial_pending',
  STALE_REVISION: 'stale_revision',
  UNSUPPORTED_PRESCRIPTION: 'unsupported_prescription',
  PERSIST_UNCERTAIN: 'persist_uncertain',
  RETURN_TO_PLAN: 'return_to_plan',
  INSUFFICIENT_EVIDENCE: 'insufficient_evidence',
  LARGE_JUMP_NEEDS_MORE: 'large_jump_needs_more',
  VARIABLE_SIGNATURES: 'variable_signatures',
  BELOW_PRESCRIPTION: 'below_prescription',
  TOTAL_WITHOUT_SETS: 'total_without_sets',
  HETEROGENEOUS_VECTOR: 'heterogeneous_vector'
});

export const APE_DECISION_ACTION = Object.freeze({
  ACCEPT_REVISION: 'accept_revision',
  ACCEPT_TRIAL: 'accept_trial',
  EDIT_AND_ACCEPT: 'edit_and_accept',
  DECLINE: 'decline',
  DEFER: 'defer',
  LOCK: 'lock'
});
