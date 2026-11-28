/**
 * Registre P7 — SportingKnowledgeRule (spec §11.6 / §20.2).
 * Règles explicites, versionnées, avec conclusions permises / interdites.
 * Pas de diagnostic physiologique ; pas d’objectif inventé.
 */

/**
 * @typedef {object} SportingKnowledgeRule
 * @property {string} id
 * @property {string} version
 * @property {string} domain
 * @property {string[]} prerequisites
 * @property {string[]} requiredClaims
 * @property {string[]} requiredContext
 * @property {string[]} supportingMetrics
 * @property {string[]} permittedImplications
 * @property {string[]} prohibitedImplications
 * @property {string[]} limitations
 * @property {string[]} allowedAdviceTypes
 * @property {boolean} projectionEligibility
 * @property {string[]} evidenceReferences
 * @property {string} reviewedAt
 * @property {string} [validUntil]
 */

/** @type {ReadonlyArray<SportingKnowledgeRule>} */
export const SPORTING_KNOWLEDGE_RULES = Object.freeze([
  Object.freeze({
    id: 'sk.volume_freq_not_capacity',
    version: '1.0.0',
    domain: 'volume_interpretation',
    prerequisites: [
      'volume_change_measured',
      'frequency_content_decomposition_ok',
      'comparable_windows'
    ],
    requiredClaims: ['disc_composed_volume_decomp'],
    requiredContext: ['strength_positive_reps_days'],
    supportingMetrics: ['freqEffect', 'contentEffect', 'netDelta', 'prevReps', 'curReps'],
    permittedImplications: [
      'volume_rise_driven_by_more_active_days',
      'volume_rise_does_not_prove_session_capacity',
      'future_comparisons_need_comparable_formats'
    ],
    prohibitedImplications: [
      'strength_gain',
      'hypertrophy_achieved',
      'fatigue_diagnosis',
      'motivation_cause'
    ],
    limitations: [
      'Les répétitions ne mesurent pas la qualité des séries ni la charge.',
      'Population renforcement ≠ volume classique des familles.'
    ],
    allowedAdviceTypes: ['continuity', 'progression'],
    projectionEligibility: false,
    evidenceReferences: ['spec-11.1', 'spec-11.6', 'mission37-freq-content'],
    reviewedAt: '2026-11-28',
    validUntil: '2027-05-28'
  }),
  Object.freeze({
    id: 'sk.adaptive_regularity_tolerance',
    version: '1.0.0',
    domain: 'training_adherence',
    prerequisites: [
      'personal_frequency_identity_ready',
      'enough_historical_weeks'
    ],
    requiredClaims: [],
    requiredContext: ['athlete_training_identity'],
    supportingMetrics: [
      'meanPerWeek',
      'stdPerWeek',
      'currentPerWeek',
      'zScore',
      'status'
    ],
    permittedImplications: [
      'isolated_gap_within_personal_tolerance',
      'repeated_gap_vs_stable_routine',
      'gap_consistent_with_personal_variability',
      'insufficient_data_abstain'
    ],
    prohibitedImplications: [
      'laziness',
      'lack_of_discipline',
      'missed_session_without_plan_proof',
      'universal_three_missed_alert'
    ],
    limitations: [
      'Absence d’enregistrement ≠ séance manquée sans plan fiable.',
      'Fenêtre ouverte : lecture provisoire.'
    ],
    allowedAdviceTypes: ['continuity'],
    projectionEligibility: true,
    evidenceReferences: ['spec-11.4', 'athleteTrainingIdentity', 'user-adaptive-tolerance'],
    reviewedAt: '2026-11-28',
    validUntil: '2027-05-28'
  }),
  Object.freeze({
    id: 'sk.practice_continuity_projection',
    version: '1.0.0',
    domain: 'training_adherence',
    prerequisites: [
      'personal_frequency_identity_ready',
      'stable_or_known_rate'
    ],
    requiredClaims: [],
    requiredContext: ['athlete_training_identity'],
    supportingMetrics: ['meanPerWeek', 'horizonDays', 'expectedSessions'],
    permittedImplications: [
      'conditional_session_count_if_rate_holds',
      'arithmetic_scenario_not_physiological_forecast'
    ],
    prohibitedImplications: [
      'muscle_gain_kg',
      'strength_guarantee',
      'injury_prediction',
      'linear_record_extrapolation'
    ],
    limitations: [
      'Scénario déterministe sous hypothèse de maintien du rythme.',
      'Pas de fourchette statistique artificielle.'
    ],
    allowedAdviceTypes: [],
    projectionEligibility: true,
    evidenceReferences: ['spec-11.5', 'spec-11.8'],
    reviewedAt: '2026-11-28',
    validUntil: '2027-05-28'
  }),
  Object.freeze({
    id: 'sk.outlier_session_not_trend',
    version: '1.0.0',
    domain: 'exercise_progression',
    prerequisites: ['trajectory_isolated_outlier'],
    requiredClaims: ['disc_exercise_progress'],
    requiredContext: ['exercise_storage_id'],
    supportingMetrics: ['sessionTotals', 'primaryStory'],
    permittedImplications: [
      'await_next_observations_before_trend',
      'do_not_infer_injury_or_fatigue'
    ],
    prohibitedImplications: ['confirmed_decline', 'injury', 'fatigue'],
    limitations: ['Volume par séance ≠ capacité physique sans charges/séries comparables.'],
    allowedAdviceTypes: [],
    projectionEligibility: false,
    evidenceReferences: ['spec-11.1', 'post-p6-v37-outlier'],
    reviewedAt: '2026-11-28',
    validUntil: '2027-05-28'
  })
]);

const BY_ID = new Map(SPORTING_KNOWLEDGE_RULES.map((r) => [r.id, r]));

export function getSportingKnowledgeRule(id) {
  return BY_ID.get(String(id || '')) || null;
}

export function isRuleCurrentlyValid(rule, asOfYmd = null) {
  if (!rule) return false;
  if (!rule.validUntil) return true;
  const today = asOfYmd || new Date().toISOString().slice(0, 10);
  return String(today) <= String(rule.validUntil);
}

export function listValidSportingRules(asOfYmd = null) {
  return SPORTING_KNOWLEDGE_RULES.filter((r) => isRuleCurrentlyValid(r, asOfYmd));
}
