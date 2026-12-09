/**
 * Questions catalogue ajoutées / réservées pour MAFE AF1+.
 * Fusionnées dans SESSION_FEEDBACK_QUESTIONS.
 * Tiers alignés sur QUESTION_TIERS (sessionFeedbackCatalog.js) — pas d’import circulaire.
 */

const QUESTION_TIERS = Object.freeze({
  RAPID: 'rapid',
  DETAILED: 'detailed',
  CONDITIONAL: 'conditional',
  SECONDARY: 'secondary',
  HISTORICAL: 'historical',
  FUTURE: 'future'
});

const TECH_ASPECT_OPTS = [
  { value: 'amplitude', labelFr: 'Amplitude' },
  { value: 'control', labelFr: 'Contrôle' },
  { value: 'tempo', labelFr: 'Tempo' },
  { value: 'posture', labelFr: 'Posture' },
  { value: 'stability', labelFr: 'Stabilité' },
  { value: 'breathing', labelFr: 'Respiration' },
  { value: 'coordination', labelFr: 'Coordination' },
  { value: 'compensation', labelFr: 'Compensations' },
  { value: 'none', labelFr: 'Rien de particulier' },
  { value: 'other', labelFr: 'Autre' },
  { value: 'unknown', labelFr: 'Je ne sais pas' }
];

const EXERCISE_MULTI_STATIC = [
  { value: 'none', labelFr: 'Aucun' },
  { value: 'unknown', labelFr: 'Je ne sais pas' }
];

/** @type {Record<string, object>} */
export const AF1_CATALOG_QUESTIONS = {
  execution_quality: {
    id: 'execution_quality',
    tier: QUESTION_TIERS.RAPID,
    type: 'scale',
    promptKey: 'sessionFeedback.q.executionQuality',
    promptFr:
      'Comment juges-tu la qualité d’exécution de tes mouvements pendant cette séance ?',
    helpFr:
      'Pense notamment à ton amplitude, ton contrôle, ta posture, ta stabilité et au respect de la technique souhaitée.',
    temporalRef: 'during_session',
    measures: 'subjective_execution_quality',
    notMeasures: ['biomechanics', 'reps', 'load', 'rpe', 'objective_technique_score'],
    value: { min: 1, max: 10 },
    anchors: [
      { min: 1, max: 2, labelFr: 'Très insatisfaisante' },
      { min: 3, max: 4, labelFr: 'Nombreuses difficultés' },
      { min: 5, max: 6, labelFr: 'Correcte, mais perfectible' },
      { min: 7, max: 8, labelFr: 'Bonne maîtrise' },
      { min: 9, max: 10, labelFr: 'Excellente maîtrise ressentie' }
    ],
    enabled: true
  },
  personal_rating: {
    id: 'personal_rating',
    tier: QUESTION_TIERS.RAPID,
    type: 'scale',
    promptKey: 'sessionFeedback.q.personalRating',
    promptFr:
      'Avec du recul, quelle note attribues-tu au travail que tu as accompli aujourd’hui ?',
    helpFr:
      'Évalue ta séance selon tes propres attentes, indépendamment du volume réalisé ou de la difficulté ressentie.',
    temporalRef: 'post_session_reflection',
    measures: 'user_owned_personal_session_rating',
    notMeasures: [
      'momentum_score',
      'legacy_weighted_score',
      'experience_alias',
      'xp',
      'auto_corrected_grade'
    ],
    value: { min: 1, max: 10 },
    anchors: [
      { min: 1, max: 2, labelFr: 'Très décevante pour moi' },
      { min: 5, max: 5, labelFr: 'Correcte selon mes attentes' },
      { min: 8, max: 8, labelFr: 'Très satisfaisante' },
      { min: 10, max: 10, labelFr: 'Exactement ce que je visais' }
    ],
    enabled: true
  },
  concentration_quality: {
    id: 'concentration_quality',
    tier: QUESTION_TIERS.DETAILED,
    type: 'scale',
    promptKey: 'sessionFeedback.q.concentrationQuality',
    promptFr: 'Comment juges-tu ta concentration pendant cette séance ?',
    temporalRef: 'during_session',
    measures: 'subjective_concentration',
    notMeasures: ['clinical_attention'],
    value: { min: 1, max: 10 },
    anchors: [
      { min: 1, max: 2, labelFr: 'Très dispersé' },
      { min: 5, max: 5, labelFr: 'Correcte' },
      { min: 9, max: 10, labelFr: 'Très concentré' }
    ],
    enabled: true
  },
  technical_aspects: {
    id: 'technical_aspects',
    tier: QUESTION_TIERS.DETAILED,
    type: 'multi_enum',
    promptKey: 'sessionFeedback.q.technicalAspects',
    promptFr: 'Quels aspects techniques te semblent perfectibles aujourd’hui ?',
    temporalRef: 'during_session',
    measures: 'declared_improvable_technical_aspects',
    notMeasures: ['coach_prescription'],
    value: { options: TECH_ASPECT_OPTS },
    exclusiveValues: ['none', 'unknown'],
    enabled: true
  },
  technique_maintained: {
    id: 'technique_maintained',
    tier: QUESTION_TIERS.DETAILED,
    type: 'enum',
    promptKey: 'sessionFeedback.q.techniqueMaintained',
    promptFr: 'As-tu réussi à conserver la qualité de ton exécution jusqu’à la fin ?',
    temporalRef: 'whole_session',
    measures: 'declared_technique_maintained',
    notMeasures: [],
    value: {
      options: [
        { value: 'yes', labelFr: 'Oui' },
        { value: 'partial', labelFr: 'Partiellement' },
        { value: 'no', labelFr: 'Non' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    enabled: true
  },
  technique_sacrificed: {
    id: 'technique_sacrificed',
    tier: QUESTION_TIERS.DETAILED,
    type: 'enum',
    promptKey: 'sessionFeedback.q.techniqueSacrificed',
    promptFr: 'As-tu dû sacrifier une partie de ta technique pendant cette séance ?',
    temporalRef: 'during_session',
    measures: 'declared_technique_sacrifice',
    notMeasures: ['caused_by_effort'],
    value: {
      options: [
        { value: 'never', labelFr: 'Jamais' },
        { value: 'occasionally', labelFr: 'Occasionnellement' },
        { value: 'regularly', labelFr: 'Régulièrement' },
        { value: 'very_often', labelFr: 'Très souvent' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    enabled: true
  },
  technique_limiter: {
    id: 'technique_limiter',
    tier: QUESTION_TIERS.DETAILED,
    type: 'enum',
    promptKey: 'sessionFeedback.q.techniqueLimiter',
    promptFr: 'Qu’est-ce qui a principalement limité la qualité de ton exécution ?',
    temporalRef: 'during_session',
    measures: 'declared_technique_limiter',
    notMeasures: ['proven_single_cause'],
    value: {
      options: [
        { value: 'muscle_fatigue', labelFr: 'Fatigue musculaire' },
        { value: 'lack_of_strength', labelFr: 'Manque de force' },
        { value: 'load_too_high', labelFr: 'Charge trop importante' },
        { value: 'technical_difficulty', labelFr: 'Difficulté technique' },
        { value: 'concentration', labelFr: 'Manque de concentration' },
        { value: 'pain', labelFr: 'Douleur' },
        { value: 'instability', labelFr: 'Instabilité' },
        { value: 'none', labelFr: 'Rien de particulier' },
        { value: 'other', labelFr: 'Autre' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    enabled: true
  },
  muscle_feel: {
    id: 'muscle_feel',
    tier: QUESTION_TIERS.DETAILED,
    type: 'enum',
    promptKey: 'sessionFeedback.q.muscleFeel',
    promptFr: 'As-tu ressenti les muscles que tu souhaitais travailler ?',
    temporalRef: 'during_session',
    measures: 'subjective_muscle_feel',
    notMeasures: ['emg_activation'],
    value: {
      options: [
        { value: 'fully', labelFr: 'Pleinement' },
        { value: 'partial', labelFr: 'Partiellement' },
        { value: 'little', labelFr: 'Très peu' },
        { value: 'none', labelFr: 'Pas du tout' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    enabled: true
  },
  execution_strong_exercises: {
    id: 'execution_strong_exercises',
    tier: QUESTION_TIERS.DETAILED,
    type: 'multi_enum',
    promptKey: 'sessionFeedback.q.executionStrongExercises',
    promptFr: 'Quels exercices as-tu particulièrement bien exécutés ?',
    temporalRef: 'during_session',
    measures: 'declared_well_executed_exercises',
    notMeasures: ['objective_best_performance'],
    value: { options: EXERCISE_MULTI_STATIC },
    optionsFromSessionExercises: true,
    exclusiveValues: ['none', 'unknown'],
    enabled: true
  },
  execution_hard_exercises: {
    id: 'execution_hard_exercises',
    tier: QUESTION_TIERS.DETAILED,
    type: 'multi_enum',
    promptKey: 'sessionFeedback.q.executionHardExercises',
    promptFr: 'Quels exercices t’ont présenté une difficulté technique ?',
    temporalRef: 'during_session',
    measures: 'declared_technically_hard_exercises',
    notMeasures: [],
    value: { options: EXERCISE_MULTI_STATIC },
    optionsFromSessionExercises: true,
    exclusiveValues: ['none', 'unknown'],
    enabled: true
  },
  technique_improved_exercises: {
    id: 'technique_improved_exercises',
    tier: QUESTION_TIERS.DETAILED,
    type: 'multi_enum',
    promptKey: 'sessionFeedback.q.techniqueImprovedExercises',
    promptFr: 'As-tu eu le sentiment de mieux maîtriser un mouvement aujourd’hui ?',
    temporalRef: 'during_session',
    measures: 'declared_technique_improvement_exercises',
    notMeasures: ['proven_progression'],
    value: { options: EXERCISE_MULTI_STATIC },
    optionsFromSessionExercises: true,
    exclusiveValues: ['none', 'unknown'],
    enabled: true
  },
  unusual_hard_exercises: {
    id: 'unusual_hard_exercises',
    tier: QUESTION_TIERS.DETAILED,
    type: 'multi_enum',
    promptKey: 'sessionFeedback.q.unusualHardExercises',
    promptFr: 'Quels exercices étaient inhabituellement difficiles ?',
    temporalRef: 'during_session',
    measures: 'declared_unusual_hard_exercises',
    notMeasures: ['regression_proof'],
    value: { options: EXERCISE_MULTI_STATIC },
    optionsFromSessionExercises: true,
    exclusiveValues: ['none', 'unknown'],
    enabled: true
  },
  unusual_easy_exercises: {
    id: 'unusual_easy_exercises',
    tier: QUESTION_TIERS.DETAILED,
    type: 'multi_enum',
    promptKey: 'sessionFeedback.q.unusualEasyExercises',
    promptFr: 'Quels exercices étaient inhabituellement faciles ?',
    temporalRef: 'during_session',
    measures: 'declared_unusual_easy_exercises',
    notMeasures: [],
    value: { options: EXERCISE_MULTI_STATIC },
    optionsFromSessionExercises: true,
    exclusiveValues: ['none', 'unknown'],
    enabled: true
  },
  effort_margin: {
    id: 'effort_margin',
    tier: QUESTION_TIERS.DETAILED,
    type: 'enum',
    promptKey: 'sessionFeedback.q.effortMargin',
    promptFr: 'Quelle marge ressentais-tu en fin de séance ?',
    temporalRef: 'end_of_session',
    measures: 'subjective_end_margin',
    notMeasures: ['precise_rir'],
    value: {
      options: [
        { value: 'none', labelFr: 'Aucune' },
        { value: 'low', labelFr: 'Faible' },
        { value: 'moderate', labelFr: 'Modérée' },
        { value: 'high', labelFr: 'Importante' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    enabled: true
  },
  voluntary_holdback: {
    id: 'voluntary_holdback',
    tier: QUESTION_TIERS.DETAILED,
    type: 'enum',
    promptKey: 'sessionFeedback.q.voluntaryHoldback',
    promptFr: 'As-tu volontairement limité tes efforts ?',
    temporalRef: 'during_session',
    measures: 'declared_voluntary_holdback',
    notMeasures: ['laziness'],
    value: {
      options: [
        { value: 'yes', labelFr: 'Oui' },
        { value: 'no', labelFr: 'Non' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    enabled: true
  },
  performance_surprise: {
    id: 'performance_surprise',
    tier: QUESTION_TIERS.DETAILED,
    type: 'enum',
    promptKey: 'sessionFeedback.q.performanceSurprise',
    promptFr: 'As-tu été surpris par tes performances ?',
    temporalRef: 'during_or_after_session',
    measures: 'declared_performance_surprise',
    notMeasures: ['objective_pr'],
    value: {
      options: [
        { value: 'positive', labelFr: 'Oui, positivement' },
        { value: 'negative', labelFr: 'Oui, négativement' },
        { value: 'none', labelFr: 'Aucune surprise' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    enabled: true
  },
  difficulty_moment: {
    id: 'difficulty_moment',
    tier: QUESTION_TIERS.DETAILED,
    type: 'enum',
    promptKey: 'sessionFeedback.q.difficultyMoment',
    promptFr: 'À quel moment as-tu trouvé la séance la plus difficile ?',
    temporalRef: 'during_session',
    measures: 'declared_difficulty_moment',
    notMeasures: [],
    value: {
      options: [
        { value: 'start', labelFr: 'Début' },
        { value: 'middle', labelFr: 'Milieu' },
        { value: 'end', labelFr: 'Fin' },
        { value: 'throughout', labelFr: 'Tout au long' },
        { value: 'none', labelFr: 'Aucun moment particulier' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    enabled: true
  },
  premature_fatigue: {
    id: 'premature_fatigue',
    tier: QUESTION_TIERS.DETAILED,
    type: 'enum',
    promptKey: 'sessionFeedback.q.prematureFatigue',
    promptFr: 'As-tu ressenti une fatigue prématurée ?',
    temporalRef: 'during_session',
    measures: 'declared_premature_fatigue',
    notMeasures: ['overtraining_diagnosis'],
    value: {
      options: [
        { value: 'yes', labelFr: 'Oui' },
        { value: 'no', labelFr: 'Non' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    enabled: true
  },
  concentration_maintained: {
    id: 'concentration_maintained',
    tier: QUESTION_TIERS.DETAILED,
    type: 'enum',
    promptKey: 'sessionFeedback.q.concentrationMaintained',
    promptFr: 'As-tu maintenu ta concentration ?',
    temporalRef: 'during_session',
    measures: 'declared_concentration_maintained',
    notMeasures: [],
    value: {
      options: [
        { value: 'throughout', labelFr: 'Tout au long' },
        { value: 'partial', labelFr: 'Partiellement' },
        { value: 'difficult', labelFr: 'Difficilement' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    enabled: true
  },
  focus_disruptors: {
    id: 'focus_disruptors',
    tier: QUESTION_TIERS.DETAILED,
    type: 'multi_enum',
    promptKey: 'sessionFeedback.q.focusDisruptors',
    promptFr: 'Quels facteurs ont perturbé ta concentration ?',
    temporalRef: 'during_session',
    measures: 'declared_focus_disruptors',
    notMeasures: ['clinical_diagnosis'],
    value: {
      options: [
        { value: 'stress', labelFr: 'Stress' },
        { value: 'distractions', labelFr: 'Distractions' },
        { value: 'low_desire', labelFr: 'Manque d’envie' },
        { value: 'apprehension', labelFr: 'Appréhension' },
        { value: 'frustration', labelFr: 'Frustration' },
        { value: 'environment', labelFr: 'Environnement' },
        { value: 'none', labelFr: 'Aucun' },
        { value: 'other', labelFr: 'Autre' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    exclusiveValues: ['none', 'unknown'],
    enabled: true
  },
  motivation_shift: {
    id: 'motivation_shift',
    tier: QUESTION_TIERS.DETAILED,
    type: 'enum',
    promptKey: 'sessionFeedback.q.motivationShift',
    promptFr: 'Comment a évolué ta motivation pendant la séance ?',
    temporalRef: 'during_session',
    measures: 'declared_motivation_shift',
    notMeasures: [],
    value: {
      options: [
        { value: 'increased', labelFr: 'Augmenté' },
        { value: 'stable', labelFr: 'Stable' },
        { value: 'decreased', labelFr: 'Diminué' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    enabled: true
  },
  frustration_level: {
    id: 'frustration_level',
    tier: QUESTION_TIERS.DETAILED,
    type: 'enum',
    promptKey: 'sessionFeedback.q.frustrationLevel',
    promptFr: 'As-tu ressenti de la frustration ?',
    temporalRef: 'during_or_after_session',
    measures: 'declared_frustration',
    notMeasures: [],
    value: {
      options: [
        { value: 'none', labelFr: 'Aucune' },
        { value: 'light', labelFr: 'Légère' },
        { value: 'moderate', labelFr: 'Modérée' },
        { value: 'high', labelFr: 'Importante' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    enabled: true
  },
  pride_level: {
    id: 'pride_level',
    tier: QUESTION_TIERS.DETAILED,
    type: 'scale',
    promptKey: 'sessionFeedback.q.prideLevel',
    promptFr: 'À quel point es-tu fier du travail accompli ?',
    temporalRef: 'post_session',
    measures: 'declared_pride',
    notMeasures: [],
    value: { min: 1, max: 10 },
    enabled: true
  },
  main_satisfaction: {
    id: 'main_satisfaction',
    tier: QUESTION_TIERS.DETAILED,
    type: 'enum',
    promptKey: 'sessionFeedback.q.mainSatisfaction',
    promptFr: 'Quelle a été ta principale satisfaction ?',
    temporalRef: 'post_session',
    measures: 'declared_main_satisfaction',
    notMeasures: [],
    value: {
      options: [
        { value: 'technique', labelFr: 'Technique' },
        { value: 'performance', labelFr: 'Performance' },
        { value: 'consistency', labelFr: 'Régularité' },
        { value: 'pushing', labelFr: 'Dépassement' },
        { value: 'goal', labelFr: 'Objectif atteint' },
        { value: 'none', labelFr: 'Rien de particulier' },
        { value: 'other', labelFr: 'Autre' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    enabled: true
  },
  main_regret: {
    id: 'main_regret',
    tier: QUESTION_TIERS.DETAILED,
    type: 'enum',
    promptKey: 'sessionFeedback.q.mainRegret',
    promptFr: 'Quel a été ton principal regret ?',
    temporalRef: 'post_session',
    measures: 'declared_main_regret',
    notMeasures: ['failure_label'],
    value: {
      options: [
        { value: 'technique', labelFr: 'Technique' },
        { value: 'effort', labelFr: 'Effort' },
        { value: 'concentration', labelFr: 'Concentration' },
        { value: 'volume', labelFr: 'Volume' },
        { value: 'time', labelFr: 'Temps' },
        { value: 'none', labelFr: 'Aucun' },
        { value: 'other', labelFr: 'Autre' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    enabled: true
  },
  improve_next: {
    id: 'improve_next',
    tier: QUESTION_TIERS.DETAILED,
    type: 'enum',
    promptKey: 'sessionFeedback.q.improveNext',
    promptFr: 'Quel aspect aimerais-tu améliorer la prochaine fois ?',
    temporalRef: 'forward_looking',
    measures: 'declared_improve_next',
    notMeasures: [],
    value: {
      options: [
        { value: 'technique', labelFr: 'Technique' },
        { value: 'strength', labelFr: 'Force' },
        { value: 'endurance', labelFr: 'Endurance' },
        { value: 'concentration', labelFr: 'Concentration' },
        { value: 'rest', labelFr: 'Repos' },
        { value: 'organization', labelFr: 'Organisation' },
        { value: 'none', labelFr: 'Rien de particulier' },
        { value: 'other', labelFr: 'Autre' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    enabled: true
  },
  want_repeat: {
    id: 'want_repeat',
    tier: QUESTION_TIERS.DETAILED,
    type: 'enum',
    promptKey: 'sessionFeedback.q.wantRepeat',
    promptFr: 'Aimerais-tu refaire cette séance ?',
    temporalRef: 'post_session',
    measures: 'declared_want_repeat',
    notMeasures: [],
    value: {
      options: [
        { value: 'same', labelFr: 'À l’identique' },
        { value: 'with_changes', labelFr: 'Avec modifications' },
        { value: 'no', labelFr: 'Non' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    enabled: true
  },
  personal_learning: {
    id: 'personal_learning',
    tier: QUESTION_TIERS.DETAILED,
    type: 'text',
    promptKey: 'sessionFeedback.q.personalLearning',
    promptFr: 'Y a-t-il un apprentissage personnel à retenir ?',
    temporalRef: 'post_session',
    measures: 'free_text_personal_learning',
    notMeasures: ['auto_coaching'],
    value: { maxLength: 1000 },
    enabled: true
  },
  // Stubs futurs — définis, non exposés
  prior_fatigue_type: {
    id: 'prior_fatigue_type',
    tier: QUESTION_TIERS.FUTURE,
    type: 'enum',
    promptKey: 'sessionFeedback.q.priorFatigueType',
    promptFr: 'Quel type de fatigue ressentais-tu avant de commencer ?',
    temporalRef: 'before_first_exercise',
    measures: 'declared_prior_fatigue_type',
    notMeasures: [],
    value: {
      options: [
        { value: 'none', labelFr: 'Aucune' },
        { value: 'muscular', labelFr: 'Musculaire' },
        { value: 'general', labelFr: 'Générale' },
        { value: 'mental', labelFr: 'Mentale' },
        { value: 'several', labelFr: 'Plusieurs facteurs' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    enabled: false
  },
  session_obstacles: {
    id: 'session_obstacles',
    tier: QUESTION_TIERS.FUTURE,
    type: 'multi_enum',
    promptKey: 'sessionFeedback.q.sessionObstacles',
    promptFr: 'As-tu rencontré des obstacles imprévus ?',
    temporalRef: 'during_session',
    measures: 'declared_session_obstacles',
    notMeasures: [],
    value: {
      options: [
        { value: 'time', labelFr: 'Temps' },
        { value: 'equipment', labelFr: 'Matériel' },
        { value: 'interruption', labelFr: 'Interruption' },
        { value: 'fatigue', labelFr: 'Fatigue' },
        { value: 'pain', labelFr: 'Douleur' },
        { value: 'none', labelFr: 'Aucun' },
        { value: 'other', labelFr: 'Autre' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    exclusiveValues: ['none', 'unknown'],
    enabled: false
  },
  desired_modifications: {
    id: 'desired_modifications',
    tier: QUESTION_TIERS.FUTURE,
    type: 'multi_enum',
    promptKey: 'sessionFeedback.q.desiredModifications',
    promptFr: 'Que souhaiterais-tu modifier la prochaine fois ?',
    temporalRef: 'forward_looking',
    measures: 'declared_desired_modifications',
    notMeasures: [],
    value: {
      options: [
        { value: 'volume', labelFr: 'Volume' },
        { value: 'load', labelFr: 'Charge' },
        { value: 'order', labelFr: 'Ordre' },
        { value: 'rest', labelFr: 'Repos' },
        { value: 'exercises', labelFr: 'Exercices' },
        { value: 'technique', labelFr: 'Technique' },
        { value: 'none', labelFr: 'Rien' },
        { value: 'other', labelFr: 'Autre' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    exclusiveValues: ['none', 'unknown'],
    enabled: false
  },
  pain_unusual: {
    id: 'pain_unusual',
    tier: QUESTION_TIERS.FUTURE,
    type: 'enum',
    promptKey: 'sessionFeedback.q.painUnusual',
    promptFr: 'Cette gêne était-elle nouvelle ?',
    temporalRef: 'during_session',
    measures: 'declared_pain_unusual',
    notMeasures: ['medical_diagnosis'],
    value: {
      options: [
        { value: 'new', labelFr: 'Nouvelle gêne' },
        { value: 'known', labelFr: 'Gêne déjà ressentie' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    dependsOn: ['pain_presence'],
    enabled: false
  },
  pain_followup_evolution: {
    id: 'pain_followup_evolution',
    tier: QUESTION_TIERS.FUTURE,
    type: 'enum',
    promptKey: 'sessionFeedback.q.painFollowupEvolution',
    promptFr: 'Comment a évolué la gêne précédemment renseignée ?',
    temporalRef: 'relative_to_prior_feedback',
    measures: 'declared_pain_followup_evolution',
    notMeasures: ['medical_diagnosis'],
    value: {
      options: [
        { value: 'gone', labelFr: 'Disparue' },
        { value: 'improved', labelFr: 'Améliorée' },
        { value: 'same', labelFr: 'Identique' },
        { value: 'worse', labelFr: 'Aggravée' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    enabled: false
  }
};
