/**
 * MAFE AF2 — pipeline de sélection conditionnelle.
 * Pur, déterministe, sans LLM / IndexedDB / React.
 *
 * Étapes : contexte → éligibilité → besoins → candidats → couverture →
 * pertinence → redondance → budget → stabilité → publication + traces.
 */

import {
  ANSWER_STATES,
  getQuestion,
  listQuestions
} from './sessionFeedbackCatalog.js';
import { collectCoverageTags } from './sessionFeedbackConditional.js';
import {
  AF2_THRESHOLDS as T,
  DECISION_REASONS as R,
  REDUNDANCY_GROUPS,
  defaultAf3Hooks
} from './sessionFeedbackSelectionConfig.js';
import { exerciseAssessmentsFromStored } from './sessionFeedbackExerciseAssessments.js';

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function answeredValue(answers, id) {
  const cell = answers?.[id];
  if (!cell || cell.state !== ANSWER_STATES.ANSWERED) return undefined;
  return cell.value;
}

function isAnswered(answers, id) {
  return answeredValue(answers, id) !== undefined;
}

function cellState(answers, id) {
  return answers?.[id]?.state || ANSWER_STATES.NOT_ANSWERED;
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function num(answers, id) {
  const v = answeredValue(answers, id);
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

/**
 * Enrichit les tags de couverture avec les réponses AF1 + évaluations exercices.
 */
export function collectAf2Coverage(answers, exerciseAssessments = null) {
  const tags = collectCoverageTags(answers);
  const a = isPlainObject(answers) ? answers : {};

  const techLim = answeredValue(a, 'technique_limiter');
  if (techLim && techLim !== 'none' && techLim !== 'unknown') {
    tags.add('technique_limiter_known');
    tags.add('limiter_known');
    if (techLim === 'muscle_fatigue' || techLim === 'lack_of_strength') tags.add('reason_fatigue');
    if (techLim === 'pain') {
      tags.add('reason_pain');
      tags.add('pain_declared');
    }
    if (techLim === 'concentration') tags.add('concentration_issue_declared');
  }
  if (techLim === 'none') tags.add('technique_limiter_none');

  if (isAnswered(a, 'technique_sacrificed')) tags.add('technique_sacrifice_known');
  if (isAnswered(a, 'technique_maintained')) tags.add('technique_maintained_known');
  if (isAnswered(a, 'technical_aspects')) {
    const aspects = answeredValue(a, 'technical_aspects');
    if (Array.isArray(aspects) && aspects.includes('none')) tags.add('technical_aspects_none');
    else if (Array.isArray(aspects) && aspects.length) tags.add('technical_aspects_known');
  }
  if (isAnswered(a, 'premature_fatigue')) tags.add('premature_fatigue_known');
  if (isAnswered(a, 'difficulty_moment')) tags.add('difficulty_moment_known');
  if (isAnswered(a, 'main_satisfaction')) tags.add('satisfaction_known');
  if (isAnswered(a, 'main_regret')) tags.add('regret_known');
  if (isAnswered(a, 'improve_next')) tags.add('improve_next_known');
  if (isAnswered(a, 'concentration_quality') || isAnswered(a, 'concentration_maintained')) {
    tags.add('concentration_assessed');
  }
  if (isAnswered(a, 'voluntary_holdback')) tags.add('holdback_known');

  const ea = exerciseAssessmentsFromStored(exerciseAssessments);
  const lowEx = [];
  const highEx = [];
  for (const item of Object.values(ea.items || {})) {
    const eq = item?.dimensions?.execution_quality;
    if (eq?.state === ANSWER_STATES.ANSWERED && typeof eq.value === 'number') {
      if (eq.value <= T.EXECUTION_LOW) lowEx.push(item.exerciseId);
      if (eq.value >= T.EXECUTION_HIGH) highEx.push(item.exerciseId);
      if (item.dimensions?.limiter?.state === ANSWER_STATES.ANSWERED) {
        tags.add('exercise_limiter_known');
        tags.add('limiter_known');
      }
      if (item.dimensions?.technical_difficulty?.state === ANSWER_STATES.ANSWERED) {
        tags.add('exercise_tech_known');
      }
    }
  }
  if (lowEx.length) tags.add('exercise_execution_low');
  if (highEx.length) tags.add('exercise_execution_high');
  if (lowEx.length === 1 && highEx.length >= 1) tags.add('execution_localized');

  return { tags, lowExerciseIds: lowEx, highExerciseIds: highEx };
}

/**
 * Besoins sémantiques actifs à partir du contexte.
 */
export function detectSemanticNeeds(ctx) {
  const { answers, sport, coverage } = ctx;
  const tags = coverage.tags;
  const needs = [];

  const push = (id, strength, evidence, limits = []) => {
    needs.push({ id, strength, evidence, limits });
  };

  const execution = num(answers, 'execution_quality');
  const effort = num(answers, 'effort');
  const experience = num(answers, 'experience');
  const energy = num(answers, 'energy_before');
  const personal = num(answers, 'personal_rating');
  const concentration = num(answers, 'concentration_quality');
  const pain = answeredValue(answers, 'pain_presence');

  if (execution != null && execution <= T.EXECUTION_LOW) {
    if (!tags.has('technique_limiter_known') && !tags.has('limiter_known')) {
      push(
        'technique_limiter_cause',
        effort != null && effort >= T.EFFORT_HIGH ? 'strong' : 'moderate',
        [`execution_quality=${execution}`, effort != null ? `effort=${effort}` : null].filter(Boolean),
        ['Ne pas affirmer que l’effort a causé la mauvaise exécution.']
      );
    }
    if (!tags.has('technique_sacrifice_known') && !tags.has('technical_aspects_known')) {
      push('technique_degradation', 'moderate', [`execution_quality=${execution}`], []);
    }
  }

  if (
    execution != null &&
    execution >= T.EXECUTION_HIGH &&
    effort != null &&
    effort >= T.EFFORT_HIGH &&
    !tags.has('technique_maintained_known')
  ) {
    push(
      'technique_maintained_to_end',
      'contextual',
      [`execution_quality=${execution}`, `effort=${effort}`],
      ['Pas systématique — valeur informative à confirmer.']
    );
  }

  if (tags.has('execution_localized') && !tags.has('exercise_tech_known')) {
    push(
      'technically_hard_exercises',
      'moderate',
      ['exécution faible localisée sur un exercice'],
      ['Ne pas généraliser à toute la séance.']
    );
  }

  if (effort != null && effort >= T.EFFORT_HIGH && !tags.has('effort_reason_known') && !tags.has('limiter_known')) {
    push('effort_demand_reason', 'strong', [`effort=${effort}`], ['Effort élevé ≠ problème.']);
  }

  if (energy != null && energy <= T.ENERGY_LOW && !tags.has('low_energy_explained')) {
    push('low_energy_reason', 'moderate', [`energy_before=${energy}`], []);
  }

  if (
    experience != null &&
    experience <= T.EXPERIENCE_LOW &&
    effort != null &&
    effort <= T.EFFORT_LOW &&
    !tags.has('dissatisfaction_known')
  ) {
    push(
      'dissatisfaction_reason',
      'moderate',
      [`experience=${experience}`, `effort=${effort}`],
      ['Pas une contradiction.']
    );
  }

  if (
    energy != null &&
    energy <= T.ENERGY_LOW &&
    personal != null &&
    personal >= T.PERSONAL_HIGH &&
    !tags.has('satisfaction_known')
  ) {
    push(
      'main_satisfaction',
      'contextual',
      [`energy_before=${energy}`, `personal_rating=${personal}`],
      ['Combinaison cohérente possible — pas une contradiction.']
    );
  }

  if (
    experience != null &&
    experience <= T.EXPERIENCE_LOW &&
    personal != null &&
    personal >= T.PERSONAL_HIGH &&
    !tags.has('satisfaction_known')
  ) {
    push(
      'main_satisfaction',
      'contextual',
      [`experience=${experience}`, `personal_rating=${personal}`],
      []
    );
  }

  if (
    experience != null &&
    experience >= T.EXPERIENCE_HIGH &&
    personal != null &&
    personal <= T.PERSONAL_LOW &&
    !tags.has('regret_known') &&
    !tags.has('improve_next_known')
  ) {
    push(
      'main_regret',
      'contextual',
      [`experience=${experience}`, `personal_rating=${personal}`],
      ['Séance agréable peut ne pas répondre aux attentes.']
    );
  }

  if (
    concentration != null &&
    concentration <= T.CONCENTRATION_LOW &&
    execution != null &&
    execution <= T.EXECUTION_LOW &&
    !tags.has('concentration_issue_declared') &&
    !tags.has('technique_limiter_known')
  ) {
    push(
      'concentration_maintained',
      'moderate',
      [`concentration_quality=${concentration}`, `execution_quality=${execution}`],
      ['Relation possible, non causale.']
    );
  }

  if (pain === 'yes') {
    if (!isAnswered(answers, 'pain_intensity')) {
      push('pain_intensity', 'strong', ['pain_presence=yes'], ['Pas de diagnostic médical.']);
    }
    if (!isAnswered(answers, 'pain_effect')) {
      push('pain_effect_on_session', 'moderate', ['pain_presence=yes'], []);
    }
  }

  if (
    sport?.isPartialVsPlan === true &&
    sport?.reliability?.plan === 'known' &&
    !isAnswered(answers, 'session_partial_status')
  ) {
    push(
      'partial_session_status',
      'strong',
      [
        `planned=${sport.plannedExerciseCount}`,
        `recorded=${sport.recordedExerciseCount}`
      ],
      ['Ne signifie pas séance définitivement incomplète.']
    );
  }

  const adapted =
    answeredValue(answers, 'session_partial_status') === 'adapted' ||
    answeredValue(answers, 'session_intent') === 'light' ||
    tags.has('session_adapted');
  if (adapted && !tags.has('adaptation_explained')) {
    push('adaptation_reason', 'moderate', ['adaptation déclarée'], ['Adaptation ≠ échec.']);
  }

  const intent = answeredValue(answers, 'session_intent');
  const attained = answeredValue(answers, 'intent_attained');
  if (
    intent &&
    intent !== 'none' &&
    intent !== 'unknown' &&
    (attained === 'no' || attained === 'partial') &&
    !tags.has('intent_blocker_known')
  ) {
    push('intent_blocker', 'moderate', [`intent=${intent}`, `attained=${attained}`], []);
  }

  // Dédupliquer besoins par id en gardant la force max
  const byId = new Map();
  const rank = { strong: 3, moderate: 2, contextual: 1 };
  for (const n of needs) {
    const prev = byId.get(n.id);
    if (!prev || (rank[n.strength] || 0) > (rank[prev.strength] || 0)) byId.set(n.id, n);
  }
  return [...byId.values()];
}

/** Mapping besoin → question catalogue. */
const NEED_TO_QUESTION = Object.freeze({
  technique_limiter_cause: 'technique_limiter',
  technique_degradation: 'technique_sacrificed',
  technique_maintained_to_end: 'technique_maintained',
  technically_hard_exercises: 'execution_hard_exercises',
  effort_demand_reason: 'effort_demand_reason',
  low_energy_reason: 'low_energy_reason',
  dissatisfaction_reason: 'dissatisfaction_reason',
  main_satisfaction: 'main_satisfaction',
  main_regret: 'main_regret',
  concentration_maintained: 'concentration_maintained',
  pain_intensity: 'pain_intensity',
  pain_effect_on_session: 'pain_effect',
  partial_session_status: 'session_partial_status',
  adaptation_reason: 'adaptation_reason',
  intent_blocker: 'intent_blocker'
});

/**
 * Éligibilité stricte d’une question.
 */
export function assessEligibility(questionId, ctx) {
  const q = getQuestion(questionId);
  const base = {
    questionId,
    eligible: false,
    reason: R.INELIGIBLE,
    details: []
  };
  if (!q) return { ...base, reason: R.INELIGIBLE, details: ['unknown_question'] };
  if (q.enabled === false) return { ...base, reason: R.DISABLED, details: ['enabled=false'] };

  const pref = ctx.af3.resolvePreference(questionId, ctx);
  if (pref === 'hard_block') {
    return { ...base, reason: R.EXPLICITLY_DISABLED, details: ['af3_hard_block'] };
  }

  if (isAnswered(ctx.answers, questionId)) {
    return { ...base, reason: R.ALREADY_ANSWERED, details: ['already_answered'] };
  }

  const state = cellState(ctx.answers, questionId);
  if (state === ANSWER_STATES.NOT_APPLICABLE) {
    return { ...base, reason: R.INELIGIBLE, details: ['not_applicable'] };
  }
  if (state === ANSWER_STATES.DECLINED) {
    return { ...base, reason: R.INELIGIBLE, details: ['declined_no_reask'] };
  }

  // Douleur : précisions seulement si yes
  if (
    ['pain_intensity', 'pain_region', 'pain_side', 'pain_onset', 'pain_effect', 'pain_exercise'].includes(
      questionId
    )
  ) {
    const pain = answeredValue(ctx.answers, 'pain_presence');
    if (pain !== 'yes') {
      return { ...base, reason: R.INELIGIBLE, details: [`pain_presence=${pain ?? 'missing'}`] };
    }
  }

  // Exercices requis
  if (q.optionsFromSessionExercises) {
    const n = Array.isArray(ctx.allowedExerciseIds) ? ctx.allowedExerciseIds.length : 0;
    if (n === 0) {
      return { ...base, reason: R.INELIGIBLE, details: ['no_recorded_exercises'] };
    }
  }

  // Intent blocker : besoin d’intention
  if (questionId === 'intent_blocker') {
    const intent = answeredValue(ctx.answers, 'session_intent');
    if (!intent || intent === 'none' || intent === 'unknown') {
      return { ...base, reason: R.INELIGIBLE, details: ['no_actionable_intent'] };
    }
  }

  if (questionId === 'session_partial_status') {
    if (!(ctx.sport?.isPartialVsPlan === true && ctx.sport?.reliability?.plan === 'known')) {
      return { ...base, reason: R.INELIGIBLE, details: ['partial_vs_plan_unreliable'] };
    }
  }

  return { questionId, eligible: true, reason: null, details: [], softReduce: pref === 'soft_reduce' };
}

function strengthScore(strength) {
  // Échelle calée pour que moderate/contextual passent MIN_RELEVANCE (35)
  // après éventuelle pénalité de coût réponse.
  if (strength === 'strong') return 72;
  if (strength === 'moderate') return 52;
  return 40;
}

function costScore(questionId) {
  const q = getQuestion(questionId);
  const cost = q?.responseCost || 'low';
  if (cost === 'high') return -15;
  if (cost === 'medium') return -6;
  return 0;
}

/**
 * Marque les réponses devenues inapplicables (brouillon).
 * N’efface pas l’historique persisté — retourne patch proposé.
 */
export function computeInapplicablePatch(answers) {
  const patch = {};
  const pain = answeredValue(answers, 'pain_presence');
  const painDeps = [
    'pain_intensity',
    'pain_region',
    'pain_side',
    'pain_onset',
    'pain_effect',
    'pain_exercise'
  ];
  if (pain === 'no' || pain === 'declined') {
    for (const id of painDeps) {
      const st = cellState(answers, id);
      if (st === ANSWER_STATES.ANSWERED || st === ANSWER_STATES.ABSENT) {
        patch[id] = {
          state: ANSWER_STATES.NOT_APPLICABLE,
          value: null,
          previous: answers[id]
        };
      }
    }
  }
  return patch;
}

/**
 * Pipeline principal AF2.
 */
export function selectFeedbackQuestions(input = {}) {
  const answers = isPlainObject(input.answers) ? input.answers : {};
  const sport = isPlainObject(input.sportContext) ? input.sportContext : {};
  const af3 = { ...defaultAf3Hooks(), ...(input.af3Hooks || {}) };
  const budgetCap = clamp(
    Number.isFinite(input.budget) ? input.budget : T.BUDGET_DEFAULT,
    0,
    T.BUDGET_MAX
  );
  const previouslySelected = Array.isArray(input.previouslySelectedIds)
    ? input.previouslySelectedIds
    : [];
  const depthUsed = Number.isFinite(input.depthUsed) ? input.depthUsed : 0;
  const allowedExerciseIds = Array.isArray(input.allowedExerciseIds)
    ? input.allowedExerciseIds.map(String)
    : [];

  const coverage = collectAf2Coverage(answers, input.exerciseAssessments);
  const ctx = {
    answers,
    sport,
    coverage,
    af3,
    allowedExerciseIds,
    referenceDate: input.referenceDate || null
  };

  const needs = detectSemanticNeeds(ctx);
  const inapplicablePatch = computeInapplicablePatch(answers);

  const traces = [];
  const candidates = [];

  for (const need of needs) {
    const questionId = NEED_TO_QUESTION[need.id];
    if (!questionId) continue;
    const elig = assessEligibility(questionId, ctx);
    const q = getQuestion(questionId);
    const semanticNeeds = q?.semanticNeeds || [need.id];

    let coverageStatus = 'absent';
    const coveredByTags = semanticNeeds.some((n) => {
      // mapping léger besoin → tags
      if (n.includes('limiter') && coverage.tags.has('limiter_known')) return true;
      if (n.includes('pain') && (coverage.tags.has('pain_absent') || coverage.tags.has('pain_declined')))
        return true;
      if (n === 'adaptation_reason' && coverage.tags.has('adaptation_explained')) return true;
      if (n === 'effort_demand_reason' && coverage.tags.has('effort_reason_known')) return true;
      if (n === 'low_energy_reason' && coverage.tags.has('low_energy_explained')) return true;
      if (n === 'dissatisfaction_reason' && coverage.tags.has('dissatisfaction_known')) return true;
      if (n === 'main_satisfaction' && coverage.tags.has('satisfaction_known')) return true;
      if (n === 'main_regret' && coverage.tags.has('regret_known')) return true;
      if (n.includes('technique') && coverage.tags.has('technique_limiter_known')) return true;
      return false;
    });
    if (coveredByTags) coverageStatus = 'complete';

    let relevance =
      strengthScore(need.strength) +
      costScore(questionId) +
      af3.relevanceAdjust(questionId, ctx);
    // Priorité relative : limiter technique > cause d’effort générique
    // quand l’exécution est déjà signalée comme faible.
    if (need.id === 'technique_limiter_cause') relevance += 8;
    if (need.id === 'partial_session_status') relevance += 6;
    if (elig.softReduce) relevance -= 20;
    if (coverageStatus === 'complete') relevance = 0;

    const decision = {
      id: questionId,
      needId: need.id,
      semanticNeeds,
      trigger: need.id,
      triggerStrength: need.strength,
      evidence: need.evidence,
      limits: need.limits,
      eligibility: elig,
      coverageStatus,
      relevance: clamp(relevance, 0, 100),
      cost: q?.responseCost || 'low',
      family: q?.family || 'conditional',
      promptFr: q?.promptFr || null,
      justificationFr: null,
      decision: R.INSUFFICIENT_EVIDENCE,
      exclusions: []
    };

    if (!elig.eligible) {
      decision.decision = elig.reason || R.INELIGIBLE;
      traces.push(decision);
      continue;
    }
    if (coverageStatus === 'complete') {
      decision.decision = R.ALREADY_COVERED;
      traces.push(decision);
      continue;
    }
    if (decision.relevance < T.MIN_RELEVANCE) {
      decision.decision = R.LOW_RELEVANCE;
      traces.push(decision);
      continue;
    }

    decision.justificationFr = buildJustification(need, decision);
    decision.decision = 'candidate';
    candidates.push(decision);
    traces.push(decision);
  }

  // Stabilité : réintroduire previous si toujours éligible
  const stable = [];
  for (const id of previouslySelected) {
    if (candidates.some((c) => c.id === id)) continue;
    const elig = assessEligibility(id, ctx);
    if (!elig.eligible) continue;
    const q = getQuestion(id);
    stable.push({
      id,
      needId: 'stability',
      semanticNeeds: q?.semanticNeeds || [],
      trigger: 'stability',
      triggerStrength: 'contextual',
      evidence: ['previously_selected'],
      limits: [],
      eligibility: elig,
      coverageStatus: 'absent',
      relevance: 50,
      cost: q?.responseCost || 'low',
      family: q?.family || 'conditional',
      promptFr: q?.promptFr || null,
      justificationFr: 'Conservée pour stabilité du parcours.',
      decision: R.RETAINED_FOR_STABILITY,
      exclusions: []
    });
  }

  let pool = [...stable, ...candidates].sort(
    (a, b) => b.relevance - a.relevance || a.id.localeCompare(b.id)
  );

  // Redondance
  const selected = [];
  const selectedFamilies = new Set();
  const selectedGroups = new Set();
  const rejected = [];

  if (depthUsed >= T.MAX_DEPTH && previouslySelected.length > 0) {
    for (const c of pool) {
      if (c.decision === R.RETAINED_FOR_STABILITY) continue;
      c.decision = R.DEPTH_EXCEEDED;
      rejected.push(c);
    }
    pool = pool.filter((c) => c.decision === R.RETAINED_FOR_STABILITY);
  }

  for (const c of pool) {
    if (selected.length >= budgetCap) {
      c.decision = R.BUDGET_EXCEEDED;
      rejected.push(c);
      continue;
    }
    const group = REDUNDANCY_GROUPS.find((g) => g.members.includes(c.id));
    if (group && selectedGroups.has(group.id) && c.decision !== R.RETAINED_FOR_STABILITY) {
      c.decision = R.REDUNDANT;
      c.exclusions.push(group.id);
      rejected.push(c);
      continue;
    }
    if (selectedFamilies.has(c.family) && c.decision !== R.RETAINED_FOR_STABILITY) {
      // une par famille sauf stabilité
      const rival = selected.find((s) => s.family === c.family);
      if (rival && rival.relevance >= c.relevance) {
        c.decision = R.REDUNDANT;
        c.exclusions.push(`family:${c.family}`);
        rejected.push(c);
        continue;
      }
    }
    if (c.decision === 'candidate') c.decision = R.SELECTED;
    selected.push(c);
    selectedFamilies.add(c.family);
    if (group) selectedGroups.add(group.id);
  }

  const ineligible = traces.filter(
    (t) =>
      t.decision === R.INELIGIBLE ||
      t.decision === R.DISABLED ||
      t.decision === R.ALREADY_ANSWERED ||
      t.decision === R.EXPLICITLY_DISABLED
  );
  const covered = traces.filter((t) => t.decision === R.ALREADY_COVERED);

  return {
    version: 'AF2',
    budget: { cap: budgetCap, used: selected.length },
    needs,
    coverageTags: [...coverage.tags].sort(),
    selected,
    candidates: traces.filter((t) => t.decision === 'candidate' || t.decision === R.SELECTED),
    rejected,
    ineligible,
    covered,
    traces,
    inapplicablePatch,
    exerciseHints: {
      lowExerciseIds: coverage.lowExerciseIds,
      highExerciseIds: coverage.highExerciseIds
    },
    af3Interface: {
      preferenceHook: 'resolvePreference(questionId, ctx) → allow|soft_reduce|hard_block',
      relevanceHook: 'relevanceAdjust(questionId, ctx) → number',
      memoryHook: 'presentationMemory(questionId, ctx)',
      softVsHard:
        'soft_reduce abaisse la pertinence ; hard_block = désactivation explicite non contournable'
    }
  };
}

function buildJustification(need, decision) {
  if (need.id === 'partial_session_status') {
    return 'Question proposée à partir du programme enregistré.';
  }
  if (need.id === 'effort_demand_reason') {
    return 'Tu as évalué l’effort comme élevé.';
  }
  if (need.id === 'adaptation_reason') {
    return 'Tu as indiqué une adaptation de séance.';
  }
  if (need.id === 'technique_limiter_cause') {
    return 'La qualité d’exécution signalée mérite une précision.';
  }
  if (need.id === 'low_energy_reason') {
    return 'Ton énergie initiale était basse.';
  }
  if (need.id === 'main_satisfaction') {
    return 'Combinaison intéressante entre ton état et ta note personnelle.';
  }
  if (need.id === 'main_regret') {
    return 'Écart possible entre ressenti et bilan personnel.';
  }
  const bits = [];
  if (need.evidence?.length) bits.push(need.evidence.join(', '));
  if (decision.triggerStrength === 'strong') bits.push('signal fort');
  return bits.length ? `Proposées d’après : ${bits.join(' · ')}.` : null;
}

/**
 * Adaptateur compat v1 — même forme que selectConditionalQuestions.
 */
export function selectConditionalQuestionsAf2(input = {}) {
  const result = selectFeedbackQuestions({
    ...input,
    budget: Number.isFinite(input.maxPrimary) ? input.maxPrimary : T.BUDGET_DEFAULT
  });
  return {
    candidates: result.traces
      .filter((t) => t.decision === R.SELECTED || t.decision === R.RETAINED_FOR_STABILITY || t.decision === 'candidate')
      .map((t) => ({
        id: t.id,
        promptFr: t.promptFr,
        options: getQuestion(t.id)?.value?.options || [],
        priority: t.relevance,
        trigger: t.trigger,
        justificationFr: t.justificationFr,
        evidence: t.evidence,
        exclusions: t.exclusions,
        limits: t.limits,
        family: t.family
      })),
    selected: result.selected.map((t) => ({
      id: t.id,
      promptFr: t.promptFr,
      options: getQuestion(t.id)?.value?.options || [],
      priority: t.relevance,
      trigger: t.trigger,
      justificationFr: t.justificationFr,
      evidence: t.evidence,
      exclusions: t.exclusions,
      limits: t.limits,
      family: t.family
    })),
    coveredTags: result.coverageTags,
    disabledHistorical: [],
    painDetailSuggested: answeredValue(input.answers || {}, 'pain_presence') === 'yes',
    af2: result
  };
}

export function listSelectableCatalogQuestions() {
  return listQuestions({ enabledOnly: true }).filter(
    (q) => q.tier === 'conditional' || q.tier === 'detailed'
  );
}
