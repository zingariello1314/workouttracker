/**
 * AnalyticalHypothesisPlanner — premier parcours vertical ahp-v1-organization-shift.
 * Formule une question vérifiable, retourne aux faits, accepte ou rejette.
 * Ne publie jamais une hypothèse non vérifiée. Pas de LLM / API payante.
 *
 * Intégré au pipeline via `runAhpDiscoveryPass` → pool P6.
 */

export const AHP_STATUS = 'pipeline_integrated';
export const AHP_SCHEMA = 'momentum.analyticalHypothesisPlanner.v1';
export const AHP_PATH_ID = 'ahp-v1-organization-shift';
export const AHP_METHOD_VERSION = 'v1.1';

/** Kinds déjà couverts par des détecteurs classiques (pas de double carte). */
const REDUNDANT_DETECTOR_KINDS = new Set([
  'span_volume_vs_frequency',
  'disc_volume_shape',
  'disc_composed_volume_decomp',
  'ahp_organization_shift'
]);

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
export function buildInvestigationRecord({
  hypothesisId,
  question = null,
  triggerPhenomena = [],
  sources = [],
  metrics = {},
  comparators = [],
  samples = {},
  testResult = null,
  supporting = [],
  contradicting = [],
  rejectReason = null,
  solidity = null,
  computeCostMs = null,
  discoveryId = null,
  invalidationDeps = []
} = {}) {
  return {
    schema: 'momentum.ahpInvestigation.v1',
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
    supporting,
    contradicting,
    rejectReason,
    solidity,
    computeCostMs,
    discoveryId,
    invalidationDeps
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

function cardFromAcceptedDiscovery(accepted, voiceNature = 'trend') {
  if (!accepted?.discovery) return null;
  const d = accepted.discovery;
  const m = d.metrics || {};
  const kind = d.kind || 'ahp_organization_shift';
  const body =
    kind === 'ahp_stable_total_redistribution'
      ? `Le volume total reste proche (${Math.round(m.totalRepsA)} → ${Math.round(m.totalRepsB)} reps), ` +
        `mais la part du travail principal se déplace nettement ` +
        `(Δ part ≈ ${m.topShareDeltaPct > 0 ? '+' : ''}${Math.round(m.topShareDeltaPct * 10) / 10} pts). ` +
        `Ce n’est pas une simple hausse ou baisse de volume : c’est une réorganisation du contenu.`
      : `Les journées actives passent de ${m.sessionCountA} à ${m.sessionCountB}, ` +
        `tandis que le volume moyen par séance passe d’environ ${Math.round(m.meanVolumePerSessionA)} ` +
        `à ${Math.round(m.meanVolumePerSessionB)} reps. ` +
        `Les deux leviers bougent en sens opposés : l’organisation de l’entraînement change, ` +
        `sans conclure à une cause physiologique.`;

  return {
    kind,
    nature: voiceNature,
    family: 'organization',
    title: d.title,
    body,
    evidence: `ahp:${AHP_PATH_ID}|${accepted.reason}`,
    weights: { novelty: 72, clarity: 70, actionability: 55 },
    metrics: {
      ...(m || {}),
      informativeValue: 78,
      contentClass: 'mechanism',
      producer: 'AnalyticalHypothesisPlanner',
      ahp: {
        pathId: AHP_PATH_ID,
        methodVersion: AHP_METHOD_VERSION,
        decision: accepted.decision,
        questionId: accepted.question?.id || null,
        question: accepted.question?.text || null,
        limits: accepted.limits || []
      },
      conclusionKey: `ahp|${kind}|${m.sessionCountA ?? 'x'}→${m.sessionCountB ?? 'x'}|${Math.round(m.meanVolumePerSessionA || 0)}→${Math.round(m.meanVolumePerSessionB || 0)}`
    },
    phenomenonId: `ahp:${AHP_PATH_ID}:${kind}`,
    lineage: {
      producer: 'AnalyticalHypothesisPlanner',
      pathId: AHP_PATH_ID
    }
  };
}

/**
 * Passe pipeline : signaux → questions → vérification → cartes candidates + registre.
 * Les cartes acceptées rejoignent le pool avant admission P6.
 */
export function runAhpDiscoveryPass({
  comparisons = null,
  discoveries = [],
  programChanged = false,
  concurrentInterpretations = false,
  voiceNature = 'trend'
} = {}) {
  const t0 =
    typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  const investigations = [];
  const outCards = [];

  if (!comparisons?.period || !comparisons?.prevSameLength) {
    investigations.push(
      buildInvestigationRecord({
        hypothesisId: `${AHP_PATH_ID}:skip`,
        rejectReason: 'comparaisons_absentes',
        testResult: 'no_run',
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

  // Vertical 1 — organisation fréquence × contenu
  const formulated = formulateOrganizationShiftQuestion(signals);
  let verified = null;
  if (formulated.status === 'candidate') {
    verified = verifyOrganizationShiftHypothesis({
      question: formulated.question,
      facts: signals.facts
    });
  } else {
    verified = {
      decision: 'no_run',
      reason: formulated.reason,
      publishable: false,
      discovery: null,
      question: null
    };
  }

  const costMs = Math.round(
    ((typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) -
      t0) *
      10
  ) / 10;

  const card1 = verified.publishable ? cardFromAcceptedDiscovery(verified, voiceNature) : null;
  if (card1) outCards.push(card1);

  investigations.push(
    buildInvestigationRecord({
      hypothesisId: formulated.question?.id || `${AHP_PATH_ID}:q1`,
      question: formulated.question || { text: null, id: null },
      triggerPhenomena: [
        signals.frequencyDelta != null ? `frequency_delta:${signals.frequencyDelta}` : null,
        signals.volumePerSessionDelta != null
          ? `volume_per_session_delta:${Math.round(signals.volumePerSessionDelta)}`
          : null,
        signals.distributionChanged ? 'distribution_changed' : null,
        programChanged ? 'program_changed' : null
      ].filter(Boolean),
      sources: ['comparisons.period', 'comparisons.prevSameLength'],
      metrics: {
        frequencyDelta: signals.frequencyDelta,
        volumePerSessionDelta: signals.volumePerSessionDelta
      },
      comparators: ['prevSameLength'],
      samples: {
        sessionCountA: signals.facts.sessionCountA,
        sessionCountB: signals.facts.sessionCountB
      },
      testResult: verified.decision,
      supporting: verified.publishable
        ? ['deltas_opposes_confirmes', 'couverture_ok']
        : [],
      contradicting:
        verified.decision === 'rejected' && verified.reason === 'relation_non_confirmee'
          ? ['deltas_non_opposes']
          : [],
      rejectReason: verified.publishable ? null : verified.reason || formulated.reason,
      solidity: verified.publishable
        ? 'corroborated_descriptive'
        : verified.decision === 'indeterminate'
          ? 'exploratory'
          : 'rejected',
      computeCostMs: costMs,
      discoveryId: card1 ? card1.metrics.conclusionKey : null,
      invalidationDeps: ['period.trainingDays', 'period.repsPerSession', 'prevSameLength']
    })
  );

  // Vertical 2 — volume stable + redistribution (peut coexister si distinct)
  const formulated2 = formulateStableTotalRedistributionQuestion(signals);
  let verified2 = null;
  if (formulated2.status === 'candidate') {
    verified2 = verifyOrganizationShiftHypothesis({
      question: formulated2.question,
      facts: {
        ...signals.facts,
        // Ne pas bloquer q2 uniquement parce que q1 / volume-freq existe :
        // redondance = détecteurs de redistribution déjà présents.
        redundantWithExistingDetector: (discoveries || []).some(
          (d) =>
            String(d?.kind || '') === 'ahp_stable_total_redistribution' ||
            String(d?.kind || '').includes('redistribution') ||
            String(d?.kind || '').includes('relative_concentration')
        )
      }
    });
  } else {
    verified2 = {
      decision: 'no_run',
      reason: formulated2.reason,
      publishable: false,
      discovery: null
    };
  }

  const card2 = verified2.publishable ? cardFromAcceptedDiscovery(verified2, voiceNature) : null;
  if (card2) outCards.push(card2);

  investigations.push(
    buildInvestigationRecord({
      hypothesisId: formulated2.question?.id || `${AHP_PATH_ID}:q2`,
      question: formulated2.question || { text: null, id: null },
      triggerPhenomena: [
        signals.totalVolumeDeltaPct != null
          ? `total_delta_pct:${Math.round(signals.totalVolumeDeltaPct * 10) / 10}`
          : null,
        signals.distributionChanged ? 'distribution_changed' : null
      ].filter(Boolean),
      sources: ['comparisons.period.exercises', 'comparisons.prevSameLength.exercises'],
      metrics: {
        totalVolumeDeltaPct: signals.totalVolumeDeltaPct,
        topShareDeltaPct: signals.topShareDeltaPct
      },
      comparators: ['prevSameLength'],
      samples: {
        totalRepsA: signals.facts.totalRepsA,
        totalRepsB: signals.facts.totalRepsB
      },
      testResult: verified2.decision,
      supporting: verified2.publishable ? ['total_stable', 'share_moved'] : [],
      contradicting: [],
      rejectReason: verified2.publishable ? null : verified2.reason || formulated2.reason,
      solidity: verified2.publishable ? 'corroborated_descriptive' : 'rejected',
      computeCostMs: costMs,
      discoveryId: card2 ? card2.metrics.conclusionKey : null,
      invalidationDeps: ['period.totalReps', 'period.exercises', 'prevSameLength']
    })
  );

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
      computeCostMs: costMs
    }
  };
}
