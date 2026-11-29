/**
 * P7 — scénarios de programmation conditionnels (spec §11.5 type B / §11.8).
 * Premier vertical : 1 vs 2 expositions/semaine d’une famille musculaire.
 *
 * Sépare : programme documenté · pratique observée · scénario hypothétique ·
 * conditions · limites. N’écrit pas le programme. Pas de garantie muscle/force.
 */

import DateHelper from '../dateHelper';
import { CLAIM_TYPE } from './analyticalClaim';
import { getSportingKnowledgeRule, isRuleCurrentlyValid } from './sportingKnowledgeRules';
import {
  collectPrimaryExposureByGroup,
  labelMuscleGroup
} from './p7RecoveryContext';
import { formatRateFr } from './athleteTrainingIdentity';

function ruleRef(id) {
  const r = getSportingKnowledgeRule(id);
  if (!r || !isRuleCurrentlyValid(r)) return null;
  return {
    id: r.id,
    version: r.version,
    domain: r.domain,
    permitted: r.permittedImplications,
    prohibited: r.prohibitedImplications,
    limitations: r.limitations
  };
}

function weeklyExposureRate(dates, window) {
  if (!window?.start || !window?.end || !dates?.length) return null;
  const span = DateHelper.daysBetween(window.start, window.end) + 1;
  if (!(span > 0)) return null;
  const inWin = dates.filter((d) => d >= window.start && d <= window.end);
  return (inWin.length / span) * 7;
}

/**
 * @param {object} opts
 * @param {object|null} opts.plannedFamilyWeekly — { group, occasionsPerWeek } si plan fiable
 * @param {boolean} opts.programHistoricallyReconstructible
 */
export function buildFamilyFrequencyScenario({
  snapshot = null,
  window = null,
  getExerciseNameById = null,
  horizonWeeks = 6,
  plannedFamilyWeekly = null,
  programHistoricallyReconstructible = false,
  preferGroup = null,
  /** Indices comportementaux optionnels (fréquence maintenue, variabilité, familles sous-représentées). */
  behavioralHints = null
} = {}) {
  const rule = ruleRef('sk.program_family_frequency_scenario');
  if (!rule) {
    return { abstained: true, abstainReason: 'rule_unavailable' };
  }

  if (!snapshot || !window?.start || !window?.end) {
    return {
      abstained: true,
      abstainReason: 'insufficient_data',
      claimType: CLAIM_TYPE.CONDITIONAL_PROJECTION,
      sportKnowledgeRefs: [rule],
      limits: rule.limitations
    };
  }

  const pack = collectPrimaryExposureByGroup({
    snapshot,
    window: {
      start: DateHelper.addDays(window.end, -89),
      end: window.end
    },
    lookbackDays: 90,
    getExerciseNameById
  });

  if (!pack.ok) {
    return {
      abstained: true,
      abstainReason: 'insufficient_muscle_exposure_data',
      claimType: CLAIM_TYPE.CONDITIONAL_PROJECTION,
      sportKnowledgeRefs: [rule],
      limits: rule.limitations
    };
  }

  const candidates = Object.values(pack.byGroup)
    .filter((g) => g.exposureCount >= 3)
    .sort((a, b) => b.exposureCount - a.exposureCount);

  let focus =
    (preferGroup && pack.byGroup[preferGroup]) ||
    candidates[0] ||
    null;

  if (!focus || focus.exposureCount < 3) {
    return {
      abstained: true,
      abstainReason: 'insufficient_family_observations',
      claimType: CLAIM_TYPE.CONDITIONAL_PROJECTION,
      sportKnowledgeRefs: [rule],
      limits: [
        ...(rule.limitations || []),
        'Moins de 3 expositions primaires sur la famille : scénario non utile.'
      ]
    };
  }

  const observedRate = weeklyExposureRate(focus.exposureDates, {
    start: DateHelper.addDays(window.end, -41),
    end: window.end
  });
  if (observedRate == null || observedRate < 0.15) {
    return {
      abstained: true,
      abstainReason: 'observed_rate_too_low',
      claimType: CLAIM_TYPE.CONDITIONAL_PROJECTION,
      sportKnowledgeRefs: [rule],
      limits: rule.limitations
    };
  }

  const weeks = Math.min(12, Math.max(4, Number(horizonWeeks) || 6));
  const scenario1 = Math.round(1 * weeks * 10) / 10;
  const scenario2 = Math.round(2 * weeks * 10) / 10;
  const observedExpected = Math.round(observedRate * weeks * 10) / 10;

  const planned =
    programHistoricallyReconstructible &&
    plannedFamilyWeekly &&
    String(plannedFamilyWeekly.group) === String(focus.group)
      ? {
          group: focus.group,
          occasionsPerWeek: Number(plannedFamilyWeekly.occasionsPerWeek),
          source: 'documented_program'
        }
      : programHistoricallyReconstructible === false
        ? { source: 'not_reconstructible', occasionsPerWeek: null }
        : plannedFamilyWeekly
          ? {
              group: plannedFamilyWeekly.group,
              occasionsPerWeek: Number(plannedFamilyWeekly.occasionsPerWeek),
              source: 'documented_program'
            }
          : { source: 'unknown', occasionsPerWeek: null };

  // Pertinence : utile si l’observé est près de 1× et qu’on compare à 2×, ou l’inverse.
  const nearOne = observedRate >= 0.7 && observedRate <= 1.35;
  const nearTwo = observedRate >= 1.6 && observedRate <= 2.5;
  if (!nearOne && !nearTwo && planned.occasionsPerWeek == null) {
    return {
      abstained: true,
      abstainReason: 'scenario_not_informative_for_observed_rate',
      claimType: CLAIM_TYPE.CONDITIONAL_PROJECTION,
      sportKnowledgeRefs: [rule],
      observed: { group: focus.group, rate: observedRate },
      limits: [
        ...(rule.limitations || []),
        `Rythme observé ≈${formatRateFr(observedRate)}/sem. hors zone de comparaison 1× vs 2×.`
      ]
    };
  }

  const label = focus.label || labelMuscleGroup(focus.group);
  const projection = {
    id: 'proj.family_frequency_1_vs_2',
    kind: 'programming_scenario',
    basePeriod: 'pratique observée (fenêtre récente)',
    horizonDays: weeks * 7,
    assumptions: [
      { metric: 'family_primary_exposure', operation: 'replace', value: 1 },
      { metric: 'family_primary_exposure', operation: 'replace', value: 2 },
      { metric: 'recording_coverage', operation: 'hold', value: 1 },
      { metric: 'session_volume_per_exposure', operation: 'hold', value: null }
    ],
    outputMetric: 'expected_family_exposure_occasions',
    scenarios: [
      {
        id: 'once_weekly',
        label: '1 exposition / semaine',
        expectedValue: scenario1,
        condition: 'une occasion primaire documentée par semaine, volume/séance comparable'
      },
      {
        id: 'twice_weekly',
        label: '2 expositions / semaine',
        expectedValue: scenario2,
        condition: 'deux occasions primaires documentées par semaine, volume/séance comparable'
      }
    ],
    observedContinuation: {
      ratePerWeek: Math.round(observedRate * 100) / 100,
      expectedValue: observedExpected
    },
    uncertaintyStatus: 'deterministic_scenario',
    evidenceIds: [`family_exposure:${focus.group}`]
  };

  const plannedBit =
    planned.source === 'documented_program' && planned.occasionsPerWeek != null
      ? ` Programme documenté pour cette famille : ≈${formatRateFr(planned.occasionsPerWeek)} occasion(s)/semaine.`
      : planned.source === 'not_reconstructible'
        ? ' Le programme historique n’est pas reconstructible ici : le scénario s’appuie sur la pratique observée, pas sur une prescription figée.'
        : ' Aucune prescription familiale fiable fournie : comparaison purement organisationnelle.';

  const hints = behavioralHints && typeof behavioralHints === 'object' ? behavioralHints : null;
  const maintained =
    hints?.historicallyMaintainedRatePerWeek != null
      ? Number(hints.historicallyMaintainedRatePerWeek)
      : null;
  const variabilityNote =
    hints?.highVariability === true
      ? ' La pratique personnelle est déjà variable : une hausse de fréquence n’est pas automatiquement plus soutenable.'
      : '';
  const underFam =
    hints?.underrepresentedFamily &&
    String(hints.underrepresentedFamily) === String(focus.group)
      ? ` Cette famille est régulièrement sous-représentée dans tes réalisations : examiner d’abord le maintien d’une organisation réaliste avant de viser 2×.`
      : '';
  const lightReturn =
    hints?.preferLightReturn === true
      ? ' Un scénario de reprise temporairement allégée peut être plus pertinent qu’une montée immédiate à 2×.'
      : '';
  const maintainedBit =
    maintained != null && Number.isFinite(maintained)
      ? ` Fréquence historiquement maintenue ≈${formatRateFr(maintained)}/sem. (référence personnelle, pas un optimum physiologique).`
      : '';

  const implication = {
    code: 'family_frequency_scenario_1_vs_2',
    text: `Pour ${label}, la pratique récente tourne autour de ≈${formatRateFr(observedRate)} exposition(s) primaire(s) par semaine. Sur ${weeks} semaines, un scénario à 1×/semaine donne ≈${formatRateFr(scenario1)} occasions, contre ≈${formatRateFr(scenario2)} à 2×/semaine — à volume par exposition comparable. Ce n’est pas une garantie de muscle ou de force ; c’est une aide à lire l’organisation du travail.${plannedBit}${maintainedBit}${variabilityNote}${underFam}${lightReturn}`
  };

  // Contrefactuel conditionnel : maintien / organisation antérieure / reprise allégée
  const counterfactual = [];
  counterfactual.push({
    id: 'keep_current',
    label: 'Maintien de l’organisation actuelle',
    expectedValue: observedExpected,
    condition: 'rythme observé récent tenu constant'
  });
  if (maintained != null && Number.isFinite(maintained)) {
    counterfactual.push({
      id: 'return_prior_documented',
      label: 'Retour à une fréquence antérieure documentée',
      expectedValue: Math.round(maintained * weeks * 10) / 10,
      condition: 'référence personnelle historiquement maintenue'
    });
  }
  if (hints?.preferLightReturn) {
    counterfactual.push({
      id: 'light_return',
      label: 'Reprise temporairement allégée',
      expectedValue: Math.round(Math.min(observedRate, 1) * weeks * 10) / 10,
      condition: 'continuité comportementale avant volume habituel'
    });
  }

  return {
    schema: 'momentum.p7Actionability.v1',
    claimType: CLAIM_TYPE.CONDITIONAL_PROJECTION,
    abstained: false,
    abstainReason: null,
    implication,
    advice: null,
    projection: {
      ...projection,
      counterfactualScenarios: counterfactual
    },
    layers: {
      documentedProgram: planned,
      observedPractice: {
        group: focus.group,
        label,
        ratePerWeek: Math.round(observedRate * 100) / 100,
        exposureCount: focus.exposureCount,
        lastDates: focus.exposureDates.slice(-5)
      },
      behavioralHints: hints
        ? {
            historicallyMaintainedRatePerWeek: maintained,
            highVariability: Boolean(hints.highVariability),
            underrepresentedFamily: hints.underrepresentedFamily || null,
            preferLightReturn: Boolean(hints.preferLightReturn)
          }
        : null,
      hypotheticalScenario: projection.scenarios,
      counterfactualScenarios: counterfactual,
      conditions: [
        'volume par exposition tenu comparable',
        'couverture d’enregistrement comparable',
        'même famille musculaire primaire',
        'pas de réécriture automatique du programme',
        'fréquence la plus élevée ≠ automatiquement meilleure'
      ],
      limits: [
        ...(rule.limitations || []),
        'Augmenter la fréquence n’implique pas davantage d’hypertrophie ou de force.',
        'Ne prescrit pas une capacité de récupération.'
      ]
    },
    sportKnowledgeRefs: [rule],
    followUpIndicators: ['family_exposure_occasions_next_horizon'],
    limits: [
      ...(rule.limitations || []),
      'Scénario organisationnel, pas prévision de performance.'
    ],
    layer: 'p7',
    visible: true
  };
}
