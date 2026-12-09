/**
 * Métadonnées MAFE pour le catalogue Feedback.
 * AF1 : préparées pour AF2/AF3 — non consommées par le conditionnel v1
 * sauf champs déjà lus (dependsOn, enabled, tier).
 */

export const QUESTION_FAMILIES = Object.freeze({
  A_INITIAL: 'A_initial_state',
  B_TECHNIQUE: 'B_technique',
  C_PERFORMANCE: 'C_performance',
  D_MENTAL: 'D_mental',
  E_SESSION_SHAPE: 'E_session_shape',
  F_PAIN: 'F_pain',
  G_BILAN: 'G_bilan',
  H_CONTEXT: 'H_context'
});

/** Politique adaptative future pour réponses négatives / « aucun ». */
export const NEGATIVE_ANSWER_POLICY = Object.freeze({
  /** « Aucun » répété peut espacer (ex. matériel). */
  SPACING_CANDIDATE: 'spacing_candidate',
  /** « Non » reste informatif (ex. douleur). */
  ALWAYS_INFORMATIVE: 'always_informative',
  /** Neutre — pas de pénalité uniforme. */
  NEUTRAL: 'neutral',
  /** Non applicable (échelles, texte). */
  NA: 'na'
});

export const RESPONSE_COST = Object.freeze({
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high'
});

/**
 * Meta par questionId — fusionnée dans getQuestion().
 * activationLot: AF1 | AF2 | AF3 | AF4 | future | existing
 * exposure: rapid | detailed | conditional | secondary | hidden_future
 */
export const QUESTION_MAFE_META = Object.freeze({
  experience: {
    family: QUESTION_FAMILIES.G_BILAN,
    semanticNeeds: ['session_experience'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    followUpEligible: false,
    reactivationEligible: false,
    exposure: 'rapid',
    activationLot: 'existing',
    allowedInterpretations: ['subjective_experience_declaration'],
    forbiddenInterpretations: ['performance_score', 'technical_quality']
  },
  execution_quality: {
    family: QUESTION_FAMILIES.B_TECHNIQUE,
    semanticNeeds: ['execution_quality'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    followUpEligible: true,
    reactivationEligible: true,
    exposure: 'rapid',
    activationLot: 'AF1',
    allowedInterpretations: ['subjective_execution_self_rating'],
    forbiddenInterpretations: ['biomechanical_measurement', 'inferred_from_reps_or_load']
  },
  effort: {
    family: QUESTION_FAMILIES.C_PERFORMANCE,
    semanticNeeds: ['perceived_effort'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    followUpEligible: false,
    reactivationEligible: true,
    exposure: 'rapid',
    activationLot: 'existing',
    historicalSemanticsNote:
      'Miroir root.difficulte si valeur ≥ 1 — sémantique historique ambiguë (effort ≠ difficulté). MAFE lit answers.effort.',
    allowedInterpretations: ['perceived_effort_declaration'],
    forbiddenInterpretations: ['automatic_session_penalty', 'rpe_set_level']
  },
  energy_before: {
    family: QUESTION_FAMILIES.A_INITIAL,
    semanticNeeds: ['pre_session_energy'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    followUpEligible: false,
    reactivationEligible: true,
    exposure: 'rapid',
    activationLot: 'existing',
    allowedInterpretations: ['subjective_pre_energy'],
    forbiddenInterpretations: ['physiological_readiness_proof']
  },
  personal_rating: {
    family: QUESTION_FAMILIES.G_BILAN,
    semanticNeeds: ['personal_session_rating'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    followUpEligible: false,
    reactivationEligible: false,
    exposure: 'rapid',
    activationLot: 'AF1',
    allowedInterpretations: ['user_owned_global_judgment'],
    forbiddenInterpretations: ['momentum_corrected_score', 'xp_input', 'legacy_weighted_equivalent']
  },
  pain_presence: {
    family: QUESTION_FAMILIES.F_PAIN,
    semanticNeeds: ['pain_presence'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.ALWAYS_INFORMATIVE,
    followUpEligible: true,
    reactivationEligible: true,
    exposure: 'rapid',
    activationLot: 'existing',
    allowedInterpretations: ['declared_pain_presence'],
    forbiddenInterpretations: ['medical_diagnosis', 'absence_equals_never_injured']
  },
  concentration_quality: {
    family: QUESTION_FAMILIES.D_MENTAL,
    semanticNeeds: ['concentration_quality'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    followUpEligible: true,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['subjective_concentration'],
    forbiddenInterpretations: ['adhd_or_clinical_inference']
  },
  technical_aspects: {
    family: QUESTION_FAMILIES.B_TECHNIQUE,
    semanticNeeds: ['technical_aspects_improvable'],
    responseCost: RESPONSE_COST.MEDIUM,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: true,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    exclusiveValues: ['none', 'unknown'],
    allowedInterpretations: ['declared_technical_focus'],
    forbiddenInterpretations: ['coach_diagnosis']
  },
  technique_maintained: {
    family: QUESTION_FAMILIES.B_TECHNIQUE,
    semanticNeeds: ['technique_maintained_to_end'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: true,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['declared_technique_endurance'],
    forbiddenInterpretations: ['proof_of_failure']
  },
  technique_sacrificed: {
    family: QUESTION_FAMILIES.B_TECHNIQUE,
    semanticNeeds: ['technique_degradation'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: true,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['declared_technique_sacrifice'],
    forbiddenInterpretations: ['caused_by_effort_assumption']
  },
  technique_limiter: {
    family: QUESTION_FAMILIES.B_TECHNIQUE,
    semanticNeeds: ['technique_limiter_cause'],
    responseCost: RESPONSE_COST.MEDIUM,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: true,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['declared_technique_cause'],
    forbiddenInterpretations: ['single_root_cause_proof']
  },
  muscle_feel: {
    family: QUESTION_FAMILIES.B_TECHNIQUE,
    semanticNeeds: ['muscle_feel'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: false,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['subjective_muscle_feel'],
    forbiddenInterpretations: ['emg_activation_proof']
  },
  execution_strong_exercises: {
    family: QUESTION_FAMILIES.B_TECHNIQUE,
    semanticNeeds: ['well_executed_exercises'],
    responseCost: RESPONSE_COST.MEDIUM,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: true,
    reactivationEligible: false,
    exposure: 'detailed',
    activationLot: 'AF1',
    optionsFromSessionExercises: true,
    exclusiveValues: ['none', 'unknown'],
    allowedInterpretations: ['declared_strong_exercises'],
    forbiddenInterpretations: ['objective_best_lifts']
  },
  execution_hard_exercises: {
    family: QUESTION_FAMILIES.B_TECHNIQUE,
    semanticNeeds: ['technically_hard_exercises'],
    responseCost: RESPONSE_COST.MEDIUM,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: true,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    optionsFromSessionExercises: true,
    exclusiveValues: ['none', 'unknown'],
    allowedInterpretations: ['declared_hard_exercises'],
    forbiddenInterpretations: ['weakness_label']
  },
  technique_improved_exercises: {
    family: QUESTION_FAMILIES.B_TECHNIQUE,
    semanticNeeds: ['technique_improvement_felt'],
    responseCost: RESPONSE_COST.MEDIUM,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: true,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    optionsFromSessionExercises: true,
    exclusiveValues: ['none', 'unknown'],
    allowedInterpretations: ['declared_technique_improvement'],
    forbiddenInterpretations: ['proven_progression']
  },
  unusual_hard_exercises: {
    family: QUESTION_FAMILIES.C_PERFORMANCE,
    semanticNeeds: ['unusual_hard_exercises'],
    responseCost: RESPONSE_COST.MEDIUM,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.SPACING_CANDIDATE,
    followUpEligible: true,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    optionsFromSessionExercises: true,
    exclusiveValues: ['none', 'unknown'],
    allowedInterpretations: ['declared_unusual_difficulty'],
    forbiddenInterpretations: ['regression_proof']
  },
  unusual_easy_exercises: {
    family: QUESTION_FAMILIES.C_PERFORMANCE,
    semanticNeeds: ['unusual_easy_exercises'],
    responseCost: RESPONSE_COST.MEDIUM,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.SPACING_CANDIDATE,
    followUpEligible: false,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    optionsFromSessionExercises: true,
    exclusiveValues: ['none', 'unknown'],
    allowedInterpretations: ['declared_unusual_ease'],
    forbiddenInterpretations: ['undertraining_accusation']
  },
  effort_margin: {
    family: QUESTION_FAMILIES.C_PERFORMANCE,
    semanticNeeds: ['end_session_margin'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: false,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['subjective_margin'],
    forbiddenInterpretations: ['precise_rir_measurement']
  },
  voluntary_holdback: {
    family: QUESTION_FAMILIES.C_PERFORMANCE,
    semanticNeeds: ['voluntary_holdback'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: false,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['declared_voluntary_restraint'],
    forbiddenInterpretations: ['laziness_inference']
  },
  performance_surprise: {
    family: QUESTION_FAMILIES.C_PERFORMANCE,
    semanticNeeds: ['performance_surprise'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.SPACING_CANDIDATE,
    followUpEligible: false,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['declared_surprise'],
    forbiddenInterpretations: ['objective_pr']
  },
  difficulty_moment: {
    family: QUESTION_FAMILIES.C_PERFORMANCE,
    semanticNeeds: ['difficulty_moment'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: false,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['declared_difficulty_timing'],
    forbiddenInterpretations: ['pacing_prescription']
  },
  premature_fatigue: {
    family: QUESTION_FAMILIES.C_PERFORMANCE,
    semanticNeeds: ['premature_fatigue'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: true,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['declared_premature_fatigue'],
    forbiddenInterpretations: ['overtraining_diagnosis']
  },
  concentration_maintained: {
    family: QUESTION_FAMILIES.D_MENTAL,
    semanticNeeds: ['concentration_maintained'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: true,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['declared_focus_duration'],
    forbiddenInterpretations: ['clinical_attention_label']
  },
  focus_disruptors: {
    family: QUESTION_FAMILIES.D_MENTAL,
    semanticNeeds: ['focus_disruptors'],
    responseCost: RESPONSE_COST.MEDIUM,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.SPACING_CANDIDATE,
    followUpEligible: false,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    exclusiveValues: ['none', 'unknown'],
    allowedInterpretations: ['declared_disruptors'],
    forbiddenInterpretations: ['psychological_diagnosis']
  },
  motivation_shift: {
    family: QUESTION_FAMILIES.D_MENTAL,
    semanticNeeds: ['motivation_shift'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: false,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['declared_motivation_change'],
    forbiddenInterpretations: ['burnout_label']
  },
  frustration_level: {
    family: QUESTION_FAMILIES.D_MENTAL,
    semanticNeeds: ['frustration'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: false,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['declared_frustration'],
    forbiddenInterpretations: ['anger_disorder']
  },
  pride_level: {
    family: QUESTION_FAMILIES.D_MENTAL,
    semanticNeeds: ['pride_in_work'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    followUpEligible: false,
    reactivationEligible: false,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['declared_pride'],
    forbiddenInterpretations: ['narcissism_inference']
  },
  main_satisfaction: {
    family: QUESTION_FAMILIES.G_BILAN,
    semanticNeeds: ['main_satisfaction'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: false,
    reactivationEligible: false,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['declared_satisfaction_focus'],
    forbiddenInterpretations: []
  },
  main_regret: {
    family: QUESTION_FAMILIES.G_BILAN,
    semanticNeeds: ['main_regret'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: true,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['declared_regret'],
    forbiddenInterpretations: ['failure_label']
  },
  improve_next: {
    family: QUESTION_FAMILIES.G_BILAN,
    semanticNeeds: ['improve_next_session'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: true,
    reactivationEligible: true,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['declared_improvement_intent'],
    forbiddenInterpretations: []
  },
  want_repeat: {
    family: QUESTION_FAMILIES.G_BILAN,
    semanticNeeds: ['want_repeat_session'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: false,
    reactivationEligible: false,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['declared_repeat_preference'],
    forbiddenInterpretations: []
  },
  personal_learning: {
    family: QUESTION_FAMILIES.G_BILAN,
    semanticNeeds: ['personal_learning'],
    responseCost: RESPONSE_COST.HIGH,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    followUpEligible: true,
    reactivationEligible: false,
    exposure: 'detailed',
    activationLot: 'AF1',
    allowedInterpretations: ['free_text_learning'],
    forbiddenInterpretations: ['auto_coaching']
  },
  // Existing detailed / conditional — meta minimale
  pain_intensity: {
    family: QUESTION_FAMILIES.F_PAIN,
    semanticNeeds: ['pain_intensity'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    followUpEligible: true,
    reactivationEligible: false,
    exposure: 'detailed',
    activationLot: 'existing',
    allowedInterpretations: ['declared_pain_intensity'],
    forbiddenInterpretations: ['clinical_severity']
  },
  pain_region: {
    family: QUESTION_FAMILIES.F_PAIN,
    semanticNeeds: ['pain_region'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    exposure: 'detailed',
    activationLot: 'existing',
    allowedInterpretations: ['declared_pain_region'],
    forbiddenInterpretations: ['exact_anatomy']
  },
  pain_side: {
    family: QUESTION_FAMILIES.F_PAIN,
    semanticNeeds: ['pain_side'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    exposure: 'detailed',
    activationLot: 'existing'
  },
  pain_onset: {
    family: QUESTION_FAMILIES.F_PAIN,
    semanticNeeds: ['pain_onset'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    exposure: 'detailed',
    activationLot: 'existing'
  },
  pain_effect: {
    family: QUESTION_FAMILIES.F_PAIN,
    semanticNeeds: ['pain_effect_on_session'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    exposure: 'detailed',
    activationLot: 'existing'
  },
  pain_exercise: {
    family: QUESTION_FAMILIES.F_PAIN,
    semanticNeeds: ['pain_related_exercise'],
    responseCost: RESPONSE_COST.MEDIUM,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    exposure: 'detailed',
    activationLot: 'existing',
    optionsFromSessionExercises: true
  },
  motivation_before: {
    family: QUESTION_FAMILIES.A_INITIAL,
    semanticNeeds: ['pre_session_motivation'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    exposure: 'detailed',
    activationLot: 'existing'
  },
  energy_after: {
    family: QUESTION_FAMILIES.G_BILAN,
    semanticNeeds: ['post_session_energy'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    exposure: 'detailed',
    activationLot: 'existing'
  },
  sleep_prev: {
    family: QUESTION_FAMILIES.A_INITIAL,
    semanticNeeds: ['subjective_prior_sleep'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    exposure: 'detailed',
    activationLot: 'existing',
    allowedInterpretations: ['subjective_sleep_scale_1_10'],
    forbiddenInterpretations: ['garmin_replacement', 'silent_scale_to_enum_migration']
  },
  fed_enough: {
    family: QUESTION_FAMILIES.A_INITIAL,
    semanticNeeds: ['fed_enough'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    exposure: 'detailed',
    activationLot: 'existing'
  },
  hydrated_enough: {
    family: QUESTION_FAMILIES.A_INITIAL,
    semanticNeeds: ['hydrated_enough'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    exposure: 'detailed',
    activationLot: 'existing'
  },
  session_intent: {
    family: QUESTION_FAMILIES.E_SESSION_SHAPE,
    semanticNeeds: ['session_intent'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    exposure: 'detailed',
    activationLot: 'existing'
  },
  intent_attained: {
    family: QUESTION_FAMILIES.E_SESSION_SHAPE,
    semanticNeeds: ['intent_attained'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    exposure: 'detailed',
    activationLot: 'existing'
  },
  primary_limiter: {
    family: QUESTION_FAMILIES.C_PERFORMANCE,
    semanticNeeds: ['primary_limiter'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    exposure: 'conditional',
    activationLot: 'existing'
  },
  session_partial_status: {
    family: QUESTION_FAMILIES.E_SESSION_SHAPE,
    semanticNeeds: ['partial_session_status'],
    responseCost: RESPONSE_COST.MEDIUM,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    exposure: 'conditional',
    activationLot: 'existing'
  },
  adaptation_reason: {
    family: QUESTION_FAMILIES.E_SESSION_SHAPE,
    semanticNeeds: ['adaptation_reason'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    exposure: 'conditional',
    activationLot: 'existing'
  },
  effort_demand_reason: {
    family: QUESTION_FAMILIES.C_PERFORMANCE,
    semanticNeeds: ['effort_demand_reason'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    exposure: 'conditional',
    activationLot: 'existing'
  },
  intent_blocker: {
    family: QUESTION_FAMILIES.E_SESSION_SHAPE,
    semanticNeeds: ['intent_blocker'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    exposure: 'conditional',
    activationLot: 'existing'
  },
  dissatisfaction_reason: {
    family: QUESTION_FAMILIES.G_BILAN,
    semanticNeeds: ['dissatisfaction_reason'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    exposure: 'conditional',
    activationLot: 'existing'
  },
  low_energy_reason: {
    family: QUESTION_FAMILIES.A_INITIAL,
    semanticNeeds: ['low_energy_reason'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    exposure: 'conditional',
    activationLot: 'existing'
  },
  place: {
    family: QUESTION_FAMILIES.H_CONTEXT,
    semanticNeeds: ['place'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.SPACING_CANDIDATE,
    exposure: 'detailed',
    activationLot: 'existing'
  },
  equipment_changed: {
    family: QUESTION_FAMILIES.H_CONTEXT,
    semanticNeeds: ['equipment_changed'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.SPACING_CANDIDATE,
    exposure: 'detailed',
    activationLot: 'existing'
  },
  equipment_changed_note: {
    family: QUESTION_FAMILIES.H_CONTEXT,
    semanticNeeds: ['equipment_changed_detail'],
    responseCost: RESPONSE_COST.MEDIUM,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    exposure: 'detailed',
    activationLot: 'existing'
  },
  rest_band: {
    family: QUESTION_FAMILIES.E_SESSION_SHAPE,
    semanticNeeds: ['rest_perception'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.SPACING_CANDIDATE,
    exposure: 'detailed',
    activationLot: 'existing'
  },
  partner: {
    family: QUESTION_FAMILIES.H_CONTEXT,
    semanticNeeds: ['training_partner'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.SPACING_CANDIDATE,
    exposure: 'detailed',
    activationLot: 'existing'
  },
  context_tags: {
    family: QUESTION_FAMILIES.H_CONTEXT,
    semanticNeeds: ['context_tags'],
    responseCost: RESPONSE_COST.MEDIUM,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.SPACING_CANDIDATE,
    exposure: 'detailed',
    activationLot: 'existing',
    exclusiveValues: []
  },
  notes: {
    family: QUESTION_FAMILIES.G_BILAN,
    semanticNeeds: ['free_notes'],
    responseCost: RESPONSE_COST.HIGH,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    exposure: 'detailed',
    activationLot: 'existing'
  },
  music: {
    family: QUESTION_FAMILIES.H_CONTEXT,
    semanticNeeds: ['music'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    exposure: 'secondary',
    activationLot: 'existing'
  },
  weather: {
    family: QUESTION_FAMILIES.H_CONTEXT,
    semanticNeeds: ['weather'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.SPACING_CANDIDATE,
    exposure: 'secondary',
    activationLot: 'existing'
  },
  prochain_objectif: {
    family: QUESTION_FAMILIES.G_BILAN,
    semanticNeeds: ['next_objective'],
    responseCost: RESPONSE_COST.MEDIUM,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NA,
    exposure: 'hidden_future',
    activationLot: 'future'
  },
  perf_drop_voluntary: {
    family: QUESTION_FAMILIES.C_PERFORMANCE,
    semanticNeeds: ['perf_drop_voluntary'],
    responseCost: RESPONSE_COST.MEDIUM,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    exposure: 'hidden_future',
    activationLot: 'AF4',
    eligibilityHint: 'requires_reliable_historical_comparison'
  },
  perf_rise_notice: {
    family: QUESTION_FAMILIES.C_PERFORMANCE,
    semanticNeeds: ['perf_rise_notice'],
    responseCost: RESPONSE_COST.MEDIUM,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    exposure: 'hidden_future',
    activationLot: 'AF4',
    eligibilityHint: 'requires_reliable_historical_comparison'
  },
  // Future stubs AF2+
  prior_fatigue_type: {
    family: QUESTION_FAMILIES.A_INITIAL,
    semanticNeeds: ['prior_fatigue_type'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    exposure: 'hidden_future',
    activationLot: 'AF2'
  },
  session_obstacles: {
    family: QUESTION_FAMILIES.E_SESSION_SHAPE,
    semanticNeeds: ['session_obstacles'],
    responseCost: RESPONSE_COST.MEDIUM,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.SPACING_CANDIDATE,
    exposure: 'hidden_future',
    activationLot: 'AF2',
    exclusiveValues: ['none', 'unknown']
  },
  desired_modifications: {
    family: QUESTION_FAMILIES.E_SESSION_SHAPE,
    semanticNeeds: ['desired_modifications'],
    responseCost: RESPONSE_COST.MEDIUM,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.NEUTRAL,
    exposure: 'hidden_future',
    activationLot: 'AF2',
    exclusiveValues: ['none', 'unknown']
  },
  pain_unusual: {
    family: QUESTION_FAMILIES.F_PAIN,
    semanticNeeds: ['pain_unusual'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.ALWAYS_INFORMATIVE,
    exposure: 'hidden_future',
    activationLot: 'AF4'
  },
  pain_followup_evolution: {
    family: QUESTION_FAMILIES.F_PAIN,
    semanticNeeds: ['pain_followup_evolution'],
    responseCost: RESPONSE_COST.LOW,
    negativeAnswerPolicy: NEGATIVE_ANSWER_POLICY.ALWAYS_INFORMATIVE,
    exposure: 'hidden_future',
    activationLot: 'AF4'
  }
});

export function getMafeMeta(questionId) {
  return QUESTION_MAFE_META[questionId] || null;
}
