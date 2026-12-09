/**
 * AnalyticalHypothesisPlanner — premier parcours vertical ahp-v1-organization-shift.
 * Formule une question vérifiable, retourne aux faits, accepte ou rejette.
 * Ne publie jamais une hypothèse non vérifiée. Pas de LLM / API payante.
 *
 * Intégré au pipeline via `runAhpDiscoveryPass` → pool P6.
 */

import {
  qualifyAhpOrganizationSignals,
  buildSearchTrace,
  SOLIDITY
} from './comparisonPolicy';

export const AHP_STATUS = 'pipeline_generalized';
export const AHP_SCHEMA = 'momentum.analyticalHypothesisPlanner.v1';
export const AHP_PATH_ID = 'ahp-v1-organization-shift';
export const AHP_METHOD_VERSION = 'v1.2';

/** Verdict analytique (faits) — distinct de la décision éditoriale. */
export const AHP_ANALYTICAL = Object.freeze({
  SUPPORTED: 'supported',
  REFUTED: 'refuted',
  INDETERMINATE: 'indeterminate',
  UNTESTABLE: 'untestable',
  NOT_RUN: 'not_run'
});

/** Décision éditoriale (publication) — distincte du verdict analytique. */
export const AHP_EDITORIAL = Object.freeze({
  NEW_ADMISSIBLE: 'new_admissible',
  EQUIVALENT_EXISTING: 'equivalent_existing',
  COMPLEMENTARY: 'complementary',
  NOT_ADMISSIBLE: 'not_admissible',
  ADMISSIBLE_NOT_PRIORITY: 'admissible_not_priority',
  PUBLISHED: 'published',
  RESERVED: 'reserved'
});

/** Kinds déjà couverts par des détecteurs classiques (pas de double carte). */
const REDUNDANT_DETECTOR_KINDS = new Set([
  'span_volume_vs_frequency',
  'disc_volume_shape',
  'disc_composed_volume_decomp',
  'ahp_organization_shift'
]);

const MAX_QUESTIONS_PER_PASS = 5;

/**
 * Formule la question candidate à partir de co-occurrences observées.
 * @param {{ frequencyDelta?: number|null, volumePerSessionDelta?: number|null, distributionChanged?: boolean, programChanged?: boolean }} signals
 */
export function formulateOrganizationShiftQuestion(signals = {}) {
  const {
    frequencyDelta = null,
    volumePerSessionDelta = null,
    distributionChanged = false,
    programChanged = false
  } = signals;

  const coOccur =
    frequencyDelta != null &&
    volumePerSessionDelta != null &&
    Math.sign(frequencyDelta) !== 0 &&
    Math.sign(volumePerSessionDelta) !== 0 &&
    Math.sign(frequencyDelta) !== Math.sign(volumePerSessionDelta);

  if (!coOccur) {
    return {
      schema: AHP_SCHEMA,
      pathId: AHP_PATH_ID,
      status: 'no_candidate',
      question: null,
      reason: 'cooccurrence_insuffisante',
      publishable: false
    };
  }

  const freqDir = frequencyDelta < 0 ? 'baisse' : 'hausse';
  const volDir = volumePerSessionDelta < 0 ? 'baisse' : 'hausse';
  return {
    schema: AHP_SCHEMA,
    pathId: AHP_PATH_ID,
    status: 'candidate',
    question: {
      id: `${AHP_PATH_ID}:q1`,
      text:
        `La ${freqDir} de fréquence générale et la ${volDir} du contenu moyen par séance ` +
        `reflètent-elles une transformation de l’organisation de l’entraînement` +
        (programChanged ? ' (changement de programme inclus)' : '') +
        (distributionChanged ? ' avec redistribution du travail' : '') +
        ' ?',
      requiredFacts: [
        'session_count_window_A',
        'session_count_window_B',
        'mean_volume_per_session_A',
        'mean_volume_per_session_B',
        'muscle_distribution_A',
        'muscle_distribution_B'
      ],
      comparisonMethod: 'paired_window_delta_with_coverage_gate'
    },
    publishable: false
  };
}

/**
 * Question alternative : volume total stable, mais redistribution entre exercices.
 */
export function formulateStableTotalRedistributionQuestion(signals = {}) {
  const {
    totalVolumeDeltaPct = null,
    distributionChanged = false,
    topShareDeltaPct = null
  } = signals;

  const totalStable =
    totalVolumeDeltaPct != null && Math.abs(Number(totalVolumeDeltaPct)) <= 8;
  const redistributed =
    distributionChanged === true ||
    (topShareDeltaPct != null && Math.abs(Number(topShareDeltaPct)) >= 12);

  if (!totalStable || !redistributed) {
    return {
      schema: AHP_SCHEMA,
      pathId: AHP_PATH_ID,
      status: 'no_candidate',
      question: null,
      reason: 'pas_de_stabilisation_avec_redistribution',
      publishable: false
    };
  }

  return {
    schema: AHP_SCHEMA,
    pathId: AHP_PATH_ID,
    status: 'candidate',
    question: {
      id: `${AHP_PATH_ID}:q2-stable-redistribution`,
      text:
        'La stabilité du volume total masque-t-elle une redistribution importante ' +
        'du travail entre plusieurs exercices ?',
      requiredFacts: [
        'total_reps_A',
        'total_reps_B',
        'exercise_share_A',
        'exercise_share_B'
      ],
      comparisonMethod: 'share_delta_with_stable_total_gate'
    },
    publishable: false
  };
}

/**
 * Vérifie la relation sur des faits fournis (pas d’invention).
 * @param {{ question: object|null, facts?: object }} input
 */
export function verifyOrganizationShiftHypothesis(input = {}) {
  const question = input.question || null;
  const facts = input.facts || {};
  if (!question) {
    return {
      schema: AHP_SCHEMA,
      pathId: AHP_PATH_ID,
      decision: 'rejected',
      reason: 'no_question',
      publishable: false,
      discovery: null,
      analyticalVerdict: AHP_ANALYTICAL.NOT_RUN,
      editorialDecision: AHP_EDITORIAL.NOT_ADMISSIBLE,
      limits: ['aucune question formulée']
    };
  }

  const isRedistributionQ = String(question.id || '').includes('stable-redistribution');
  if (isRedistributionQ) {
    return verifyStableRedistributionHypothesis({ question, facts });
  }

  const freqA = Number(facts.sessionCountA);
  const freqB = Number(facts.sessionCountB);
  const volA = Number(facts.meanVolumePerSessionA);
  const volB = Number(facts.meanVolumePerSessionB);
  const coverageOk = facts.coverageOk === true;
  const redundantWithDetector = facts.redundantWithExistingDetector === true;

  const limits = [];
  if (!Number.isFinite(freqA) || !Number.isFinite(freqB)) {
    limits.push('fréquence_inconnue');
  }
  if (!Number.isFinite(volA) || !Number.isFinite(volB)) {
    limits.push('volume_moyen_inconnu');
  }
  if (!coverageOk) {
    limits.push('couverture_insuffisante');
  }

  if (limits.length) {
    return {
      schema: AHP_SCHEMA,
      pathId: AHP_PATH_ID,
      decision: 'rejected',
      reason: 'faits_insuffisants',
      publishable: false,
      discovery: null,
      analyticalVerdict: AHP_ANALYTICAL.UNTESTABLE,
      editorialDecision: AHP_EDITORIAL.NOT_ADMISSIBLE,
      limits,
      question
    };
  }

  if (redundantWithDetector) {
    return {
      schema: AHP_SCHEMA,
      pathId: AHP_PATH_ID,
      decision: 'rejected',
      reason: 'redondant_detecteur_existant',
      publishable: false,
      discovery: {
        kind: 'ahp_organization_shift',
        verified: true,
        metrics: {
          sessionCountA: freqA,
          sessionCountB: freqB,
          meanVolumePerSessionA: volA,
          meanVolumePerSessionB: volB
        }
      },
      analyticalVerdict: AHP_ANALYTICAL.SUPPORTED,
      editorialDecision: AHP_EDITORIAL.EQUIVALENT_EXISTING,
      limits: ['éviter_double_publication'],
      question
    };
  }

  const freqDelta = freqB - freqA;
  const volDelta = volB - volA;
  const opposite =
    Math.sign(freqDelta) !== 0 &&
    Math.sign(volDelta) !== 0 &&
    Math.sign(freqDelta) !== Math.sign(volDelta);

  if (!opposite) {
    return {
      schema: AHP_SCHEMA,
      pathId: AHP_PATH_ID,
      decision: 'rejected',
      reason: 'relation_non_confirmee',
      publishable: false,
      discovery: null,
      analyticalVerdict: AHP_ANALYTICAL.REFUTED,
      editorialDecision: AHP_EDITORIAL.NOT_ADMISSIBLE,
      limits: ['deltas_non_opposes_sur_faits'],
      question
    };
  }

  // Interprétations concurrentes : programme vs réorganisation spontanée.
  if (facts.concurrentInterpretations === true && facts.programChanged !== true) {
    return {
      schema: AHP_SCHEMA,
      pathId: AHP_PATH_ID,
      decision: 'indeterminate',
      reason: 'interpretations_concurrentes',
      publishable: false,
      discovery: null,
      analyticalVerdict: AHP_ANALYTICAL.INDETERMINATE,
      editorialDecision: AHP_EDITORIAL.RESERVED,
      limits: [
        'changement_programme_non_documente',
        'plusieurs_lectures_possibles'
      ],
      question,
      alternatives: [
        'reorganisation_spontanee_des_seances',
        'adaptation_non_documentee_du_plan'
      ]
    };
  }

  const discovery = {
    kind: 'ahp_organization_shift',
    pathId: AHP_PATH_ID,
    title: 'Transformation de l’organisation des entraînements',
    summary:
      'Fréquence et contenu moyen par séance évoluent en sens opposés sur les fenêtres comparées.',
    metrics: {
      sessionCountA: freqA,
      sessionCountB: freqB,
      meanVolumePerSessionA: volA,
      meanVolumePerSessionB: volB,
      frequencyDelta: freqDelta,
      volumePerSessionDelta: volDelta,
      distributionChanged: Boolean(facts.distributionChanged),
      programChanged: Boolean(facts.programChanged)
    },
    verified: true,
    source: 'AnalyticalHypothesisPlanner'
  };

  return {
    schema: AHP_SCHEMA,
    pathId: AHP_PATH_ID,
    decision: 'accepted',
    reason: 'relation_verifiee_sur_faits',
    publishable: true,
    discovery,
    analyticalVerdict: AHP_ANALYTICAL.SUPPORTED,
    editorialDecision: AHP_EDITORIAL.NEW_ADMISSIBLE,
    limits: [
      'ne_pas_extrapoler_hors_fenetres',
      'pas_de_causalite_programme_sans_preuve'
    ],
    question
  };
}

function verifyStableRedistributionHypothesis({ question, facts }) {
  const totalA = Number(facts.totalRepsA);
  const totalB = Number(facts.totalRepsB);
  const shareDelta = Number(facts.topShareDeltaPct);
  const coverageOk = facts.coverageOk === true;
  const redundantWithDetector = facts.redundantWithExistingDetector === true;
  const limits = [];

  if (!Number.isFinite(totalA) || !Number.isFinite(totalB)) limits.push('total_inconnu');
  if (!Number.isFinite(shareDelta)) limits.push('parts_inconnues');
  if (!coverageOk) limits.push('couverture_insuffisante');

  if (limits.length) {
    return {
      schema: AHP_SCHEMA,
      pathId: AHP_PATH_ID,
      decision: 'rejected',
      reason: 'faits_insuffisants',
      publishable: false,
      discovery: null,
      limits,
      question
    };
  }

  if (redundantWithDetector) {
    return {
      schema: AHP_SCHEMA,
      pathId: AHP_PATH_ID,
      decision: 'rejected',
      reason: 'redondant_detecteur_existant',
      publishable: false,
      discovery: null,
      limits: ['éviter_double_publication'],
      question
    };
  }

  const totalDeltaPct = totalA > 0 ? ((totalB - totalA) / totalA) * 100 : null;
  const totalStable = totalDeltaPct != null && Math.abs(totalDeltaPct) <= 8;
  const redistributed = Math.abs(shareDelta) >= 12;

  if (!totalStable || !redistributed) {
    return {
      schema: AHP_SCHEMA,
      pathId: AHP_PATH_ID,
      decision: 'rejected',
      reason: 'relation_non_confirmee',
      publishable: false,
      discovery: null,
      limits: ['stabilite_ou_redistribution_non_tenue'],
      question
    };
  }

  return {
    schema: AHP_SCHEMA,
    pathId: AHP_PATH_ID,
    decision: 'accepted',
    reason: 'relation_verifiee_sur_faits',
    publishable: true,
    discovery: {
      kind: 'ahp_stable_total_redistribution',
      pathId: AHP_PATH_ID,
      title: 'Redistribution derrière un volume total stable',
      summary:
        'Le volume total reste proche, mais la répartition du travail entre exercices change nettement.',
      metrics: {
        totalRepsA: totalA,
        totalRepsB: totalB,
        totalDeltaPct,
        topShareDeltaPct: shareDelta
      },
      verified: true,
      source: 'AnalyticalHypothesisPlanner'
    },
    limits: ['pas_de_causalite_physiologique', 'ne_pas_extrapoler_hors_fenetres'],
    question
  };
}

/**
 * Parcours vertical complet : formuler → vérifier → publier seulement si accepté.
 */
export function runOrganizationShiftVertical(signals = {}, facts = {}) {
  const formulated = formulateOrganizationShiftQuestion(signals);
  if (formulated.status !== 'candidate') {
    return {
      ...formulated,
      decision: 'no_run',
      publishable: false,
      discovery: null
    };
  }
  return verifyOrganizationShiftHypothesis({
    question: formulated.question,
    facts
  });
}

/**
 * Entrée de registre d’investigation (spec §3.3).
 */
/**
 * Mappe l’ancien `decision` vers verdict analytique + décision éditoriale.
 * Une hypothèse démontrée mais redondante reste analytically supported.
 */
export function splitAnalyticalAndEditorial({
  decision = null,
  reason = null,
  publishable = false,
  redundant = false
} = {}) {
  let analyticalVerdict = AHP_ANALYTICAL.NOT_RUN;
  if (decision === 'accepted' || (publishable && !redundant)) {
    analyticalVerdict = AHP_ANALYTICAL.SUPPORTED;
  } else if (decision === 'indeterminate') {
    analyticalVerdict = AHP_ANALYTICAL.INDETERMINATE;
  } else if (reason === 'faits_insuffisants' || reason === 'couverture_insuffisante') {
    analyticalVerdict = AHP_ANALYTICAL.UNTESTABLE;
  } else if (reason === 'relation_non_confirmee' || decision === 'rejected') {
    analyticalVerdict =
      reason === 'redondant_detecteur_existant'
        ? AHP_ANALYTICAL.SUPPORTED
        : decision === 'no_run'
          ? AHP_ANALYTICAL.NOT_RUN
          : reason === 'faits_insuffisants'
            ? AHP_ANALYTICAL.UNTESTABLE
            : AHP_ANALYTICAL.REFUTED;
  } else if (decision === 'no_run') {
    analyticalVerdict = AHP_ANALYTICAL.NOT_RUN;
  }

  if (reason === 'redondant_detecteur_existant') {
    analyticalVerdict = AHP_ANALYTICAL.SUPPORTED;
  }

  let editorialDecision = AHP_EDITORIAL.NOT_ADMISSIBLE;
  if (reason === 'redondant_detecteur_existant') {
    editorialDecision = AHP_EDITORIAL.EQUIVALENT_EXISTING;
  } else if (publishable) {
    editorialDecision = AHP_EDITORIAL.NEW_ADMISSIBLE;
  } else if (analyticalVerdict === AHP_ANALYTICAL.INDETERMINATE) {
    editorialDecision = AHP_EDITORIAL.RESERVED;
  } else if (analyticalVerdict === AHP_ANALYTICAL.UNTESTABLE) {
    editorialDecision = AHP_EDITORIAL.NOT_ADMISSIBLE;
  } else if (analyticalVerdict === AHP_ANALYTICAL.SUPPORTED && !publishable) {
    editorialDecision = AHP_EDITORIAL.EQUIVALENT_EXISTING;
  }

  return { analyticalVerdict, editorialDecision };
}

export function buildInvestigationRecord({
  hypothesisId,
  question = null,
  triggerPhenomena = [],
  sources = [],
  metrics = {},
  comparators = [],
  samples = {},
  testResult = null,
  analyticalVerdict = null,
  editorialDecision = null,
  supporting = [],
  contradicting = [],
  rejectReason = null,
  solidity = null,
  computeCostMs = null,
  discoveryId = null,
  invalidationDeps = [],
  comparisonEvaluation = null,
  searchTrace = null,
  concurrentMechanisms = [],
  resourceSkipped = false
} = {}) {
  const split =
    analyticalVerdict && editorialDecision
      ? { analyticalVerdict, editorialDecision }
      : splitAnalyticalAndEditorial({
          decision: testResult,
          reason: rejectReason,
          publishable: editorialDecision === AHP_EDITORIAL.NEW_ADMISSIBLE,
          redundant: rejectReason === 'redondant_detecteur_existant'
        });
  return {
    schema: 'momentum.ahpInvestigation.v2',
    hypothesisId: hypothesisId || `${AHP_PATH_ID}:anon`,
    methodVersion: AHP_METHOD_VERSION,
    question: question?.text || question || null,
    questionId: question?.id || null,
    triggerPhenomena,
    sources,
    metrics,
    comparators,
    samples,
    testResult,
    analyticalVerdict: split.analyticalVerdict,
    editorialDecision: split.editorialDecision,
    supporting,
    contradicting,
    rejectReason,
    solidity,
    computeCostMs,
    discoveryId,
    invalidationDeps,
    comparisonEvaluation,
    searchTrace,
    concurrentMechanisms,
    resourceSkipped: Boolean(resourceSkipped)
  };
}

function topExerciseShare(measure) {
  const total = Number(measure?.totalReps) || 0;
  const exercises = Array.isArray(measure?.exercises) ? measure.exercises : [];
  if (!(total > 0) || !exercises.length) return null;
  const top = exercises.reduce(
    (best, e) => ((Number(e.reps) || 0) > (Number(best?.reps) || 0) ? e : best),
    exercises[0]
  );
  return {
    id: top?.id ?? null,
    sharePct: Math.round(((Number(top?.reps) || 0) / total) * 1000) / 10
  };
}

function distributionChangedBetween(cur, prev) {
  const a = topExerciseShare(prev);
  const b = topExerciseShare(cur);
  if (!a || !b) return { changed: false, topShareDeltaPct: null };
  if (String(a.id) !== String(b.id)) {
    return { changed: true, topShareDeltaPct: Math.abs((b.sharePct || 0) - (a.sharePct || 0)) };
  }
  const delta = (b.sharePct || 0) - (a.sharePct || 0);
  return {
    changed: Math.abs(delta) >= 12,
    topShareDeltaPct: delta
  };
}

/**
 * Extrait les signaux fenêtres courante vs précédente de même durée.
 */
export function extractOrganizationShiftSignals(comparisons = {}, discoveries = [], opts = {}) {
  const cur = comparisons.period || {};
  const prev = comparisons.prevSameLength || {};
  const sessionCountB = Number(cur.trainingDays);
  const sessionCountA = Number(prev.trainingDays);
  const volB = Number(cur.repsPerSession);
  const volA = Number(prev.repsPerSession);
  const totalB = Number(cur.totalReps);
  const totalA = Number(prev.totalReps);

  const frequencyDelta =
    Number.isFinite(sessionCountA) && Number.isFinite(sessionCountB)
      ? sessionCountB - sessionCountA
      : null;
  const volumePerSessionDelta =
    Number.isFinite(volA) && Number.isFinite(volB) ? volB - volA : null;
  const totalVolumeDeltaPct =
    Number.isFinite(totalA) && totalA > 0 && Number.isFinite(totalB)
      ? ((totalB - totalA) / totalA) * 100
      : null;

  const dist = distributionChangedBetween(cur, prev);
  const redundantWithExistingDetector = (discoveries || []).some((d) => {
    const kind = String(d?.kind || '');
    if (REDUNDANT_DETECTOR_KINDS.has(kind)) return true;
    const findings = d?.metrics?.findings || d?.findings || [];
    return (findings || []).some((f) => /^volume_change:from_/.test(String(f || '')));
  });

  const coverageOk =
    Number.isFinite(sessionCountA) &&
    Number.isFinite(sessionCountB) &&
    sessionCountA >= 2 &&
    sessionCountB >= 2 &&
    Number.isFinite(volA) &&
    Number.isFinite(volB);

  return {
    frequencyDelta,
    volumePerSessionDelta,
    distributionChanged: dist.changed,
    topShareDeltaPct: dist.topShareDeltaPct,
    totalVolumeDeltaPct,
    programChanged: Boolean(opts.programChanged),
    concurrentInterpretations: Boolean(opts.concurrentInterpretations),
    facts: {
      sessionCountA,
      sessionCountB,
      meanVolumePerSessionA: volA,
      meanVolumePerSessionB: volB,
      totalRepsA: totalA,
      totalRepsB: totalB,
      topShareDeltaPct: dist.topShareDeltaPct,
      coverageOk,
      redundantWithExistingDetector,
      distributionChanged: dist.changed,
      programChanged: Boolean(opts.programChanged),
      concurrentInterpretations: Boolean(opts.concurrentInterpretations)
    }
  };
}

/**
 * Compose des questions candidates à partir des phénomènes P6 réellement détectés
 * + signaux de fenêtres (pas seulement 2 if hardcodés).
 */
export function composeCandidateQuestions({
  discoveries = [],
  signals = {},
  policyGates = null,
  opts = {}
} = {}) {
  const gates =
    policyGates ||
    qualifyAhpOrganizationSignals({
      ...(signals.facts || {}),
      ...signals,
      meanVolumePerSessionA:
        signals.meanVolumePerSessionA ?? signals.facts?.meanVolumePerSessionA,
      meanVolumePerSessionB:
        signals.meanVolumePerSessionB ?? signals.facts?.meanVolumePerSessionB,
      sessionCountA: signals.sessionCountA ?? signals.facts?.sessionCountA,
      sessionCountB: signals.sessionCountB ?? signals.facts?.sessionCountB
    });
  const candidates = [];
  const kinds = new Set((discoveries || []).map((d) => String(d?.kind || '')));

  const hasVolumeShape =
    kinds.has('span_volume_vs_frequency') ||
    kinds.has('disc_volume_shape') ||
    kinds.has('disc_composed_volume_decomp');
  const hasReturn =
    [...kinds].some((k) => /return|reprise|interrupt|quiet|gap/i.test(k)) ||
    Boolean(opts.resumeObserved);
  const hasFormat =
    [...kinds].some((k) => /format|consolidation|resistance|series/i.test(k)) ||
    Boolean(opts.formatShiftFacts);
  const hasResistance = Boolean(opts.resistanceFacts?.rises?.length);

  if (gates.organizationShiftCandidate) {
    candidates.push({
      family: 'organization_shift',
      priority: 10,
      formulate: () => formulateOrganizationShiftQuestion(signals),
      factsBuilder: () => ({
        ...signals.facts,
        redundantWithExistingDetector: hasVolumeShape || signals.facts?.redundantWithExistingDetector
      })
    });
  }

  if (gates.totalStable && gates.redistribution) {
    candidates.push({
      family: 'stable_redistribution',
      priority: 9,
      formulate: () => formulateStableTotalRedistributionQuestion(signals),
      factsBuilder: () => ({
        ...signals.facts,
        redundantWithExistingDetector: (discoveries || []).some(
          (d) =>
            String(d?.kind || '') === 'ahp_stable_total_redistribution' ||
            String(d?.kind || '').includes('redistribution') ||
            String(d?.kind || '').includes('relative_concentration')
        )
      })
    });
  }

  if (hasFormat || opts.formatShiftFacts) {
    candidates.push({
      family: 'format_redistribution',
      priority: 8,
      formulate: () => formulateFormatRedistributionQuestion(opts.formatShiftFacts || {}),
      factsBuilder: () => opts.formatShiftFacts || {}
    });
  }

  // Résistance ↑ à format (séries×reps) constant — indépendant du volume total.
  if (hasResistance) {
    candidates.push({
      family: 'resistance_same_format',
      priority: 8,
      formulate: () => formulateResistanceSameFormatQuestion(opts.resistanceFacts || {}),
      factsBuilder: () => opts.resistanceFacts || {}
    });
  }

  if (hasReturn || opts.resumeFacts) {
    candidates.push({
      family: 'interruption_resume',
      priority: 8,
      formulate: () => formulateInterruptionResumeQuestion(opts.resumeFacts || {}),
      factsBuilder: () => opts.resumeFacts || {}
    });
  }

  // Hausse de volume → mécanismes concurrents (exploration bornée)
  const totalUp =
    Number.isFinite(signals.totalVolumeDeltaPct) && signals.totalVolumeDeltaPct >= 12;
  if (totalUp) {
    candidates.push({
      family: 'volume_rise_mechanisms',
      priority: 7,
      formulate: () => ({
        schema: AHP_SCHEMA,
        pathId: AHP_PATH_ID,
        status: 'candidate',
        question: {
          id: `${AHP_PATH_ID}:q-volume-mechanisms`,
          text:
            'La hausse du volume total s’explique-t-elle surtout par davantage de journées actives, ' +
            'par un contenu moyen plus dense, ou les deux sans dominante claire ?',
          requiredFacts: ['session_count_A', 'session_count_B', 'mean_volume_A', 'mean_volume_B'],
          comparisonMethod: 'concurrent_mechanism_arbitration'
        },
        publishable: false
      }),
      factsBuilder: () => signals.facts
    });
  }

  // Ne pas trancher ici : le budget et resourceSkipped sont gérés dans runAhpDiscoveryPass.
  // Un slice silencieux excluait resistance/format sans trace (Livraison 1B).
  return candidates.sort((a, b) => b.priority - a.priority);
}

export function formulateFormatRedistributionQuestion(facts = {}) {
  const repsA = Number(facts.meanRepsA);
  const repsB = Number(facts.meanRepsB);
  const setsA = Number(facts.meanSetsA);
  const setsB = Number(facts.meanSetsB);
  const modalityOk = facts.modalityCompatible === true;
  if (!modalityOk || !Number.isFinite(repsA) || !Number.isFinite(repsB)) {
    return {
      schema: AHP_SCHEMA,
      pathId: 'ahp-v1-format-redistribution',
      status: 'no_candidate',
      question: null,
      reason: 'modalite_ou_reps_insuffisantes',
      publishable: false
    };
  }
  const repsMoved = Math.abs(repsB - repsA) / Math.max(1, Math.abs(repsA)) >= 0.15;
  const setsMoved =
    Number.isFinite(setsA) && Number.isFinite(setsB) && Math.abs(setsB - setsA) >= 1;
  if (!repsMoved && !setsMoved) {
    return {
      schema: AHP_SCHEMA,
      pathId: 'ahp-v1-format-redistribution',
      status: 'no_candidate',
      question: null,
      reason: 'pas_de_decalage_format',
      publishable: false
    };
  }
  return {
    schema: AHP_SCHEMA,
    pathId: 'ahp-v1-format-redistribution',
    status: 'candidate',
    question: {
      id: 'ahp-v1-format-redistribution:q1',
      text:
        'Le changement observé correspond-il à une redistribution du format de travail ' +
        'plutôt qu’à une simple baisse du volume enregistré ?',
      requiredFacts: ['mean_reps_A', 'mean_reps_B', 'mean_sets_A', 'mean_sets_B', 'modality'],
      comparisonMethod: 'format_vs_volume_gate'
    },
    publishable: false
  };
}

export function verifyFormatRedistributionHypothesis({ question, facts = {} } = {}) {
  if (!question) {
    return {
      decision: 'rejected',
      reason: 'no_question',
      publishable: false,
      discovery: null,
      analyticalVerdict: AHP_ANALYTICAL.NOT_RUN,
      editorialDecision: AHP_EDITORIAL.NOT_ADMISSIBLE
    };
  }
  if (facts.coverageOk !== true || facts.modalityCompatible !== true) {
    return {
      decision: 'rejected',
      reason: 'faits_insuffisants',
      publishable: false,
      discovery: null,
      analyticalVerdict: AHP_ANALYTICAL.UNTESTABLE,
      editorialDecision: AHP_EDITORIAL.NOT_ADMISSIBLE,
      question,
      limits: ['modalite_ou_couverture']
    };
  }
  if (facts.redundantWithExistingDetector === true) {
    return {
      decision: 'rejected',
      reason: 'redondant_detecteur_existant',
      publishable: false,
      discovery: {
        kind: 'ahp_format_redistribution',
        verified: true,
        metrics: facts
      },
      analyticalVerdict: AHP_ANALYTICAL.SUPPORTED,
      editorialDecision: AHP_EDITORIAL.EQUIVALENT_EXISTING,
      question
    };
  }
  const repsA = Number(facts.meanRepsA);
  const repsB = Number(facts.meanRepsB);
  const totalA = Number(facts.totalRepsA);
  const totalB = Number(facts.totalRepsB);
  const totalStable =
    Number.isFinite(totalA) && totalA > 0 && Number.isFinite(totalB)
      ? Math.abs((totalB - totalA) / totalA) <= 0.12
      : false;
  const formatMoved = Math.abs(repsB - repsA) / Math.max(1, Math.abs(repsA)) >= 0.15;
  if (!formatMoved) {
    return {
      decision: 'rejected',
      reason: 'relation_non_confirmee',
      publishable: false,
      discovery: null,
      analyticalVerdict: AHP_ANALYTICAL.REFUTED,
      editorialDecision: AHP_EDITORIAL.NOT_ADMISSIBLE,
      question
    };
  }
  return {
    decision: 'accepted',
    reason: 'relation_verifiee_sur_faits',
    publishable: true,
    analyticalVerdict: AHP_ANALYTICAL.SUPPORTED,
    editorialDecision: AHP_EDITORIAL.NEW_ADMISSIBLE,
    discovery: {
      kind: 'ahp_format_redistribution',
      pathId: 'ahp-v1-format-redistribution',
      title: 'Redistribution du format de travail',
      summary:
        totalStable
          ? 'Le volume total reste proche, mais le format (reps / séries) se réorganise.'
          : 'Le format de travail se réorganise au-delà d’une simple variation de volume.',
      metrics: {
        meanRepsA: repsA,
        meanRepsB: repsB,
        meanSetsA: facts.meanSetsA,
        meanSetsB: facts.meanSetsB,
        totalRepsA: totalA,
        totalRepsB: totalB,
        totalStable
      },
      verified: true,
      source: 'AnalyticalHypothesisPlanner'
    },
    limits: ['pas_de_causalite_physiologique', 'modalite_comparable_requise'],
    question
  };
}

export function formulateInterruptionResumeQuestion(facts = {}) {
  const quietDays = Number(facts.quietDays);
  if (!(quietDays >= 14) || !facts.exerciseId) {
    return {
      schema: AHP_SCHEMA,
      pathId: 'ahp-v1-interruption-resume',
      status: 'no_candidate',
      question: null,
      reason: 'interruption_non_documentee',
      publishable: false
    };
  }
  return {
    schema: AHP_SCHEMA,
    pathId: 'ahp-v1-interruption-resume',
    status: 'candidate',
    question: {
      id: 'ahp-v1-interruption-resume:q1',
      text:
        'L’exercice retrouve-t-il seulement son ancien volume, ou retrouve-t-il aussi son format habituel ?',
      requiredFacts: ['volume_before', 'volume_after', 'format_before', 'format_after', 'quiet_days'],
      comparisonMethod: 'pre_post_quiet_format_match'
    },
    publishable: false
  };
}

export function verifyInterruptionResumeHypothesis({ question, facts = {} } = {}) {
  if (!question) {
    return {
      decision: 'rejected',
      reason: 'no_question',
      publishable: false,
      discovery: null,
      analyticalVerdict: AHP_ANALYTICAL.NOT_RUN,
      editorialDecision: AHP_EDITORIAL.NOT_ADMISSIBLE
    };
  }
  if (facts.coverageOk !== true || !(Number(facts.quietDays) >= 14)) {
    return {
      decision: 'rejected',
      reason: 'faits_insuffisants',
      publishable: false,
      discovery: null,
      analyticalVerdict: AHP_ANALYTICAL.UNTESTABLE,
      editorialDecision: AHP_EDITORIAL.NOT_ADMISSIBLE,
      question
    };
  }
  const volBefore = Number(facts.volumeBefore);
  const volAfter = Number(facts.volumeAfter);
  const formatMatch = facts.formatMatch === true;
  const volumeRecovered =
    Number.isFinite(volBefore) &&
    Number.isFinite(volAfter) &&
    volBefore > 0 &&
    Math.abs(volAfter - volBefore) / volBefore <= 0.2;

  if (!volumeRecovered && !formatMatch) {
    return {
      decision: 'rejected',
      reason: 'relation_non_confirmee',
      publishable: false,
      discovery: null,
      analyticalVerdict: AHP_ANALYTICAL.REFUTED,
      editorialDecision: AHP_EDITORIAL.NOT_ADMISSIBLE,
      question
    };
  }

  if (volumeRecovered && !formatMatch && facts.formatKnown === true) {
    return {
      decision: 'accepted',
      reason: 'relation_verifiee_sur_faits',
      publishable: true,
      analyticalVerdict: AHP_ANALYTICAL.SUPPORTED,
      editorialDecision: AHP_EDITORIAL.NEW_ADMISSIBLE,
      discovery: {
        kind: 'ahp_resume_volume_not_format',
        pathId: 'ahp-v1-interruption-resume',
        title: 'Reprise : volume retrouvé, format différent',
        summary:
          'Après interruption, le volume se rapproche de l’ancien niveau, mais le format habituel n’est pas rétabli.',
        metrics: {
          quietDays: facts.quietDays,
          volumeBefore: volBefore,
          volumeAfter: volAfter,
          formatMatch: false,
          exerciseId: facts.exerciseId
        },
        verified: true,
        source: 'AnalyticalHypothesisPlanner'
      },
      limits: ['pas_d_inference_blessure_ou_motivation'],
      question
    };
  }

  if (volumeRecovered && formatMatch) {
    return {
      decision: 'accepted',
      reason: 'relation_verifiee_sur_faits',
      publishable: facts.redundantWithExistingDetector !== true,
      analyticalVerdict: AHP_ANALYTICAL.SUPPORTED,
      editorialDecision:
        facts.redundantWithExistingDetector === true
          ? AHP_EDITORIAL.EQUIVALENT_EXISTING
          : AHP_EDITORIAL.NEW_ADMISSIBLE,
      discovery: {
        kind: 'ahp_resume_full_return',
        pathId: 'ahp-v1-interruption-resume',
        title: 'Reprise : volume et format rétablis',
        summary:
          'Après interruption documentée, l’exercice retrouve à la fois un volume et un format proches de la référence antérieure.',
        metrics: {
          quietDays: facts.quietDays,
          volumeBefore: volBefore,
          volumeAfter: volAfter,
          formatMatch: true,
          exerciseId: facts.exerciseId
        },
        verified: true,
        source: 'AnalyticalHypothesisPlanner'
      },
      limits: ['reference_anterieure_bornee'],
      question
    };
  }

  return {
    decision: 'indeterminate',
    reason: 'interpretations_concurrentes',
    publishable: false,
    analyticalVerdict: AHP_ANALYTICAL.INDETERMINATE,
    editorialDecision: AHP_EDITORIAL.RESERVED,
    discovery: null,
    question,
    alternatives: ['reprise_partielle', 'nouveau_format_volontaire_non_documente']
  };
}

export function verifyVolumeRiseMechanisms({ question, facts = {} } = {}) {
  if (!question) {
    return {
      decision: 'rejected',
      reason: 'no_question',
      publishable: false,
      discovery: null,
      analyticalVerdict: AHP_ANALYTICAL.NOT_RUN,
      editorialDecision: AHP_EDITORIAL.NOT_ADMISSIBLE
    };
  }
  if (facts.coverageOk !== true) {
    return {
      decision: 'rejected',
      reason: 'faits_insuffisants',
      publishable: false,
      discovery: null,
      analyticalVerdict: AHP_ANALYTICAL.UNTESTABLE,
      editorialDecision: AHP_EDITORIAL.NOT_ADMISSIBLE,
      question
    };
  }
  const freqDelta = Number(facts.sessionCountB) - Number(facts.sessionCountA);
  const volDelta =
    Number(facts.meanVolumePerSessionB) - Number(facts.meanVolumePerSessionA);
  const mechanisms = [];
  if (freqDelta >= 2) mechanisms.push({ id: 'more_active_days', status: 'supported' });
  else if (freqDelta <= -2) mechanisms.push({ id: 'fewer_active_days', status: 'rejected' });
  else mechanisms.push({ id: 'more_active_days', status: 'unsupported' });

  if (volDelta > 0 && facts.meanVolumePerSessionA > 0) {
    const rel = (volDelta / facts.meanVolumePerSessionA) * 100;
    mechanisms.push({
      id: 'denser_sessions',
      status: rel >= 15 ? 'supported' : rel <= 8 ? 'unsupported' : 'weak'
    });
  } else {
    mechanisms.push({ id: 'denser_sessions', status: 'unsupported' });
  }

  const supported = mechanisms.filter((m) => m.status === 'supported');
  if (supported.length === 0) {
    return {
      decision: 'rejected',
      reason: 'relation_non_confirmee',
      publishable: false,
      discovery: null,
      analyticalVerdict: AHP_ANALYTICAL.REFUTED,
      editorialDecision: AHP_EDITORIAL.NOT_ADMISSIBLE,
      concurrentMechanisms: mechanisms,
      question
    };
  }
  if (supported.length >= 2) {
    return {
      decision: 'indeterminate',
      reason: 'interpretations_concurrentes',
      publishable: false,
      discovery: null,
      analyticalVerdict: AHP_ANALYTICAL.INDETERMINATE,
      editorialDecision: AHP_EDITORIAL.RESERVED,
      concurrentMechanisms: mechanisms,
      question,
      limits: ['plusieurs_leviers_sans_dominante']
    };
  }
  if (facts.redundantWithExistingDetector === true) {
    return {
      decision: 'rejected',
      reason: 'redondant_detecteur_existant',
      publishable: false,
      discovery: { kind: 'ahp_volume_rise_mechanism', verified: true, metrics: { mechanisms } },
      analyticalVerdict: AHP_ANALYTICAL.SUPPORTED,
      editorialDecision: AHP_EDITORIAL.EQUIVALENT_EXISTING,
      concurrentMechanisms: mechanisms,
      question
    };
  }
  const dominant = supported[0].id;
  return {
    decision: 'accepted',
    reason: 'relation_verifiee_sur_faits',
    publishable: true,
    analyticalVerdict: AHP_ANALYTICAL.SUPPORTED,
    editorialDecision: AHP_EDITORIAL.NEW_ADMISSIBLE,
    concurrentMechanisms: mechanisms,
    discovery: {
      kind: 'ahp_volume_rise_mechanism',
      pathId: AHP_PATH_ID,
      title:
        dominant === 'more_active_days'
          ? 'Hausse de volume surtout via davantage de journées'
          : 'Hausse de volume surtout via des séances plus denses',
      summary:
        'Plusieurs mécanismes ont été examinés ; un seul est soutenu assez nettement pour être retenu.',
      metrics: {
        dominantMechanism: dominant,
        mechanisms,
        sessionCountA: facts.sessionCountA,
        sessionCountB: facts.sessionCountB,
        meanVolumePerSessionA: facts.meanVolumePerSessionA,
        meanVolumePerSessionB: facts.meanVolumePerSessionB
      },
      verified: true,
      source: 'AnalyticalHypothesisPlanner'
    },
    limits: ['pas_de_causalite_programme_sans_preuve'],
    question
  };
}

function verifyByFamily(family, formulated, facts) {
  if (family === 'format_redistribution') {
    return verifyFormatRedistributionHypothesis({ question: formulated.question, facts });
  }
  if (family === 'resistance_same_format') {
    return verifyResistanceSameFormatHypothesis({ question: formulated.question, facts });
  }
  if (family === 'interruption_resume') {
    return verifyInterruptionResumeHypothesis({ question: formulated.question, facts });
  }
  if (family === 'volume_rise_mechanisms') {
    return verifyVolumeRiseMechanisms({ question: formulated.question, facts });
  }
  return verifyOrganizationShiftHypothesis({ question: formulated.question, facts });
}

export function formulateResistanceSameFormatQuestion(facts = {}) {
  const rises = Array.isArray(facts.rises) ? facts.rises : [];
  if (!rises.length) {
    return {
      schema: AHP_SCHEMA,
      pathId: 'ahp-v1-resistance-same-format',
      status: 'no_candidate',
      question: null,
      reason: 'aucune_progression_resistance_comparable',
      publishable: false
    };
  }
  const lead = rises[0];
  return {
    schema: AHP_SCHEMA,
    pathId: 'ahp-v1-resistance-same-format',
    status: 'candidate',
    question: {
      id: 'ahp-v1-resistance-same-format:q1',
      text:
        `La charge enregistrée de ${lead.name || 'cet exercice'} augmente-t-elle ` +
        `alors que le format séries×répétitions reste comparable ?`,
      requiredFacts: ['resistance_rise', 'same_format', 'trusted_sets'],
      comparisonMethod: 'resistance_at_constant_format'
    },
    publishable: false
  };
}

export function verifyResistanceSameFormatHypothesis({ question, facts = {} } = {}) {
  if (!question) {
    return {
      decision: 'rejected',
      reason: 'no_question',
      publishable: false,
      discovery: null,
      analyticalVerdict: AHP_ANALYTICAL.NOT_RUN,
      editorialDecision: AHP_EDITORIAL.NOT_ADMISSIBLE
    };
  }
  const rises = Array.isArray(facts.rises) ? facts.rises : [];
  if (!rises.length || facts.coverageOk !== true) {
    return {
      decision: 'rejected',
      reason: 'faits_insuffisants',
      publishable: false,
      discovery: null,
      analyticalVerdict: AHP_ANALYTICAL.UNTESTABLE,
      editorialDecision: AHP_EDITORIAL.NOT_ADMISSIBLE,
      question,
      limits: ['resistance_ou_couverture']
    };
  }
  if (facts.redundantWithExistingDetector === true) {
    return {
      decision: 'rejected',
      reason: 'redondant_detecteur_existant',
      publishable: false,
      discovery: { kind: 'ahp_resistance_same_format', verified: true, metrics: facts },
      analyticalVerdict: AHP_ANALYTICAL.SUPPORTED,
      editorialDecision: AHP_EDITORIAL.EQUIVALENT_EXISTING,
      question
    };
  }
  const lead = rises[0];
  const loadUnit = lead.unit || 'kg';
  const repsPerSet =
    lead.repsPerSet != null
      ? Math.round(lead.repsPerSet)
      : lead.setCount
        ? Math.round(Number(lead.reps) / Number(lead.setCount))
        : null;
  const formatLabel =
    lead.setCount != null && repsPerSet != null ? `${lead.setCount}×${repsPerSet}` : null;
  // Ne pas spread `lead` brut : `reps`/`setCount`/`delta` sans unité biaisent AnalyticalClaim
  // (delta kg → unit reps, progressionDimension → set_count).
  const resistanceMetrics = {
    exerciseId: lead.exerciseId,
    name: lead.name,
    exerciseName: lead.name,
    loadKg: lead.toValue,
    weightKg: lead.toValue,
    loadBefore: lead.fromValue,
    loadAfter: lead.toValue,
    fromValue: lead.fromValue,
    toValue: lead.toValue,
    delta: lead.delta,
    deltaUnit: loadUnit,
    unit: loadUnit,
    mode: lead.mode || null,
    progressionDimension: 'load',
    formatSetCount: lead.setCount,
    formatTotalReps: lead.reps,
    repsPerSet,
    formatLabel,
    fromDate: lead.fromDate,
    toDate: lead.toDate,
    dates: [lead.fromDate, lead.toDate].filter(Boolean),
    sourceDates: [lead.fromDate, lead.toDate].filter(Boolean),
    rises: rises.slice(0, 5),
    sportKnowledgeRefs: facts.sportKnowledgeRefs || [
      { id: 'sk.load_increase_comparable_format', version: '1' }
    ],
    observedValues: [
      { id: 'loadBefore', value: lead.fromValue, unit: loadUnit },
      { id: 'loadAfter', value: lead.toValue, unit: loadUnit },
      { id: 'delta', value: lead.delta, unit: loadUnit },
      ...(lead.setCount != null
        ? [{ id: 'formatSetCount', value: lead.setCount, unit: 'sets' }]
        : []),
      ...(lead.reps != null
        ? [{ id: 'formatTotalReps', value: lead.reps, unit: 'reps' }]
        : [])
    ]
  };
  return {
    decision: 'accepted',
    reason: 'relation_verifiee_sur_faits',
    publishable: true,
    analyticalVerdict: AHP_ANALYTICAL.SUPPORTED,
    editorialDecision: AHP_EDITORIAL.NEW_ADMISSIBLE,
    discovery: {
      kind: 'ahp_resistance_same_format',
      pathId: 'ahp-v1-resistance-same-format',
      title: `${lead.name || 'Exercice'} : charge en hausse à format comparable`,
      summary:
        `Sur un format documenté comparable (${formatLabel || 'séries×reps'}), ` +
        `la charge passe de ${lead.fromValue} à ${lead.toValue} ${loadUnit} ` +
        `(${lead.fromDate} → ${lead.toDate}). Le total de répétitions peut rester stable : ` +
        `l’information porte sur la résistance, pas sur une stagnation du volume. ` +
        `Ce n’est pas une preuve d’augmentation de force maximale ni d’hypertrophie.`,
      metrics: resistanceMetrics,
      verified: true,
      source: 'AnalyticalHypothesisPlanner'
    },
    limits: ['pas_de_force_max_ni_hypertrophie_inferées'],
    question
  };
}

function cardFromAcceptedDiscovery(accepted, voiceNature = 'trend') {
  if (!accepted?.discovery) return null;
  const d = accepted.discovery;
  const m = d.metrics || {};
  const kind = d.kind || 'ahp_organization_shift';
  let body = d.summary || '';
  if (kind === 'ahp_stable_total_redistribution') {
    body =
      `Le volume total reste proche (${Math.round(m.totalRepsA)} → ${Math.round(m.totalRepsB)} reps), ` +
      `mais la part du travail principal se déplace nettement ` +
      `(Δ part ≈ ${m.topShareDeltaPct > 0 ? '+' : ''}${Math.round(m.topShareDeltaPct * 10) / 10} pts). ` +
      `Ce n’est pas une simple hausse ou baisse de volume : c’est une réorganisation du contenu.`;
  } else if (kind === 'ahp_organization_shift') {
    body =
      `Les journées actives passent de ${m.sessionCountA} à ${m.sessionCountB}, ` +
      `tandis que le volume moyen par séance passe d’environ ${Math.round(m.meanVolumePerSessionA)} ` +
      `à ${Math.round(m.meanVolumePerSessionB)} reps. ` +
      `Les deux leviers bougent en sens opposés : l’organisation de l’entraînement change, ` +
      `sans conclure à une cause physiologique.`;
  } else if (kind === 'ahp_format_redistribution') {
    body =
      `Le format de travail évolue (≈${Math.round(m.meanRepsA)} → ≈${Math.round(m.meanRepsB)} reps moyennes)` +
      (m.totalStable ? ' alors que le volume total reste proche.' : '.') +
      ' Ce n’est pas présenté comme une adaptation physiologique.';
  } else if (kind === 'ahp_resistance_same_format') {
    body = d.summary;
  } else if (kind === 'ahp_resume_volume_not_format' || kind === 'ahp_resume_full_return') {
    body = d.summary;
  } else if (kind === 'ahp_volume_rise_mechanism') {
    body = d.summary;
  }

  return {
    kind,
    nature: voiceNature,
    family: 'organization',
    title: d.title,
    body,
    evidence: `ahp:${d.pathId || AHP_PATH_ID}|${accepted.reason}`,
    weights: { novelty: 72, clarity: 70, actionability: 55 },
    metrics: {
      ...(m || {}),
      informativeValue: 78,
      contentClass: 'mechanism',
      producer: 'AnalyticalHypothesisPlanner',
      ahp: {
        pathId: d.pathId || AHP_PATH_ID,
        methodVersion: AHP_METHOD_VERSION,
        analyticalVerdict: accepted.analyticalVerdict || AHP_ANALYTICAL.SUPPORTED,
        editorialDecision: accepted.editorialDecision || AHP_EDITORIAL.NEW_ADMISSIBLE,
        decision: accepted.decision,
        questionId: accepted.question?.id || null,
        question: accepted.question?.text || null,
        limits: accepted.limits || [],
        concurrentMechanisms: accepted.concurrentMechanisms || []
      },
      conclusionKey: `ahp|${kind}|${accepted.question?.id || 'q'}|${m.sessionCountA ?? m.volumeBefore ?? 'x'}`
    },
    phenomenonId: `ahp:${d.pathId || AHP_PATH_ID}:${kind}`,
    lineage: {
      producer: 'AnalyticalHypothesisPlanner',
      pathId: d.pathId || AHP_PATH_ID
    }
  };
}

/**
 * Passe pipeline généralisée : compose des questions depuis phénomènes + signaux,
 * vérifie via politiques, sépare verdict analytique / décision éditoriale.
 */
export function runAhpDiscoveryPass({
  comparisons = null,
  discoveries = [],
  programChanged = false,
  concurrentInterpretations = false,
  voiceNature = 'trend',
  formatShiftFacts = null,
  resistanceFacts = null,
  resumeFacts = null,
  resumeObserved = false,
  maxQuestions = MAX_QUESTIONS_PER_PASS
} = {}) {
  const t0 =
    typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  const investigations = [];
  const outCards = [];
  const skipped = [];

  if (!comparisons?.period || !comparisons?.prevSameLength) {
    investigations.push(
      buildInvestigationRecord({
        hypothesisId: `${AHP_PATH_ID}:skip`,
        rejectReason: 'comparaisons_absentes',
        testResult: 'no_run',
        analyticalVerdict: AHP_ANALYTICAL.NOT_RUN,
        editorialDecision: AHP_EDITORIAL.NOT_ADMISSIBLE,
        solidity: 'none'
      })
    );
    return {
      schema: AHP_SCHEMA,
      pathId: AHP_PATH_ID,
      status: AHP_STATUS,
      discoveries: [],
      investigations,
      meta: { ran: false, reason: 'comparaisons_absentes' }
    };
  }

  const signals = extractOrganizationShiftSignals(comparisons, discoveries, {
    programChanged,
    concurrentInterpretations
  });
  // Enrichir facts pour politiques
  signals.facts.meanVolumePerSessionA = signals.facts.meanVolumePerSessionA;
  signals.facts.meanVolumePerSessionB = signals.facts.meanVolumePerSessionB;
  signals.meanVolumePerSessionA = signals.facts.meanVolumePerSessionA;
  signals.meanVolumePerSessionB = signals.facts.meanVolumePerSessionB;
  signals.sessionCountA = signals.facts.sessionCountA;
  signals.sessionCountB = signals.facts.sessionCountB;

  const policyGates = qualifyAhpOrganizationSignals({
    ...signals,
    ...signals.facts
  });

  const composed = composeCandidateQuestions({
    discoveries,
    signals,
    policyGates,
    opts: {
      programChanged,
      formatShiftFacts,
      resistanceFacts,
      resumeFacts,
      resumeObserved
    }
  });

  const searchTrace = buildSearchTrace({
    candidatesProposed: composed.length,
    methodsTried: composed.map((c) => c.family),
    comparatorsExamined: ['prevSameLength'],
    selectedAfterSeeingResults: true,
    discoveryDataKeys: ['period', 'prevSameLength', 'discoveries.kinds'],
    confirmationDataKeys: ['period.metrics', 'prevSameLength.metrics']
  });

  let tested = 0;
  for (const candidate of composed) {
    if (tested >= maxQuestions) {
      skipped.push({
        family: candidate.family,
        reason: 'resource_budget',
        resourceSkipped: true
      });
      investigations.push(
        buildInvestigationRecord({
          hypothesisId: `${AHP_PATH_ID}:${candidate.family}:deferred`,
          rejectReason: 'resource_budget',
          testResult: 'no_run',
          analyticalVerdict: AHP_ANALYTICAL.NOT_RUN,
          editorialDecision: AHP_EDITORIAL.RESERVED,
          resourceSkipped: true,
          searchTrace
        })
      );
      continue;
    }
    tested += 1;
    const formulated = candidate.formulate();
    let verified;
    if (formulated.status !== 'candidate') {
      verified = {
        decision: 'no_run',
        reason: formulated.reason,
        publishable: false,
        discovery: null,
        analyticalVerdict: AHP_ANALYTICAL.NOT_RUN,
        editorialDecision: AHP_EDITORIAL.NOT_ADMISSIBLE,
        question: null
      };
    } else {
      verified = verifyByFamily(candidate.family, formulated, candidate.factsBuilder());
    }

    const split = splitAnalyticalAndEditorial({
      decision: verified.decision,
      reason: verified.reason,
      publishable: verified.publishable,
      redundant: verified.reason === 'redondant_detecteur_existant'
    });
    const analyticalVerdict = verified.analyticalVerdict || split.analyticalVerdict;
    const editorialDecision = verified.editorialDecision || split.editorialDecision;

    const card =
      verified.publishable && editorialDecision === AHP_EDITORIAL.NEW_ADMISSIBLE
        ? cardFromAcceptedDiscovery(
            { ...verified, analyticalVerdict, editorialDecision },
            voiceNature
          )
        : null;
    if (card) outCards.push(card);

    const now =
      typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    const costMs = Math.round((now - t0) * 10) / 10;

    investigations.push(
      buildInvestigationRecord({
        hypothesisId: formulated.question?.id || `${AHP_PATH_ID}:${candidate.family}`,
        question: formulated.question || { text: null, id: null },
        triggerPhenomena: [
          candidate.family,
          ...(policyGates.organizationShiftCandidate ? ['organization_shift_gate'] : []),
          ...(policyGates.totalStable ? ['total_stable_gate'] : []),
          ...(policyGates.redistribution ? ['redistribution_gate'] : [])
        ],
        sources: ['comparisons.period', 'comparisons.prevSameLength', 'discoveries'],
        metrics: {
          family: candidate.family,
          frequencyDelta: signals.frequencyDelta,
          volumePerSessionDelta: signals.volumePerSessionDelta,
          policyGates: {
            frequencyDown: policyGates.frequencyDown,
            contentUp: policyGates.contentUp,
            totalStable: policyGates.totalStable,
            redistribution: policyGates.redistribution
          }
        },
        comparators: ['prevSameLength'],
        samples: {
          sessionCountA: signals.facts.sessionCountA,
          sessionCountB: signals.facts.sessionCountB
        },
        testResult: verified.decision,
        analyticalVerdict,
        editorialDecision,
        supporting: verified.publishable ? ['faits_confirmes'] : [],
        contradicting:
          analyticalVerdict === AHP_ANALYTICAL.REFUTED ? ['relation_non_tenue'] : [],
        rejectReason: verified.publishable ? null : verified.reason || formulated.reason,
        solidity:
          analyticalVerdict === AHP_ANALYTICAL.SUPPORTED
            ? SOLIDITY.EXPLORATORY
            : analyticalVerdict === AHP_ANALYTICAL.INDETERMINATE
              ? SOLIDITY.INDETERMINATE
              : 'none',
        computeCostMs: costMs,
        discoveryId: card ? card.metrics.conclusionKey : null,
        invalidationDeps: ['period.trainingDays', 'period.repsPerSession', 'prevSameLength'],
        comparisonEvaluation: policyGates.evaluation,
        searchTrace,
        concurrentMechanisms: verified.concurrentMechanisms || []
      })
    );
  }

  const costMs = Math.round(
    ((typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) -
      t0) *
      10
  ) / 10;

  return {
    schema: AHP_SCHEMA,
    pathId: AHP_PATH_ID,
    status: AHP_STATUS,
    discoveries: outCards,
    investigations,
    meta: {
      ran: true,
      accepted: outCards.length,
      investigated: investigations.length,
      candidatesProposed: composed.length,
      questionsTested: tested,
      resourceSkipped: skipped.length,
      computeCostMs: costMs,
      policyVersion: policyGates.policyId,
      variationKinds: {
        frequency: policyGates.frequencyQualification?.kind || null,
        volume: policyGates.volumeQualification?.kind || null
      },
      searchTrace
    }
  };
}
