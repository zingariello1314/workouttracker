/**
 * ComparisonPolicyRegistry — politiques versionnées réellement consommées
 * par les comparaisons et l’AnalyticalHypothesisPlanner.
 *
 * Quatre classes : décomposition déterministe, descriptive, exploratoire, projection.
 * Pas de seuils universels : la solidité dépend de l’unité, de n et de la variabilité.
 */

export const COMPARISON_CLASS = Object.freeze({
  DETERMINISTIC: 'deterministic_decomposition',
  DESCRIPTIVE: 'descriptive_comparison',
  EXPLORATORY: 'exploratory_association',
  PROJECTION: 'conditional_projection'
});

export const SOLIDITY = Object.freeze({
  DETERMINISTIC: 'deterministic',
  DESCRIPTIVE: 'descriptive',
  NOTABLE: 'notable_variation',
  REPEATED: 'repeated_evolution',
  LEVEL_SHIFT: 'habitual_level_change',
  RELATIVE_STABILITY: 'relative_stability',
  EXPLORATORY: 'exploratory_association',
  INDETERMINATE: 'indeterminate',
  ABSTAIN: 'abstain'
});

export const VARIATION_KIND = Object.freeze({
  ARITHMETIC_DIFF: 'arithmetic_difference',
  NOTABLE: 'notable_variation',
  REPEATED: 'repeated_evolution',
  LEVEL_SHIFT: 'habitual_level_change',
  RELATIVE_STABILITY: 'relative_stability',
  INDETERMINATE: 'indeterminate'
});

export const POLICY_REGISTRY_VERSION = 'momentum.comparisonPolicy.v1.1';

/** Politique historique volume = fréquence × contenu (P3). */
export function volumeFrequencyContentPolicy() {
  return {
    id: 'volume.frequency-content.v1',
    comparisonClass: COMPARISON_CLASS.DETERMINISTIC,
    observationUnit: 'strength_training_day',
    overlap: 'nested_windows_are_not_independent_samples',
    setsInOneDay: 'not_independent_observations',
    selection: 'equal_length_previous_window',
    rejected: 'choosing_the_cut_with_the_largest_percent'
  };
}

const POLICIES = Object.freeze({
  'volume.frequency-content.v1': volumeFrequencyContentPolicy(),
  'descriptive.window_means.v1': {
    id: 'descriptive.window_means.v1',
    comparisonClass: COMPARISON_CLASS.DESCRIPTIVE,
    observationUnit: 'equal_length_window',
    minIndependentObs: 2,
    notableRelPct: 12,
    notableAbsFloor: null,
    stabilityRelPct: 8,
    singleOutlierCannotShiftLevel: true,
    selection: 'equal_length_previous_window'
  },
  'exploratory.cooccurrence.v1': {
    id: 'exploratory.cooccurrence.v1',
    comparisonClass: COMPARISON_CLASS.EXPLORATORY,
    observationUnit: 'paired_window_signals',
    requiresIndependentConfirmation: true,
    maxCausalClaim: false,
    selection: 'predeclared_or_trace_search_count'
  },
  'projection.conditional.v1': {
    id: 'projection.conditional.v1',
    comparisonClass: COMPARISON_CLASS.PROJECTION,
    observationUnit: 'scenario_not_forecast',
    forbidsPhysiologicalPrediction: true,
    labelAs: 'conditional_scenario'
  },
  'ahp.organization_shift.v1': {
    id: 'ahp.organization_shift.v1',
    comparisonClass: COMPARISON_CLASS.EXPLORATORY,
    observationUnit: 'strength_training_day',
    frequencyNotableAbs: 2,
    volumePerSessionNotableRelPct: 15,
    totalStableRelPct: 8,
    redistributionSharePts: 12,
    minSessionsEachWindow: 2,
    parentPolicy: 'descriptive.window_means.v1'
  },
  'ahp.format_redistribution.v1': {
    id: 'ahp.format_redistribution.v1',
    comparisonClass: COMPARISON_CLASS.DESCRIPTIVE,
    observationUnit: 'exercise_session',
    requiresComparableLoadModality: true,
    minSessionsEachSide: 2,
    repsRelShiftPct: 15,
    setCountAbsShift: 1
  },
  'ahp.interruption_resume.v1': {
    id: 'ahp.interruption_resume.v1',
    comparisonClass: COMPARISON_CLASS.DESCRIPTIVE,
    observationUnit: 'exercise_episode',
    minQuietDays: 14,
    formatMatchRelPct: 20,
    volumeOnlyIsNotFullReturn: true
  }
});

export function getComparisonPolicy(policyId) {
  return POLICIES[policyId] || null;
}

export function listComparisonPolicies() {
  return Object.values(POLICIES);
}

/**
 * Contrat d’évaluation consommé (spec §3.3).
 */
export function buildComparisonEvaluation({
  policyId,
  family = null,
  observationUnit = null,
  primaryWindow = null,
  comparator = null,
  examinedComparators = [],
  identity = null,
  population = null,
  independentObs = null,
  coverage = null,
  dispersion = null,
  individualVariability = null,
  modalityCompatible = null,
  windowOverlap = null,
  direction = null,
  method = null,
  limits = [],
  solidity = null,
  abstainReason = null,
  extras = {}
} = {}) {
  const policy = getComparisonPolicy(policyId) || null;
  return {
    schema: 'momentum.comparisonEvaluation.v1',
    registryVersion: POLICY_REGISTRY_VERSION,
    policyId: policyId || null,
    policyVersion: policy?.id || null,
    comparisonClass: policy?.comparisonClass || family || null,
    observationUnit: observationUnit || policy?.observationUnit || null,
    primaryWindow,
    comparator,
    examinedComparators,
    identity,
    population,
    independentObs,
    coverage,
    dispersion,
    individualVariability,
    modalityCompatible,
    windowOverlap,
    direction,
    method,
    ruleVersion: policy?.id || policyId || null,
    limits: Array.isArray(limits) ? limits : [],
    solidity,
    abstainReason: abstainReason || null,
    ...extras
  };
}

/**
 * Qualifie une variation relative entre deux moyennes de fenêtres.
 * Distingue différence arithmétique, notable, stabilité, indéterminé.
 */
export function qualifyWindowMeanVariation({
  valueA,
  valueB,
  nA = null,
  nB = null,
  historicalCv = null,
  policyId = 'descriptive.window_means.v1'
} = {}) {
  const policy = getComparisonPolicy(policyId) || getComparisonPolicy('descriptive.window_means.v1');
  const a = Number(valueA);
  const b = Number(valueB);
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return {
      kind: VARIATION_KIND.INDETERMINATE,
      solidity: SOLIDITY.ABSTAIN,
      relPct: null,
      absDelta: null,
      evaluation: buildComparisonEvaluation({
        policyId: policy.id,
        abstainReason: 'valeurs_non_numeriques',
        solidity: SOLIDITY.ABSTAIN,
        independentObs: Number.isFinite(nA) && Number.isFinite(nB) ? Math.min(nA, nB) : null
      })
    };
  }

  const absDelta = b - a;
  const relPct = a !== 0 ? (absDelta / Math.abs(a)) * 100 : absDelta === 0 ? 0 : null;
  const minN = policy.minIndependentObs ?? 2;
  const nOk =
    (nA == null && nB == null) ||
    (Number.isFinite(nA) && Number.isFinite(nB) && nA >= minN && nB >= minN);

  if (!nOk) {
    return {
      kind: VARIATION_KIND.INDETERMINATE,
      solidity: SOLIDITY.ABSTAIN,
      relPct,
      absDelta,
      evaluation: buildComparisonEvaluation({
        policyId: policy.id,
        abstainReason: 'echantillon_insuffisant',
        solidity: SOLIDITY.ABSTAIN,
        independentObs: Math.min(nA || 0, nB || 0),
        limits: ['petits_echantillons']
      })
    };
  }

  const stabilityBand =
    historicalCv != null && Number.isFinite(historicalCv) && historicalCv > 0.25
      ? Math.max(policy.stabilityRelPct || 8, historicalCv * 100 * 0.5)
      : policy.stabilityRelPct || 8;
  const notableBand =
    historicalCv != null && Number.isFinite(historicalCv) && historicalCv < 0.1
      ? Math.min(policy.notableRelPct || 12, 8)
      : policy.notableRelPct || 12;

  if (relPct != null && Math.abs(relPct) <= stabilityBand) {
    return {
      kind: VARIATION_KIND.RELATIVE_STABILITY,
      solidity: SOLIDITY.RELATIVE_STABILITY,
      relPct,
      absDelta,
      evaluation: buildComparisonEvaluation({
        policyId: policy.id,
        solidity: SOLIDITY.RELATIVE_STABILITY,
        direction: 'flat',
        independentObs: Math.min(nA || minN, nB || minN),
        method: 'window_mean_relative_band',
        limits: ['stabilite_relative_pas_absence_de_changement']
      })
    };
  }

  if (relPct != null && Math.abs(relPct) >= notableBand) {
    return {
      kind: VARIATION_KIND.NOTABLE,
      solidity: SOLIDITY.NOTABLE,
      relPct,
      absDelta,
      evaluation: buildComparisonEvaluation({
        policyId: policy.id,
        solidity: SOLIDITY.NOTABLE,
        direction: absDelta > 0 ? 'up' : 'down',
        independentObs: Math.min(nA || minN, nB || minN),
        method: 'window_mean_relative_band',
        limits: [
          'pas_automatiquement_changement_de_niveau_habituel',
          'une_seance_atypique_ne_suffit_pas'
        ]
      })
    };
  }

  return {
    kind: VARIATION_KIND.ARITHMETIC_DIFF,
    solidity: SOLIDITY.DESCRIPTIVE,
    relPct,
    absDelta,
    evaluation: buildComparisonEvaluation({
      policyId: policy.id,
      solidity: SOLIDITY.DESCRIPTIVE,
      direction: absDelta === 0 ? 'flat' : absDelta > 0 ? 'up' : 'down',
      independentObs: Math.min(nA || minN, nB || minN),
      method: 'window_mean_arithmetic',
      limits: ['difference_arithmetique_sans_seuil_notable']
    })
  };
}

/**
 * Politiques AHP : volume stable / fréquence en baisse / contenu en hausse / redistribution.
 */
export function qualifyAhpOrganizationSignals(signals = {}) {
  const policy = getComparisonPolicy('ahp.organization_shift.v1');
  const freq = Number(signals.frequencyDelta);
  const vol = Number(signals.volumePerSessionDelta);
  const volRel =
    signals.meanVolumePerSessionA > 0 && Number.isFinite(vol)
      ? (vol / Math.abs(signals.meanVolumePerSessionA)) * 100
      : null;
  const totalRel = Number(signals.totalVolumeDeltaPct);
  const share = Number(signals.topShareDeltaPct);

  const frequencyDown =
    Number.isFinite(freq) && freq <= -(policy.frequencyNotableAbs || 2);
  const frequencyUp = Number.isFinite(freq) && freq >= (policy.frequencyNotableAbs || 2);
  const contentUp =
    volRel != null && volRel >= (policy.volumePerSessionNotableRelPct || 15);
  const contentDown =
    volRel != null && volRel <= -(policy.volumePerSessionNotableRelPct || 15);
  const totalStable =
    Number.isFinite(totalRel) && Math.abs(totalRel) <= (policy.totalStableRelPct || 8);
  const redistribution =
    Number.isFinite(share) && Math.abs(share) >= (policy.redistributionSharePts || 12);

  const freqQual = qualifyWindowMeanVariation({
    valueA: signals.sessionCountA,
    valueB: signals.sessionCountB,
    nA: signals.sessionCountA,
    nB: signals.sessionCountB,
    policyId: 'descriptive.window_means.v1'
  });
  const volQual = qualifyWindowMeanVariation({
    valueA: signals.meanVolumePerSessionA,
    valueB: signals.meanVolumePerSessionB,
    nA: signals.sessionCountA,
    nB: signals.sessionCountB,
    policyId: 'descriptive.window_means.v1'
  });

  return {
    policyId: policy.id,
    frequencyDown,
    frequencyUp,
    contentUp,
    contentDown,
    totalStable,
    redistribution,
    organizationShiftCandidate:
      (frequencyDown && contentUp) || (frequencyUp && contentDown),
    frequencyQualification: freqQual,
    volumeQualification: volQual,
    evaluation: buildComparisonEvaluation({
      policyId: policy.id,
      comparisonClass: policy.comparisonClass,
      solidity: SOLIDITY.EXPLORATORY,
      method: 'ahp_organization_signal_gates',
      independentObs: Math.min(
        Number(signals.sessionCountA) || 0,
        Number(signals.sessionCountB) || 0
      ),
      limits: [
        'association_exploratoire_pas_causalite',
        'seuils_versionnes_ahp.organization_shift.v1'
      ],
      extras: {
        gates: {
          frequencyDown,
          contentUp,
          totalStable,
          redistribution
        }
      }
    })
  };
}

/**
 * Trace anti-opportunisme : recherche multiple ≠ confirmation.
 */
export function buildSearchTrace({
  candidatesProposed = 0,
  methodsTried = [],
  comparatorsExamined = [],
  selectedAfterSeeingResults = false,
  discoveryDataKeys = [],
  confirmationDataKeys = []
} = {}) {
  const independentConfirmation =
    confirmationDataKeys.length > 0 &&
    confirmationDataKeys.some((k) => !discoveryDataKeys.includes(k));
  return {
    schema: 'momentum.comparisonSearchTrace.v1',
    candidatesProposed,
    methodsTried,
    comparatorsExamined,
    selectedAfterSeeingResults: Boolean(selectedAfterSeeingResults),
    discoveryDataKeys,
    confirmationDataKeys,
    independentConfirmation,
    solidityCap: independentConfirmation
      ? SOLIDITY.NOTABLE
      : selectedAfterSeeingResults
        ? SOLIDITY.EXPLORATORY
        : SOLIDITY.DESCRIPTIVE
  };
}
