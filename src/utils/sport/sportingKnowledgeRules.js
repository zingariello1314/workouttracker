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
  }),
  Object.freeze({
    id: 'sk.recovery_context_exposure',
    version: '1.0.0',
    domain: 'recovery',
    prerequisites: [
      'primary_muscle_exposure_dates',
      'anatomy_attribution_admissible'
    ],
    requiredClaims: [],
    requiredContext: ['recovery_context'],
    supportingMetrics: [
      'recentGapDays',
      'habitGapDays',
      'exposureCount',
      'rateEarly',
      'rateLate'
    ],
    permittedImplications: [
      'closely_reexposed_same_group',
      'spaced_habitual_exposure',
      'return_after_unusual_gap',
      'exposure_frequency_changing',
      'insufficient_exposure_data'
    ],
    prohibitedImplications: [
      'muscle_fully_recovered',
      'muscle_insufficiently_recovered',
      'fatigue_diagnosis',
      'overtraining_diagnosis'
    ],
    limitations: [
      'Intervalle calendaire ≠ récupération physiologique.',
      'Groupes distincts sur jours consécutifs ≠ même sollicitation.',
      'Identités storageId non fusionnées.'
    ],
    allowedAdviceTypes: ['recovery', 'continuity'],
    projectionEligibility: false,
    evidenceReferences: ['spec-11.3', 'spec-11.7', 'p7-tranche-2'],
    reviewedAt: '2026-11-28',
    validUntil: '2027-05-28'
  }),
  Object.freeze({
    id: 'sk.program_family_frequency_scenario',
    version: '1.0.0',
    domain: 'hypertrophy',
    prerequisites: [
      'family_primary_exposures_ge_3',
      'observed_weekly_rate_estimable'
    ],
    requiredClaims: [],
    requiredContext: ['observed_practice', 'optional_documented_program'],
    supportingMetrics: ['observedRate', 'scenario1', 'scenario2', 'horizonWeeks'],
    permittedImplications: [
      'organizational_1_vs_2_weekly_occasions',
      'more_occasions_not_guaranteed_adaptation'
    ],
    prohibitedImplications: [
      'hypertrophy_guaranteed',
      'strength_guaranteed',
      'rewrite_user_program',
      'prescribe_recovery_capacity'
    ],
    limitations: [
      'Scénario arithmétique sous hypothèses explicites.',
      'Programme non reconstructible ⇒ comparaison sur pratique observée seulement.'
    ],
    allowedAdviceTypes: [],
    projectionEligibility: true,
    evidenceReferences: ['spec-11.5', 'spec-11.8', 'p7-tranche-2'],
    reviewedAt: '2026-11-28',
    validUntil: '2027-05-28'
  }),
  Object.freeze({
    id: 'sk.exposure_occasions_not_hypertrophy',
    version: '1.0.0',
    domain: 'hypertrophy',
    prerequisites: ['muscle_family_identified', 'comparable_periods'],
    requiredClaims: [],
    requiredContext: ['primary_exposure_or_series'],
    supportingMetrics: ['exposureOccasions', 'seriesIfAvailable'],
    permittedImplications: [
      'more_work_occasions_for_family',
      'may_support_hypertrophy_objective_if_known'
    ],
    prohibitedImplications: [
      'muscle_gain_achieved',
      'hypertrophy_from_reps_alone'
    ],
    limitations: [
      'Sans objectif stocké, s’arrêter aux occasions de travail démontrables.',
      'Séries > reps pour une implication hypertrophie engagée (spec 11.9).'
    ],
    allowedAdviceTypes: ['progression'],
    projectionEligibility: false,
    evidenceReferences: ['spec-11.1', 'spec-11.9'],
    reviewedAt: '2026-11-28',
    validUntil: '2027-05-28'
  }),
  Object.freeze({
    id: 'sk.load_increase_comparable_format',
    version: '1.0.0',
    domain: 'strength',
    prerequisites: ['load_documented', 'format_comparable'],
    requiredClaims: [],
    requiredContext: ['same_storage_id_or_declared_variant'],
    supportingMetrics: ['loadBefore', 'loadAfter', 'formatStable'],
    permittedImplications: ['progression_of_resistance_work'],
    prohibitedImplications: ['max_strength_tested', '1rm_claim_without_protocol'],
    limitations: ['Charge ↑ à format non comparable ≠ progression de force démontrée.'],
    allowedAdviceTypes: ['progression'],
    projectionEligibility: false,
    evidenceReferences: ['spec-11.1'],
    reviewedAt: '2026-11-28',
    validUntil: '2027-05-28'
  }),
  Object.freeze({
    id: 'sk.plan_proof_before_miss_claim',
    version: '1.0.0',
    domain: 'training_adherence',
    prerequisites: ['calendar_day_plan_snapshot', 'plan_compare_eligible_or_unknown'],
    requiredClaims: [],
    requiredContext: ['calendarDayPlanSnapshots'],
    supportingMetrics: ['planProvenance', 'confirmedMissDays', 'frozenCompareEligibleDays'],
    permittedImplications: [
      'confirmed_miss_with_historical_plan',
      'abstain_without_plan_proof',
      'postponed_realized_not_miss'
    ],
    prohibitedImplications: [
      'invented_missed_session',
      'current_program_rewrites_past',
      'no_record_equals_miss'
    ],
    limitations: [
      'Sans snapshot compare-eligible, journée vide ≠ séance manquée.',
      'Le programme actuel ne reconstitue pas rétroactivement les attentes passées.'
    ],
    allowedAdviceTypes: ['continuity', 'coverage'],
    projectionEligibility: false,
    evidenceReferences: ['spec-11.4', 'p33-plan-capture', 'p7-event-qualification'],
    reviewedAt: '2026-11-28',
    validUntil: '2027-05-28'
  }),
  Object.freeze({
    id: 'sk.nutrition_coverage_abstention',
    version: '1.0.0',
    domain: 'nutrition',
    prerequisites: ['nutrition_sources_inspected'],
    requiredClaims: [],
    requiredContext: ['nutritionPlanChecks_or_quantified_logs'],
    supportingMetrics: ['daysWithAnyPlanCheck', 'quantityEntries'],
    permittedImplications: [
      'nutrition_plan_check_adherence_only',
      'nutrition_abstain_missing_sources',
      'nutrition_abstain_unparsed_quantities'
    ],
    prohibitedImplications: [
      'protein_deficiency',
      'calorie_deficit_from_missing_log',
      'generic_diet_advice_without_data'
    ],
    limitations: [
      'Absence de saisie ≠ carence.',
      'Coches de plan ≠ apports quantifiés.',
      'Pas d’import automatique depuis d’autres systèmes.'
    ],
    allowedAdviceTypes: ['nutrition', 'coverage'],
    projectionEligibility: false,
    evidenceReferences: ['spec-11.6', 'spec-13-nutrition'],
    reviewedAt: '2026-11-28',
    validUntil: '2027-05-28'
  })
]);

/**
 * Règles critiques prévues par la spec, non encore activées en parcours moteur.
 * Documentées pour la clôture P7 — pas un quota à remplir.
 */
export const SPORTING_RULES_BACKLOG = Object.freeze([
  {
    id: 'sk.series_volume_hypertrophy_multiweek',
    domain: 'hypertrophy',
    reason: 'Exige séries fiables multi-semaines + objectif stocké'
  },
  {
    id: 'sk.nutrition_macronutrient_implication',
    domain: 'nutrition',
    reason: 'Quantités rattachables + objectif Analyses + règle calibrée encore absente'
  },
  {
    id: 'sk.family_omission_coverage',
    domain: 'training_adherence',
    reason: 'Couverture musculaire vs programme — partiellement P5 / path F'
  },
  {
    id: 'sk.performance_projection_banned_linear',
    domain: 'strength',
    reason: 'Interdiction explicite déjà couverte par sk.practice_continuity_projection'
  }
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
