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
  SOFT_PREFERENCE_DEFERRED: 'soft_preference_deferred'
});

/** Groupes de redondance contextuelle (besoins proches). */
export const REDUNDANCY_GROUPS = Object.freeze([
  {
    id: 'satisfaction_cluster',
    members: ['main_satisfaction', 'pride_level', 'personal_rating'],
    note: 'Proximité satisfaction / fierté / note perso — pas d’équivalence universelle'
  },
  {
    id: 'regret_improve',
    members: ['main_regret', 'improve_next'],
    note: 'Regret vs intention d’amélioration'
  },
  {
    id: 'limiter_cluster',
    members: ['primary_limiter', 'technique_limiter', 'effort_demand_reason'],
    note: 'Facteurs limitants / causes d’effort'
  },
  {
    id: 'fatigue_timing',
    members: ['premature_fatigue', 'difficulty_moment'],
    note: 'Fatigue prématurée vs moment de difficulté'
  },
  {
    id: 'technique_detail',
    members: ['technique_sacrificed', 'technique_maintained', 'technical_aspects'],
    note: 'Nuances techniques'
  }
]);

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
