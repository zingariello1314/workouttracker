/**
 * P7 — Objectif sportif explicite pour Analyses.
 * Ne déduit jamais un objectif du programme ni du physique.
 * Sources : trainingPrefs.sportObjective (prioritaire) ; quiz uniquement si confirmation explicite.
 */

export const SPORT_OBJECTIVE_VALUES = Object.freeze([
  'hypertrophy',
  'strength',
  'endurance',
  'regularity',
  'balanced',
  'other'
]);

export const SPORT_OBJECTIVE_LABELS_FR = Object.freeze({
  hypertrophy: 'Hypertrophie / développement musculaire',
  strength: 'Force',
  endurance: 'Endurance',
  regularity: 'Régularité / maintien d’habitude',
  balanced: 'Équilibre général',
  other: 'Autre (précisé ailleurs)'
});

/**
 * @returns {{
 *   known: boolean,
 *   value: string|null,
 *   source: string|null,
 *   appliedAt: string|null,
 *   quizGoalAvailable: string|null,
 *   note: string
 * }}
 */
export function resolveSportObjective(snapshot = null, opts = {}) {
  const prefs = snapshot?.trainingPrefs?.sportObjective;
  if (prefs && typeof prefs === 'object') {
    const value = typeof prefs.value === 'string' ? prefs.value.trim() : '';
    if (value && prefs.disabled !== true) {
      return {
        known: true,
        value,
        source: prefs.source || 'trainingPrefs.sportObjective',
        appliedAt: prefs.appliedAt || null,
        quizGoalAvailable: null,
        note: 'Objectif Analyses explicitement enregistré.'
      };
    }
    if (prefs.disabled === true || prefs.value === null || prefs.value === '') {
      return {
        known: false,
        value: null,
        source: 'trainingPrefs.sportObjective.cleared',
        appliedAt: prefs.appliedAt || null,
        quizGoalAvailable: readQuizGoal(opts),
        note: 'Objectif Analyses désactivé ou laissé inconnu par l’utilisateur.'
      };
    }
  }
  if (typeof prefs === 'string' && prefs.trim()) {
    return {
      known: true,
      value: prefs.trim(),
      source: 'trainingPrefs.sportObjective',
      appliedAt: null,
      quizGoalAvailable: null,
      note: 'Objectif Analyses (chaîne legacy).'
    };
  }

  if (typeof opts.userObjective === 'string' && opts.userObjective.trim()) {
    return {
      known: true,
      value: opts.userObjective.trim(),
      source: 'opts.userObjective',
      appliedAt: null,
      quizGoalAvailable: readQuizGoal(opts),
      note: 'Objectif fourni au pipeline (non inventé).'
    };
  }

  // Confirmation explicite : réutiliser le quiz comme objectif Analyses
  if (snapshot?.trainingPrefs?.useQuizGoalAsSportObjective === true) {
    const quiz = readQuizGoal(opts) || readQuizGoalFromSnapshot(snapshot);
    if (quiz) {
      return {
        known: true,
        value: mapQuizGoalToSportObjective(quiz),
        source: 'quiz.goalPhysique.confirmed',
        appliedAt: snapshot?.trainingPrefs?.sportObjectiveAppliedAt || null,
        quizGoalAvailable: quiz,
        note: 'Objectif quiz réutilisé uniquement après confirmation explicite dans les préférences.'
      };
    }
  }

  const quiz = readQuizGoal(opts) || readQuizGoalFromSnapshot(snapshot);
  return {
    known: false,
    value: null,
    source: null,
    appliedAt: null,
    quizGoalAvailable: quiz,
    note: quiz
      ? 'Un objectif questionnaire existe, mais n’est pas confirmé comme objectif Analyses.'
      : 'Aucun objectif sportif explicitement enregistré pour Analyses.'
  };
}

function readQuizGoal(opts) {
  const a = opts?.profileQuestionnaireRaw?.answers || opts?.profileQuestionnaireRaw;
  const g = a?.goalPhysique;
  return typeof g === 'string' && g.trim() ? g.trim() : null;
}

function readQuizGoalFromSnapshot(snapshot) {
  const qq = snapshot?.profileQuestionnaire || snapshot?.quizAnswers;
  const g = qq?.answers?.goalPhysique || qq?.goalPhysique;
  return typeof g === 'string' && g.trim() ? g.trim() : null;
}

export function mapQuizGoalToSportObjective(goalPhysique) {
  const g = String(goalPhysique || '');
  if (/bulk|muscular|hypertroph|lean_toned/i.test(g)) return 'hypertrophy';
  if (/strength|force|athletic_performance/i.test(g)) return 'strength';
  if (/endurance|run/i.test(g)) return 'endurance';
  if (/balanced|functional/i.test(g)) return 'balanced';
  return 'other';
}

/**
 * Construit le patch trainingPrefs pour persister / effacer l’objectif.
 * Non destructif : fusionne avec les prefs existantes.
 */
export function buildSportObjectivePrefsPatch(
  currentPrefs = {},
  { value = null, clear = false, useQuizGoal = null, asOf = null } = {}
) {
  const appliedAt = asOf || new Date().toISOString().slice(0, 10);
  const next = { ...(currentPrefs || {}) };
  if (useQuizGoal === true || useQuizGoal === false) {
    next.useQuizGoalAsSportObjective = useQuizGoal;
  }
  if (clear) {
    next.sportObjective = {
      value: null,
      disabled: true,
      appliedAt,
      source: 'user_cleared'
    };
    return next;
  }
  if (value != null) {
    const v = String(value).trim();
    next.sportObjective = {
      value: v || null,
      disabled: !v,
      appliedAt,
      source: 'user'
    };
  }
  return next;
}
