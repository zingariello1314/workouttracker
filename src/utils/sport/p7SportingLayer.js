/**
 * P7 — couche d’implications sportives, régularité adaptative et projections.
 * Vertical v1 (ouverture officielle) : trois parcours démontrables.
 *
 * Observation P6 → implication → orientation éventuelle → conditions / limites.
 * Abstention si preuve insuffisante. Aucun objectif inventé.
 */

import DateHelper from '../dateHelper';
import {
  buildAthleteTrainingIdentity,
  formatRateFr,
  identityCanClaimUnusual
} from './athleteTrainingIdentity';
import {
  getSportingKnowledgeRule,
  isRuleCurrentlyValid
} from './sportingKnowledgeRules';
import { CLAIM_TYPE } from './analyticalClaim';
import { discovery } from './recapPeriodVoice';
import { parisTodayYmd } from './recapTemporalContracts';
import {
  buildRecoveryContexts,
  buildRecoveryImplicationFromContexts
} from './p7RecoveryContext';
import { buildFamilyFrequencyScenario } from './p7ProgramScenarios';
import { applyAdviceArbitration } from './p7AdviceArbitration';
import { buildBehavioralFootprint } from './p7BehavioralFootprint';
import { interpretBehavioralSituation } from './p7BehavioralReasoning';
import { summarizeQualificationSet } from './p7EventQualification';
import { applyP7DiscoveryRelations } from './p7DiscoveryRelations';
import {
  assessP7ImplicationAddedValue,
  runExplanatoryPublicationChecks,
  formatHabitualFrequencyFr
} from './p7ExplanatoryPresentation';

const P7_SCHEMA = 'momentum.p7Actionability.v1';

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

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

function emptyP7({ abstainReason = null, abstainClass = null } = {}) {
  return {
    schema: P7_SCHEMA,
    claimType: null,
    implication: null,
    advice: null,
    projection: null,
    abstained: Boolean(abstainReason),
    abstainReason,
    abstainClass,
    sportKnowledgeRefs: [],
    followUpIndicators: [],
    limits: [],
    layer: 'p7'
  };
}

/**
 * A — Implication : hausse de volume portée par la fréquence ≠ capacité.
 */
export function buildVolumeFreqImplication(discovery) {
  const m = discovery?.metrics || {};
  const kind = String(discovery?.kind || '');
  const isVolDecomp =
    kind === 'disc_composed_volume_decomp' || m.visualKind === 'volume_freq_content';
  if (!isVolDecomp) return null;

  const freq = num(m.freqEffect ?? m.frequency);
  const content = num(m.contentEffect ?? m.content);
  const net = num(m.netDelta ?? m.observed);
  if (freq == null || content == null) {
    return emptyP7({ abstainReason: 'decomposition_incomplete' });
  }

  const rule = ruleRef('sk.volume_freq_not_capacity');
  if (!rule) return emptyP7({ abstainReason: 'rule_unavailable' });

  const volUp = (net != null ? net : freq + content) > 0;
  const freqLed = Math.abs(freq) >= Math.abs(content) * 1.15;
  const contrastUpLessContent = volUp && content < -0.5 && freq > 0;

  if (!freqLed && !contrastUpLessContent) {
    return emptyP7({ abstainReason: 'implication_not_informative' });
  }

  // Valeur ajoutée P7 : limite d’interprétation / orientation, pas la reformulation du mécanisme P6.
  const implication = contrastUpLessContent
    ? {
        text:
          'Cette hausse de volume cumulé ne démontre pas à elle seule une amélioration de capacité par séance. Pour trancher, il faudrait comparer des formats, exercices et charges réellement comparables.',
        code: 'volume_rise_driven_by_more_active_days'
      }
    : volUp
      ? {
          text:
            'Une hausse de volume portée surtout par la fréquence des journées actives n’équivaut pas à une progression du contenu. Pour juger le contenu, compare des formats réellement comparables.',
          code: 'volume_rise_does_not_prove_session_capacity'
        }
      : {
          text:
            'Une variation de volume surtout fréquentielle n’équivaut pas automatiquement à un changement de capacité physique.',
          code: 'volume_change_frequency_led'
        };

  const advice =
    contrastUpLessContent || freqLed
      ? {
          type: 'progression',
          text:
            'Pour distinguer une progression du contenu des séances d’une simple hausse de fréquence, compare les prochaines séances à format comparable (mêmes mouvements / même structure), plutôt que le seul total de période.',
          conditions: [
            'formats comparables',
            'pas d’objectif inventé',
            'population renforcement déjà affichée'
          ]
        }
      : null;

  return {
    schema: P7_SCHEMA,
    claimType: CLAIM_TYPE.SPORTING_IMPLICATION,
    implication,
    advice,
    projection: null,
    abstained: false,
    abstainReason: null,
    sportKnowledgeRefs: [rule],
    followUpIndicators: [
      'reps_per_active_day_same_format',
      'session_structure_stability'
    ],
    limits: [
      ...(rule.limitations || []),
      'Interdit : conclure à un gain de force ou d’hypertrophie à partir des seules répétitions.'
    ],
    layer: 'p7',
    sourceDiscoveryKind: kind
  };
}

/**
 * B — Régularité adaptative personnalisée (cas A–E).
 * @param {object} identity — sortie de buildAthleteTrainingIdentity
 * @param {object} opts
 */
export function assessAdaptiveRegularity(identity, opts = {}) {
  const rule = ruleRef('sk.adaptive_regularity_tolerance');
  if (!rule) return emptyP7({ abstainReason: 'rule_unavailable' });

  const openEnd = Boolean(opts.openEnd);
  const programChanged = Boolean(opts.programChanged);
  const plannedMissEvidence = opts.plannedMissEvidence; // true | false | null(unknown)

  if (!identity?.ready) {
    return {
      ...emptyP7({ abstainReason: 'insufficient_personal_history' }),
      claimType: CLAIM_TYPE.SPORTING_IMPLICATION,
      sportKnowledgeRefs: [rule],
      limits: [
        'Historique trop limité pour une tolérance personnalisée.',
        ...(rule.limitations || [])
      ],
      case: 'E'
    };
  }

  if (programChanged) {
    return {
      schema: P7_SCHEMA,
      claimType: CLAIM_TYPE.SPORTING_IMPLICATION,
      case: 'D',
      implication: {
        code: 'program_structure_changed',
        text:
          'Le rythme récent diffère, mais un changement de structure programmée est documenté. Ce n’est pas automatiquement une perte d’adhérence.'
      },
      advice: null,
      projection: null,
      abstained: false,
      abstainReason: null,
      sportKnowledgeRefs: [rule],
      followUpIndicators: ['program_version_alignment'],
      limits: rule.limitations,
      layer: 'p7',
      reference: identity.frequency
    };
  }

  const freq = identity.frequency || {};
  const status = String(freq.status || 'unknown');
  const z = num(freq.zScore);
  const std = num(freq.stdPerWeek) ?? 0;
  const mean = num(freq.meanPerWeek) ?? 0;
  const current = num(freq.currentPerWeek) ?? 0;
  const highVariability = std >= Math.max(0.9, mean * 0.35);
  const canUnusual = identityCanClaimUnusual(identity);

  // Cas C — routine naturellement variable
  if (highVariability && status !== 'low' && !(canUnusual && z != null && z <= -1.6)) {
    const habitFr = formatHabitualFrequencyFr(mean, std);
    const hasObservedTrough = current < mean - Math.max(0.25, std * 0.35);
    const implication = hasObservedTrough
      ? {
          code: 'gap_consistent_with_personal_variability',
          text: `Tu t’entraînes d’habitude ${habitFr}. Le rythme récent (≈${formatRateFr(current)} séances/semaine) est un peu plus bas, mais reste cohérent avec ta variabilité habituelle — ce n’est pas, à lui seul, une rupture.`
        }
      : {
          code: 'rhythm_within_personal_variability',
          text: `Tu t’entraînes d’habitude ${habitFr}. Le rythme récent (≈${formatRateFr(current)} séances/semaine) reste dans cette zone variable — rien n’indique ici une rupture de régularité.`
        };
    return {
      schema: P7_SCHEMA,
      claimType: CLAIM_TYPE.SPORTING_IMPLICATION,
      case: 'C',
      subcase: hasObservedTrough ? 'observed_trough_within_variability' : 'no_trough_within_variability',
      implication,
      advice: null,
      projection: null,
      abstained: false,
      abstainReason: null,
      sportKnowledgeRefs: [rule],
      followUpIndicators: ['weekly_rate_vs_personal_band'],
      limits: [
        ...(rule.limitations || []),
        openEnd ? 'Fenêtre encore ouverte : lecture provisoire.' : null,
        'Détail statistique (moyenne ± écart-type) disponible dans l’inspecteur.'
      ].filter(Boolean),
      layer: 'p7',
      reference: freq,
      observedTrough: hasObservedTrough
    };
  }

  // Absence d’enregistrement sans preuve de séance prévue
  if (plannedMissEvidence === false) {
    return {
      ...emptyP7({ abstainReason: 'no_planned_session_proof' }),
      case: 'E',
      sportKnowledgeRefs: [rule],
      limits: [
        'Sans preuve qu’une séance était prévue, on ne qualifie pas l’absence d’enregistrement de séance manquée.',
        ...(rule.limitations || [])
      ]
    };
  }

  const belowBand =
    current < (num(freq.bandLow) ?? mean - Math.max(std, 0.35));
  const stronglyLow = canUnusual && z != null && z <= -1.5;

  // Cas B — répétition / dérive vs routine stable
  if (stronglyLow && !highVariability) {
    return {
      schema: P7_SCHEMA,
      claimType: CLAIM_TYPE.SPORTING_IMPLICATION,
      case: 'B',
      implication: {
        code: 'repeated_gap_vs_stable_routine',
        text: `Par rapport à ta référence personnelle (≈${formatRateFr(mean)} séances/semaine, bande ${formatRateFr(freq.bandLow)}–${formatRateFr(freq.bandHigh)}), le rythme récent (≈${formatRateFr(current)}/sem.) est inhabituellement bas pour une routine historiquement stable.`
      },
      advice: {
        type: 'continuity',
        text:
          'Si tu veux retrouver ta continuité habituelle, l’indicateur utile est le retour dans ta bande personnelle de fréquence — pas un seuil universel de séances manquées.',
        conditions: ['référence personnelle robuste', 'pas de moralisation']
      },
      projection: null,
      abstained: false,
      abstainReason: null,
      sportKnowledgeRefs: [rule],
      followUpIndicators: ['return_to_personal_frequency_band'],
      limits: [
        ...(rule.limitations || []),
        openEnd ? 'Fenêtre encore ouverte : ne pas conclure trop tôt.' : null
      ].filter(Boolean),
      layer: 'p7',
      reference: freq
    };
  }

  // Cas A — écart isolé / dans la tolérance
  if (!belowBand || status === 'inside' || status === 'typical' || (z != null && z > -1.2)) {
    return {
      schema: P7_SCHEMA,
      claimType: CLAIM_TYPE.SPORTING_IMPLICATION,
      case: 'A',
      implication: {
        code: 'isolated_gap_within_personal_tolerance',
        text: `Compte tenu de ta référence (${formatHabitualFrequencyFr(mean, std)}), l’écart récent reste dans ta tolérance personnelle. Ce n’est pas présenté comme une rupture durable.`
      },
      advice: null,
      projection: null,
      abstained: false,
      abstainReason: null,
      sportKnowledgeRefs: [rule],
      followUpIndicators: [],
      limits: rule.limitations,
      layer: 'p7',
      reference: freq
    };
  }

  return emptyP7({ abstainReason: 'ambiguous_regularity_signal' });
}

/**
 * C — Projection conditionnelle de continuité de pratique (spec §11.8 type A).
 */
export function buildPracticeContinuityProjection(identity, opts = {}) {
  const rule = ruleRef('sk.practice_continuity_projection');
  if (!rule) return emptyP7({ abstainReason: 'rule_unavailable' });

  const horizonDays = Math.min(42, Math.max(14, Number(opts.horizonDays) || 28));
  if (!identity?.ready) {
    return {
      ...emptyP7({ abstainReason: 'insufficient_data_for_projection' }),
      claimType: CLAIM_TYPE.CONDITIONAL_PROJECTION,
      sportKnowledgeRefs: [rule],
      projection: {
        id: 'proj.practice_continuity',
        uncertaintyStatus: 'insufficient_data',
        horizonDays,
        assumptions: [],
        expectedValue: null
      },
      limits: rule.limitations
    };
  }

  const mean = num(identity.frequency?.meanPerWeek);
  const std = num(identity.frequency?.stdPerWeek) ?? 0;
  if (mean == null || mean < 0.5) {
    return emptyP7({ abstainReason: 'rate_too_low_to_project' });
  }
  if (std >= Math.max(1.2, mean * 0.55)) {
    return {
      ...emptyP7({ abstainReason: 'rate_too_variable_for_useful_projection' }),
      claimType: CLAIM_TYPE.CONDITIONAL_PROJECTION,
      sportKnowledgeRefs: [rule],
      projection: {
        id: 'proj.practice_continuity',
        uncertaintyStatus: 'insufficient_data',
        horizonDays,
        assumptions: [{ metric: 'meanPerWeek', operation: 'hold', value: mean }],
        expectedValue: null,
        note: 'Variabilité personnelle trop élevée pour un scénario utile.'
      },
      limits: rule.limitations
    };
  }

  const weeks = horizonDays / 7;
  const expectedSessions = Math.round(mean * weeks * 10) / 10;
  const projection = {
    id: 'proj.practice_continuity',
    basePeriod: `${identity.weeksUsed || '?'} semaines de référence`,
    horizonDays,
    assumptions: [
      { metric: 'sessions_per_week', operation: 'hold', value: mean },
      { metric: 'recording_coverage', operation: 'hold', value: 1 }
    ],
    outputMetric: 'expected_recorded_training_days',
    expectedValue: expectedSessions,
    uncertaintyStatus: 'deterministic_scenario',
    evidenceIds: ['athlete_training_identity.frequency.meanPerWeek']
  };

  return {
    schema: P7_SCHEMA,
    claimType: CLAIM_TYPE.CONDITIONAL_PROJECTION,
    implication: {
      code: 'conditional_session_count_if_rate_holds',
      text: `Si tu maintiens environ ${formatRateFr(mean)} séances enregistrées par semaine pendant ${horizonDays} jours, le scénario arithmétique donne ≈${formatRateFr(expectedSessions)} journées entraînées — sous l’hypothèse que le rythme et la couverture d’enregistrement restent comparables.`
    },
    advice: null,
    projection,
    abstained: false,
    abstainReason: null,
    sportKnowledgeRefs: [rule],
    followUpIndicators: ['actual_vs_projected_training_days'],
    limits: [
      ...(rule.limitations || []),
      'Ce n’est pas une prévision de performance, de muscle ou de force.',
      'Si le programme ou la modalité change, le scénario ne s’applique plus.'
    ],
    layer: 'p7',
    reference: identity.frequency
  };
}

/**
 * Implication légère pour outlier de trajectoire (pas de conseil inventé).
 */
/**
 * Direction d’un écart atypique (hausse / baisse / indéterminée) à partir des métriques.
 * Ne conclut pas à une progression/régression physiologique.
 */
export function resolveOutlierDirection(discovery) {
  const m = discovery?.metrics || {};
  const composedDir =
    m.composedEvidence?.volumeDirection?.direction ||
    m.f4Narration?.volumeDirection ||
    m.volumeDirection ||
    null;
  if (composedDir === 'up' || composedDir === 'down') return composedDir;

  const delta =
    num(m.delta) ??
    num(m.netDelta) ??
    num(m.volumeDelta) ??
    (num(m.curReps) != null && num(m.prevReps) != null
      ? num(m.curReps) - num(m.prevReps)
      : null) ??
    (num(m.meanPerSession) != null && num(m.prevMeanPerSession) != null
      ? num(m.meanPerSession) - num(m.prevMeanPerSession)
      : null);

  // Titre / corps : « ≈30 → ≈41 » ou baisse
  const text = `${discovery?.title || ''} ${discovery?.body || ''}`;
  const arrow = text.match(/≈?\s*([\d.,]+)\s*→\s*≈?\s*([\d.,]+)/);
  if (arrow) {
    const a = Number(String(arrow[1]).replace(',', '.'));
    const b = Number(String(arrow[2]).replace(',', '.'));
    if (Number.isFinite(a) && Number.isFinite(b) && Math.abs(b - a) >= 0.5) {
      return b > a ? 'up' : 'down';
    }
  }

  if (delta != null && Math.abs(delta) >= 0.5) return delta > 0 ? 'up' : 'down';
  if (/hausse|plus haut|augmente|tiré par une séance h/i.test(text) && !/recul|baisse/i.test(text)) {
    return 'up';
  }
  if (/recul|baisse|plus bas|diminue/i.test(text) && !/hausse|augmente/i.test(text)) {
    return 'down';
  }
  return 'indeterminate';
}

const OUTLIER_P7_PRIMARY_KINDS = new Set([
  'disc_comparable',
  'disc_emergence',
  'disc_trajectory',
  'disc_composed_trajectory',
  'disc_same_format_time_change'
]);

export function buildOutlierImplication(discovery) {
  const m = discovery?.metrics || {};
  const kind = String(discovery?.kind || '');
  const story =
    m.composedEvidence?.continuity?.kind ||
    m.trajectoryPrimaryStory ||
    m.primaryStory ||
    '';
  const isOutlier =
    story === 'isolated_outlier' ||
    story === 'outlier_driven' ||
    m.composedEvidence?.continuity?.kind === 'isolated_outlier';
  if (!isOutlier) return null;

  // Ne pas republier la même implication générique sur les cartes structurelles satellites.
  if (kind && !OUTLIER_P7_PRIMARY_KINDS.has(kind) && kind.startsWith('disc_structural')) {
    return emptyP7({
      abstainReason: 'outlier_implication_reserved_to_primary_trajectory',
      abstainClass: 'not_applicable'
    });
  }

  const rule = ruleRef('sk.outlier_session_not_trend');
  if (!rule) return emptyP7({ abstainReason: 'rule_unavailable' });

  const direction = resolveOutlierDirection(discovery);
  const implication =
    direction === 'up'
      ? {
          code: 'await_next_observations_before_uptrend',
          text:
            'Une séance atypique à la hausse ne suffit pas à conclure à une progression installée. Les prochaines observations sur le même identifiant de stockage permettront de départager un pic ponctuel d’un nouveau plateau — sans inventer un gain de capacité.'
        }
      : direction === 'down'
        ? {
            code: 'await_next_observations_before_downtrend',
            text:
              'Une séance atypique à la baisse ne suffit pas à conclure à un recul installé. Les prochaines observations sur le même identifiant de stockage permettront de départager un creux ponctuel d’un nouveau plateau — sans inventer fatigue ni blessure.'
          }
        : {
            code: 'await_next_observations_before_trend',
            text:
              'Une séance atypique ne suffit pas à conclure à une tendance installée (hausse ou baisse). Les prochaines observations sur le même identifiant de stockage départageront un écart ponctuel d’un nouveau plateau — sans inventer fatigue, blessure ni gain de capacité.'
          };

  return {
    schema: P7_SCHEMA,
    claimType: CLAIM_TYPE.SPORTING_IMPLICATION,
    implication,
    advice: null,
    projection: null,
    abstained: false,
    abstainReason: null,
    outlierDirection: direction,
    sportKnowledgeRefs: [rule],
    followUpIndicators: ['same_storage_id_next_session_total'],
    limits: rule.limitations,
    layer: 'p7',
    sourceDiscoveryKind: discovery?.kind
  };
}

function attachP7(discovery, p7) {
  if (!discovery || !p7) return discovery;
  if (p7.abstained && !p7.implication && !p7.projection) {
    // Garder la trace d’abstention sans polluer le corps.
    return {
      ...discovery,
      metrics: {
        ...(discovery.metrics || {}),
        p7: {
          ...p7,
          visible: false
        }
      }
    };
  }
  return {
    ...discovery,
    metrics: {
      ...(discovery.metrics || {}),
      p7: {
        ...p7,
        visible: true
      },
      sportKnowledgeRefs: p7.sportKnowledgeRefs || [],
      descriptiveConsequences: p7.implication ? [p7.implication] : [],
      conditionalConsequences: p7.projection ? [p7.projection] : [],
      followUpIndicators: p7.followUpIndicators || []
    }
  };
}

function discoveryStub({ kind, title, body, evidence, metrics, nature = 'trajectory', family = 'p7' }) {
  return discovery({
    kind,
    nature,
    family,
    title,
    body,
    evidence: evidence || '',
    weights: { importance: 0.88, reliability: 0.86, novelty: 0.9, fit: 0.92 },
    metrics: {
      ...(metrics || {}),
      producer: 'p7SportingLayer',
      layer: 'p7',
      conclusionKey: `p7|${kind}|${metrics?.regularityCase || metrics?.projection?.id || 'x'}`
    }
  });
}

/**
 * Enrichit les découvertes P6 et ajoute des cartes P7 autonomes (v1 + tranche 2).
 * Ne supprime aucune découverte P6.
 */
export function applyP7Layer({
  discoveries = [],
  snapshot = null,
  window = null,
  getExerciseNameById = null,
  openEnd = false,
  programChanged = false,
  plannedMissEvidence = null,
  horizonDays = 28,
  voiceKey = 'month',
  userObjective = null,
  plannedFamilyWeekly = null,
  programHistoricallyReconstructible = false,
  /** Contexte comportemental v3 (qualification, épisode, signaux). */
  behavioralContext = null
} = {}) {
  const identity =
    snapshot && window?.end
      ? buildAthleteTrainingIdentity({ snapshot, window, getExerciseNameById })
      : { ready: false, reason: 'no_context' };

  const enriched = [];
  let volumeImplicationAttached = false;
  let outlierAttached = false;

  for (const d of discoveries || []) {
    let next = d;
    const vol = buildVolumeFreqImplication(d);
    if (vol && !vol.abstained) {
      const valueAdd = assessP7ImplicationAddedValue(d.body, vol.implication?.text);
      const checks = runExplanatoryPublicationChecks({
        thesis: d.title,
        body: d.body,
        implication: vol.implication,
        reconciliationOk: true
      });
      if (!valueAdd.useful) {
        next = attachP7(next, {
          ...vol,
          abstained: true,
          abstainReason: valueAdd.reason,
          implication: null,
          advice: null,
          visible: false,
          explanatoryChecks: checks
        });
      } else {
        next = attachP7(next, {
          ...vol,
          addedValue: valueAdd,
          explanatoryChecks: checks
        });
        volumeImplicationAttached = true;
      }
    } else {
      const out = buildOutlierImplication(d);
      if (out && !out.abstained) {
        next = attachP7(next, out);
        outlierAttached = true;
      } else if (vol?.abstained) {
        next = attachP7(next, vol);
      }
    }
    enriched.push(next);
  }

  const extras = [];
  let regularityAbstention = null;
  let recoveryAbstention = null;
  let scenarioAbstention = null;
  let behavioralAbstention = null;
  let behavioralPack = null;
  let footprint = null;

  const bx = behavioralContext && typeof behavioralContext === 'object' ? behavioralContext : {};
  const qualifiedEvents = Array.isArray(bx.qualifiedEvents) ? bx.qualifiedEvents : [];
  const qualSummary = qualifiedEvents.length ? summarizeQualificationSet(qualifiedEvents) : null;

  // Régularité : utile surtout sur week/month ; abstention si historique insuffisant.
  if (voiceKey === 'week' || voiceKey === 'month' || voiceKey === 'today') {
    const reg = assessAdaptiveRegularity(identity, {
      openEnd,
      programChanged,
      plannedMissEvidence
    });
    if (!reg.abstained && reg.implication) {
      extras.push(
        discoveryStub({
          kind: 'disc_p7_adaptive_regularity',
          nature: 'now',
          family: 'rythme',
          title:
            reg.case === 'B'
              ? 'Régularité : écart inhabituel vs ta routine personnelle'
              : reg.case === 'C'
                ? reg.observedTrough || reg.subcase === 'observed_trough_within_variability'
                  ? 'Régularité : un creux encore cohérent avec ta variabilité'
                  : 'Régularité : ton rythme reste dans ta variabilité habituelle'
                : reg.case === 'D'
                  ? 'Régularité : lire aussi le changement de programme'
                  : 'Régularité : écart dans ta tolérance personnelle',
          body: [
            reg.implication.text,
            reg.advice?.text || null,
            (reg.limits || []).slice(0, 2).join(' ')
          ]
            .filter(Boolean)
            .join(' '),
          evidence: identity.ready
            ? `réf. ≈${formatRateFr(identity.frequency.meanPerWeek)}/sem. · z=${identity.frequency.zScore}`
            : 'identité non prête',
          metrics: {
            p7: { ...reg, visible: true },
            identityReady: identity.ready,
            regularityCase: reg.case,
            sportKnowledgeRefs: reg.sportKnowledgeRefs,
            informativeValue: reg.case === 'B' ? 90 : 78,
            observedValues: identity.ready
              ? [
                  { id: 'meanPerWeek', value: identity.frequency.meanPerWeek, unit: 'sessions/week' },
                  { id: 'currentPerWeek', value: identity.frequency.currentPerWeek, unit: 'sessions/week' },
                  { id: 'zScore', value: identity.frequency.zScore, unit: 'z' }
                ]
              : []
          }
        })
      );
    } else if (reg.abstained) {
      regularityAbstention = reg;
    }
  }

  const proj = buildPracticeContinuityProjection(identity, { horizonDays });
  if (!proj.abstained && proj.projection?.uncertaintyStatus === 'deterministic_scenario') {
    if (voiceKey === 'month' || voiceKey === 'week') {
      extras.push(
        discoveryStub({
          kind: 'disc_p7_practice_projection',
          nature: 'trajectory',
          family: 'projection',
          title: 'Scénario : continuité de pratique si le rythme tient',
          body: [
            proj.implication?.text,
            `Hypothèses : maintien d’environ ${formatRateFr(identity.frequency.meanPerWeek)} séances/semaine ; couverture d’enregistrement comparable.`,
            (proj.limits || []).slice(0, 2).join(' ')
          ]
            .filter(Boolean)
            .join(' '),
          evidence: `horizon ${proj.projection.horizonDays} j · ≈${formatRateFr(proj.projection.expectedValue)} journées`,
          metrics: {
            p7: { ...proj, visible: true },
            visualKind: null,
            projection: proj.projection,
            sportKnowledgeRefs: proj.sportKnowledgeRefs,
            informativeValue: 80,
            observedValues: [
              { id: 'expectedSessions', value: proj.projection.expectedValue, unit: 'days' },
              { id: 'horizonDays', value: proj.projection.horizonDays, unit: 'days' },
              { id: 'meanPerWeek', value: identity.frequency.meanPerWeek, unit: 'sessions/week' }
            ]
          }
        })
      );
    }
  }

  // Tranche 2-A — recovery_context musculaire
  let recoveryPack = null;
  if (snapshot && window?.end && (voiceKey === 'week' || voiceKey === 'month')) {
    recoveryPack = buildRecoveryContexts({
      snapshot,
      window: {
        start: window.start || DateHelper.addDays(window.end, -89),
        end: window.end
      },
      getExerciseNameById,
      maxGroups: 4,
      lookbackDays: 90
    });
    const recImpl = buildRecoveryImplicationFromContexts(recoveryPack);
    if (!recImpl.abstained && recImpl.implication) {
      extras.push(
        discoveryStub({
          kind: 'disc_p7_recovery_context',
          nature: 'now',
          family: 'recovery',
          title:
            recImpl.recoveryKind === 'closely_reexposed'
              ? 'Exposition : même groupe réexposé rapidement'
              : recImpl.recoveryKind === 'return_after_unusual_gap'
                ? 'Exposition : reprise après un intervalle inhabituel'
                : 'Exposition musculaire : rythme en évolution',
          body: [
            recImpl.implication.text,
            recImpl.advice?.text || null,
            (recImpl.limits || []).slice(0, 2).join(' ')
          ]
            .filter(Boolean)
            .join(' '),
          evidence: recImpl.focus
            ? `${recImpl.focus.label} · ${recImpl.focus.kind} · écart ${recImpl.focus.recentGapDays ?? '?'} j.`
            : 'recovery_context',
          metrics: {
            p7: { ...recImpl, visible: true },
            recoveryKind: recImpl.recoveryKind,
            sportKnowledgeRefs: recImpl.sportKnowledgeRefs,
            informativeValue: recImpl.recoveryKind === 'closely_reexposed' ? 88 : 82,
            observedValues: recImpl.focus
              ? [
                  { id: 'recentGapDays', value: recImpl.focus.recentGapDays, unit: 'days' },
                  { id: 'habitGapDays', value: recImpl.focus.habitGapDays, unit: 'days' },
                  { id: 'exposureCount', value: recImpl.focus.exposureCount, unit: 'count' }
                ]
              : []
          }
        })
      );
    } else {
      recoveryAbstention = recImpl;
    }
  }

  // Tranche 2-B — scénario 1× vs 2× / semaine (enrichi indices comportementaux si fournis)
  if (snapshot && window?.end && (voiceKey === 'month' || voiceKey === 'week')) {
    const scen = buildFamilyFrequencyScenario({
      snapshot,
      window,
      getExerciseNameById,
      horizonWeeks: voiceKey === 'week' ? 4 : 6,
      plannedFamilyWeekly,
      programHistoricallyReconstructible,
      behavioralHints: bx.behavioralHints || null
    });
    if (!scen.abstained && scen.projection) {
      extras.push(
        discoveryStub({
          kind: 'disc_p7_program_frequency_scenario',
          nature: 'trajectory',
          family: 'projection',
          title: 'Scénario : 1 vs 2 expositions / semaine (famille musculaire)',
          body: [
            scen.implication?.text,
            (scen.layers?.conditions || []).slice(0, 2).join(' · '),
            (scen.limits || []).slice(0, 2).join(' ')
          ]
            .filter(Boolean)
            .join(' '),
          evidence: scen.layers?.observedPractice
            ? `${scen.layers.observedPractice.label} · ≈${formatRateFr(scen.layers.observedPractice.ratePerWeek)}/sem.`
            : 'scenario_1_vs_2',
          metrics: {
            p7: { ...scen, visible: true },
            projection: scen.projection,
            sportKnowledgeRefs: scen.sportKnowledgeRefs,
            informativeValue: 84,
            observedValues: [
              {
                id: 'observedRate',
                value: scen.layers?.observedPractice?.ratePerWeek,
                unit: 'exposures/week'
              },
              {
                id: 'scenario1',
                value: scen.projection.scenarios?.[0]?.expectedValue,
                unit: 'occasions'
              },
              {
                id: 'scenario2',
                value: scen.projection.scenarios?.[1]?.expectedValue,
                unit: 'occasions'
              }
            ]
          }
        })
      );
    } else {
      scenarioAbstention = scen;
    }
  }

  // Tranche 3 — intelligence comportementale (empreinte + raisonnement multidimensionnel)
  if (
    snapshot &&
    window?.end &&
    (voiceKey === 'week' || voiceKey === 'month' || voiceKey === 'today')
  ) {
    footprint = buildBehavioralFootprint({
      snapshot,
      window,
      getExerciseNameById,
      identity,
      confirmedMissEpisodes: bx.confirmedMissEpisodes || null
    });
    behavioralPack = interpretBehavioralSituation({
      footprint,
      qualifiedEvents,
      episode: bx.episode || null,
      justification: bx.justification || null,
      resumeObserved: Boolean(bx.resumeObserved),
      loadIntensifiedBefore: Boolean(bx.loadIntensifiedBefore),
      familySkew: bx.familySkew || null,
      userObjective,
      openEnd
    });
    // Si aucune preuve d’épisode n’est fournie, ne pas forcer une carte :
    // l’empreinte reste disponible dans meta pour consommation ultérieure.
    const hasEpisodeSignal =
      Boolean(bx.episode) ||
      Boolean(bx.resumeObserved) ||
      (qualSummary &&
        (qualSummary.mayInterpretMissed ||
          qualSummary.hasPostponedRealized ||
          qualSummary.hasUnknownCoverage));
    if (hasEpisodeSignal && behavioralPack && !behavioralPack.abstained && behavioralPack.implication) {
      extras.push(
        discoveryStub({
          kind: 'disc_p7_behavioral_intelligence',
          nature: 'now',
          family: 'rythme',
          title:
            behavioralPack.pathTag === 'resume_after_interruption'
              ? 'Comportement : reprise après interruption'
              : behavioralPack.pathTag === 'fragile_resume_profile'
                ? 'Comportement : vigilance sur la durée de reprise'
                : behavioralPack.pathTag === 'postponed_realized'
                  ? 'Comportement : report réalisé vs absence'
                  : behavioralPack.pathTag === 'localized_family'
                    ? 'Comportement : absences localisées sur une famille'
                    : behavioralPack.pathTag === 'interruption_after_load'
                      ? 'Comportement : interruption après intensification'
                      : 'Comportement : lecture multidimensionnelle',
          body: [
            behavioralPack.implication.text,
            behavioralPack.advice?.text || null,
            (behavioralPack.limits || []).slice(0, 2).join(' ')
          ]
            .filter(Boolean)
            .join(' '),
          evidence: behavioralPack.pathTag || 'behavioral_v3',
          metrics: {
            p7: { ...behavioralPack, visible: true },
            behavioralPath: behavioralPack.pathTag,
            dimensions: behavioralPack.dimensions,
            normalities: behavioralPack.normalities,
            confrontation: behavioralPack.confrontation,
            editorialIntents: behavioralPack.editorialIntents,
            footprintReady: footprint?.ready,
            sportKnowledgeRefs: behavioralPack.sportKnowledgeRefs,
            informativeValue: 90,
            observedValues: [
              {
                id: 'missedCount',
                value: bx.episode?.missedCount ?? qualSummary?.confirmedMisses ?? null,
                unit: 'sessions'
              },
              {
                id: 'trajectory',
                value: footprint?.dynamics?.trajectory?.label || null,
                unit: 'label'
              }
            ]
          }
        })
      );
    } else if (hasEpisodeSignal && behavioralPack?.abstained) {
      behavioralAbstention = behavioralPack;
    }
  }

  const merged = [...enriched, ...extras.filter((x) => x && x.kind)];

  // Tranche 2-C — arbitrage multi-conseils (§11.2), enrichi contextuellement v3
  const arb = applyAdviceArbitration(merged, {
    userObjective,
    voiceKey,
    resumeObserved: Boolean(bx.resumeObserved),
    healthConstraint:
      bx.justification === 'illness' ||
      bx.justification === 'maladie' ||
      bx.justification === 'pain' ||
      bx.justification === 'douleur',
    loadIntensifiedBefore: Boolean(bx.loadIntensifiedBefore),
    obsoleteAdviceCodes: Array.isArray(bx.obsoleteAdviceCodes)
      ? bx.obsoleteAdviceCodes
      : null
  });

  // Relations structurées inter-cartes (populations / Δ), avant split discoveries/extras
  const related = applyP7DiscoveryRelations(arb.discoveries);

  return {
    discoveries: related.discoveries.slice(0, enriched.length),
    extras: related.discoveries.slice(enriched.length),
    identity,
    footprint,
    behavioral: behavioralPack,
    recoveryPack,
    arbitration: arb.arbitration,
    discoveryRelations: related.relations,
    meta: {
      volumeImplicationAttached,
      outlierAttached,
      regularityCase:
        related.discoveries.find((e) => e.kind === 'disc_p7_adaptive_regularity')?.metrics
          ?.regularityCase || null,
      projectionAttached: related.discoveries.some((e) => e.kind === 'disc_p7_practice_projection'),
      recoveryAttached: related.discoveries.some((e) => e.kind === 'disc_p7_recovery_context'),
      programScenarioAttached: related.discoveries.some(
        (e) => e.kind === 'disc_p7_program_frequency_scenario'
      ),
      behavioralAttached: related.discoveries.some(
        (e) => e.kind === 'disc_p7_behavioral_intelligence'
      ),
      interCardRelations: related.relations.length,
      regularityAbstention,
      recoveryAbstention,
      scenarioAbstention,
      behavioralAbstention,
      arbitrationAbstained: Boolean(arb.arbitration?.abstained),
      asOf: window?.end || null
    }
  };
}

/**
 * Remplit le bloc p7Prep du pipeline (remplace le stub P6).
 */
export function buildP7ActionabilityFromDiscoveries(discoveries = []) {
  const refs = [];
  const implications = [];
  const projections = [];
  const advice = [];
  const followUps = [];
  const contraindications = [];
  let arbitration = null;

  for (const d of discoveries || []) {
    const p7 = d?.metrics?.p7;
    if (d?.metrics?.p7Arbitration && !arbitration) {
      arbitration = d.metrics.p7Arbitration;
    }
    if (!p7) continue;
    (p7.sportKnowledgeRefs || []).forEach((r) => {
      if (r?.id && !refs.some((x) => x.id === r.id)) refs.push(r);
    });
    if (p7.implication) implications.push(p7.implication);
    if (p7.projection) projections.push(p7.projection);
    if (p7.advice && p7.advicePublished !== false) advice.push(p7.advice);
    (p7.followUpIndicators || []).forEach((f) => {
      if (!followUps.includes(f)) followUps.push(f);
    });
    (p7.sportKnowledgeRefs || []).forEach((r) => {
      (r.prohibited || []).forEach((p) => {
        if (!contraindications.includes(p)) contraindications.push(p);
      });
    });
  }

  if (arbitration?.published?.length) {
    arbitration.published.forEach((a) => {
      if (a?.text && !advice.some((x) => x.text === a.text)) {
        advice.push({ type: a.type, text: a.text, conditions: a.conditions || [] });
      }
    });
  }

  return {
    schema: 'momentum.p7ActionabilityPrep.v1',
    descriptiveConsequences: implications,
    conditionalConsequences: projections,
    continuityHypotheses: projections.filter(
      (p) => p?.id === 'proj.practice_continuity' || p?.id === 'proj.family_frequency_1_vs_2'
    ),
    interventionOptions: advice,
    followUpIndicators: followUps,
    contraindications,
    sportKnowledgeRefs: refs,
    arbitration: arbitration || null,
    limit:
      'P7 autorise implications et scénarios conditionnels traçables. Interdit : gains corporels chiffrés, blessure, fatigue diagnostiquée, motivation inventée.'
  };
}

export function parisTodayYmdSafe() {
  try {
    return parisTodayYmd();
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}
