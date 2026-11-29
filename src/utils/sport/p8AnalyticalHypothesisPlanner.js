/**
 * AnalyticalHypothesisPlanner — premier parcours vertical ahp-v1-organization-shift.
 * Formule une question vérifiable, retourne aux faits, accepte ou rejette.
 * Ne publie jamais une hypothèse non vérifiée. Pas de LLM / API payante.
 */

export const AHP_STATUS = 'vertical_v1_ready';
export const AHP_SCHEMA = 'momentum.analyticalHypothesisPlanner.v1';
export const AHP_PATH_ID = 'ahp-v1-organization-shift';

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

  // Découverte démontrée — publication autorisée uniquement ici.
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
