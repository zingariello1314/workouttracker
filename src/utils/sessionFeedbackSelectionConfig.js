/**
 * Configuration AF2 — seuils documentés, non « vérités sportives ».
 * Personnalisation AF3 prévue via injection (sans mémoire ici).
 */

export const AF2_THRESHOLDS = Object.freeze({
  EXECUTION_LOW: 4,
  EXECUTION_HIGH: 8,
  EFFORT_HIGH: 8,
  EFFORT_LOW: 4,
  EXPERIENCE_LOW: 3,
  EXPERIENCE_HIGH: 8,
  ENERGY_LOW: 3,
  ENERGY_HIGH: 8,
  PERSONAL_LOW: 4,
  PERSONAL_HIGH: 8,
  CONCENTRATION_LOW: 4,
  /** Pertinence minimale pour sélectionner (0–100). */
  MIN_RELEVANCE: 35,
  /** Budget questions conditionnelles. */
  BUDGET_DEFAULT: 2,
  BUDGET_MAX: 3,
  /** Profondeur max de chaîne progressive par séance. */
  MAX_DEPTH: 3
});

export const DECISION_REASONS = Object.freeze({
  SELECTED: 'selected',
  RETAINED_FOR_STABILITY: 'retained_for_stability',
  /** Sélectionnée mais hors budget conditionnel (surface UI rapide dédiée). */
  SELECTED_UI_OWNED: 'selected_ui_owned',
  INELIGIBLE: 'ineligible',
  DISABLED: 'disabled',
  ALREADY_ANSWERED: 'already_answered',
  ALREADY_COVERED: 'already_covered',
  INSUFFICIENT_EVIDENCE: 'insufficient_evidence',
  LOW_RELEVANCE: 'low_relevance',
  REDUNDANT: 'redundant',
  BUDGET_EXCEEDED: 'budget_exceeded',
  DEPTH_EXCEEDED: 'depth_exceeded',
  EXPLICITLY_DISABLED: 'explicitly_disabled',
  /** Sommeil appris : pas de publication ordinaire sans réactivation. */
  DORMANT_NO_PUBLICATION: 'dormant_no_publication',
  SOFT_PREFERENCE_DEFERRED: 'soft_preference_deferred'
});

/**
 * Précisions douleur déjà exposées dans le bloc rapide Feedback.
 * Le moteur peut les tracer / les marquer, mais elles ne consomment pas le budget conditionnel.
 */
export const UI_OWNED_PAIN_QUESTION_IDS = Object.freeze([
  'pain_intensity',
  'pain_region',
  'pain_side',
  'pain_onset',
  'pain_effect',
  'pain_exercise'
]);

/**
 * Typologie de déclencheurs — documentation AF2 / préparation AF3 (non câblée).
 * absolute : seuil catalogue fixe (ex. effort ≥ 8)
 * profile_relative : futur AF3 vs baseline individuelle
 * contextual : combinaison multi-dimensions / sportContext
 */
export const TRIGGER_KIND_CONTRACT = Object.freeze({
  absolute: 'Seuil numérique fixe documenté dans AF2_THRESHOLDS',
  profile_relative: 'Réservé AF3 — écart au profil individuel (non implémenté)',
  contextual: 'Combinaison de réponses / sportContext / assessments'
});

/**
 * Groupes de proximité / redondance.
 * mode:
 * - hard = exclusion (équivalence ou charge éditoriale forte)
 * - soft = pénalité de pertinence seulement (proximité ≠ information acquise)
 */
export const REDUNDANCY_GROUPS = Object.freeze([
  {
    id: 'satisfaction_cluster',
    members: ['main_satisfaction', 'pride_level', 'personal_rating'],
    mode: 'soft',
    note: 'Proximité éditoriale satisfaction / fierté / note perso — pas d’équivalence'
  },
  {
    id: 'regret_improve',
    members: ['main_regret', 'improve_next'],
    mode: 'soft',
    note: 'Regret vs intention d’amélioration — complémentaires possibles'
  },
  {
    id: 'session_limiter_equivalence',
    members: ['primary_limiter', 'technique_limiter'],
    mode: 'hard',
    note: 'Limiter séance / technique — proximité forte de formulation'
  },
  {
    id: 'effort_vs_technique_editorial',
    members: ['technique_limiter', 'effort_demand_reason'],
    mode: 'soft',
    note: 'Cause d’effort ≠ cause d’exécution — proximité éditoriale seulement'
  },
  {
    id: 'fatigue_timing',
    members: ['premature_fatigue', 'difficulty_moment'],
    mode: 'hard',
    note: 'Timing de difficulté — équivalence pratique'
  },
  {
    id: 'technique_detail',
    members: ['technique_sacrificed', 'technique_maintained', 'technical_aspects'],
    mode: 'hard',
    note: 'Nuances techniques mutuellement saturantes'
  }
]);

/** Pénalité soft pour proximité éditoriale (points de pertinence). */
export const EDITORIAL_SOFT_PENALTY = 18;

/**
 * Point d’injection AF3 — préférences / mémoire (no-op AF2).
 * @typedef {object} Af3ExtensionHooks
 * @property {(questionId: string, ctx: object) => 'allow'|'soft_reduce'|'hard_block'} [resolvePreference]
 * @property {(questionId: string, ctx: object) => number} [relevanceAdjust]
 * @property {(questionId: string, ctx: object) => object|null} [presentationMemory]
 */

export function defaultAf3Hooks() {
  return {
    resolvePreference: () => 'allow',
    relevanceAdjust: () => 0,
    presentationMemory: () => null
  };
}

/**
 * Contrat AF3.1 des retours resolvePreference :
 * - allow : publication possible si AF2 éligible
 * - soft_reduce : pénalité de pertinence (espacement)
 * - dormant_block : inéligible tant que pas de réactivation
 * - hard_block : désactivation explicite non contournable
 */
