/**
 * P7 — Raisonnement comportemental multidimensionnel.
 * Dimensions indépendantes (pas de score unique de gravité).
 * Confrontation de preuves : faits / signaux / inconnues / hypothèses ouvertes.
 */

import {
  EVENT_QUALIFICATION,
  summarizeQualificationSet
} from './p7EventQualification';
import { CLAIM_TYPE } from './analyticalClaim';
import { getSportingKnowledgeRule, isRuleCurrentlyValid } from './sportingKnowledgeRules';

const P7_SCHEMA = 'momentum.p7Actionability.v1';

function ruleRef(id) {
  const rule = getSportingKnowledgeRule(id);
  if (!rule || !isRuleCurrentlyValid(rule)) return null;
  return {
    id: rule.id,
    version: rule.version,
    status: rule.status,
    statement: rule.statement,
    conditions: rule.conditions,
    limitations: rule.limitations
  };
}

function empty(reason) {
  return {
    schema: P7_SCHEMA,
    claimType: CLAIM_TYPE.SPORTING_IMPLICATION,
    abstained: true,
    abstainReason: reason,
    implication: null,
    advice: null,
    dimensions: null,
    normalities: null,
    confrontation: null,
    editorialIntents: [],
    layer: 'p7',
    visible: false
  };
}

/**
 * Quatre formes de normalité — coexistent, ne s’annulent pas.
 */
export function assessFourNormalities({
  footprint = null,
  episode = null,
  justification = null,
  userObjective = null,
  familySkew = null
} = {}) {
  const traj = footprint?.dynamics?.trajectory?.label;
  const resume = footprint?.resilience?.fromConfirmedMisses ||
    footprint?.resilience?.fromQuietStretches;
  const missed = episode?.missedCount || 0;
  const typicallyProlongs = resume?.typicallyProlongs;
  const immediateShare = resume?.immediateResumeShare;

  // Statistique : inhabituel vs habitudes personnelles
  let statistical = { label: 'undetermined', evidence: [] };
  if (resume?.ready && Number.isFinite(immediateShare)) {
    if (missed <= 1 && immediateShare >= 0.7) {
      statistical = {
        label: 'unusual_if_prolongs',
        evidence: [
          `Reprises historiquement rapides (part immédiate ≈${Math.round(immediateShare * 100)} %).`
        ]
      };
    } else if (typicallyProlongs && missed >= 1) {
      statistical = {
        label: 'compatible_with_habit',
        evidence: [
          'Interruptions prolongées déjà fréquentes dans l’historique empirique.'
        ]
      };
    } else if (missed >= 3 && !typicallyProlongs && resume.ready) {
      statistical = {
        label: 'unusual',
        evidence: [
          `Durée actuelle (${missed}) au-delà du profil médian (~${resume.medianQuietDays}).`
        ]
      };
    } else {
      statistical = {
        label: 'insufficient_contrast',
        evidence: ['Contraste statistique limité ou effectif faible.']
      };
    }
  }

  if (traj === 'descending' && missed >= 1) {
    statistical.evidence.push('Trajectoire de fréquence descendante récente.');
  }
  if (traj === 'ascending' && missed >= 1) {
    statistical.evidence.push('Trajectoire ascendante récente — l’écart interrompt une amélioration.');
  }

  const sporting = {
    label:
      familySkew?.underrepresented
        ? 'possibly_imbalanced'
        : missed >= 3
          ? 'continuity_at_risk'
          : 'limited_immediate_impact',
    evidence: familySkew?.underrepresented
      ? [
          `Famille « ${familySkew.family} » sous-représentée (adhérence locale ≈${familySkew.rateLabel}).`
        ]
      : [
          missed >= 3
            ? 'Plusieurs absences confirmées : continuité du programme potentiellement affectée.'
            : 'Conséquence sportive immédiate limitée si reprise prochaine.'
        ]
  };

  let contextual = { label: 'unknown_context', evidence: [] };
  if (justification === 'illness' || justification === 'maladie') {
    contextual = {
      label: 'contextually_understandable',
      evidence: ['Motif maladie renseigné : interruption contextualisée, pas jugement de discipline.']
    };
  } else if (justification === 'pain' || justification === 'douleur') {
    contextual = {
      label: 'contextually_understandable',
      evidence: ['Douleur déclarée : prudence sur les conseils de reprise.']
    };
  } else if (justification) {
    contextual = {
      label: 'partially_explained',
      evidence: [`Motif renseigné : ${justification}.`]
    };
  } else if (episode?.qualification === EVENT_QUALIFICATION.POSTPONED_REALIZED) {
    contextual = {
      label: 'scheduling_issue',
      evidence: ['Report réalisé : problème de calendrier plutôt que volume perdu.']
    };
  } else {
    contextual = {
      label: 'cause_unknown',
      evidence: ['Aucun motif renseigné — ne pas inférer un manque de motivation.']
    };
  }

  const strategic = {
    label: userObjective
      ? familySkew?.underrepresented
        ? 'may_conflict_with_objective'
        : 'objective_known_neutral'
      : 'objective_absent',
    evidence: userObjective
      ? [`Objectif explicite : ${userObjective}.`]
      : ['Aucun objectif sportif explicitement enregistré — pas d’objectif inventé.']
  };

  return { statistical, sporting, contextual, strategic };
}

/**
 * Sept dimensions indépendantes — labels ordinaux, pas notes /100.
 */
export function assessIndependentDimensions({
  footprint = null,
  episode = null,
  justification = null,
  resumeObserved = false,
  loadIntensifiedBefore = false,
  familySkew = null,
  qualificationSummary = null
} = {}) {
  const resume =
    footprint?.resilience?.fromConfirmedMisses ||
    footprint?.resilience?.fromQuietStretches;
  const missed = episode?.missedCount || 0;
  const traj = footprint?.dynamics?.trajectory?.label;
  const mayMiss = qualificationSummary?.mayInterpretMissed !== false;

  if (qualificationSummary?.hasUnknownCoverage && !mayMiss) {
    return {
      singularity: { level: 'abstain', note: 'Couverture insuffisante.' },
      persistence: { level: 'abstain' },
      consequence: { level: 'abstain' },
      recidivism: { level: 'undetermined' },
      resumeDifficulty: { level: 'undetermined' },
      interventionRelevance: { level: 'none', note: 'Abstention d’interprétation d’absence.' },
      confidenceInFinding: { level: 'low' },
      confidenceInExplanation: { level: 'none' }
    };
  }

  let singularity = 'moderate';
  if (resume?.ready && resume.immediateResumeShare >= 0.7 && missed >= 2) {
    singularity = 'high';
  } else if (resume?.typicallyProlongs) {
    singularity = 'low';
  } else if (traj === 'descending') {
    singularity = 'moderate_to_high';
  }

  let persistence = 'low';
  if (missed >= 3) persistence = 'high';
  else if (missed === 2) persistence = 'moderate';
  else if (traj === 'descending' && missed >= 1) persistence = 'emerging';

  let consequence = 'limited';
  if (familySkew?.underrepresented) consequence = 'localized';
  else if (missed >= 3) consequence = 'moderate_continuity';
  if (justification === 'illness' || justification === 'maladie') {
    consequence = 'quantitative_only';
  }

  let recidivism = 'undetermined';
  if (resume?.ready && resume.prolongShare != null) {
    recidivism = resume.prolongShare >= 0.4 ? 'elevated_historical' : 'low_historical';
  }

  let resumeDifficulty = 'undetermined';
  if (resumeObserved) resumeDifficulty = 'already_resumed';
  else if (resume?.ready) {
    resumeDifficulty =
      resume.typicallyProlongs || (resume.immediateResumeShare != null && resume.immediateResumeShare < 0.35)
        ? 'historically_difficult'
        : 'historically_quick';
  }

  let intervention = 'observe';
  if (resumeObserved) intervention = 'consolidate_resume';
  else if (
    justification === 'illness' ||
    justification === 'maladie' ||
    justification === 'douleur' ||
    justification === 'pain'
  ) {
    intervention = 'protect_health';
  } else if (resumeDifficulty === 'historically_difficult' && missed >= 1) {
    intervention = 'prevent_prolongation';
  } else if (familySkew?.underrepresented) {
    intervention = 'examine_local_structure';
  } else if (loadIntensifiedBefore && missed >= 2) {
    intervention = 'examine_sustainability';
  } else if (singularity === 'high' && missed >= 3) {
    intervention = 'preserve_routine';
  } else if (missed <= 1 && singularity !== 'high') {
    intervention = 'none_urgent';
  }

  const confidenceFinding =
    mayMiss && missed >= 1 ? (resume?.ready ? 'high' : 'moderate') : 'low';
  let confidenceExplanation = 'low';
  if (justification) confidenceExplanation = 'moderate';
  if (loadIntensifiedBefore && !justification) confidenceExplanation = 'hypothesis_only';
  if (!justification && !loadIntensifiedBefore) confidenceExplanation = 'very_low';

  return {
    singularity: { level: singularity },
    persistence: { level: persistence },
    consequence: { level: consequence },
    recidivism: { level: recidivism },
    resumeDifficulty: { level: resumeDifficulty },
    interventionRelevance: { level: intervention },
    confidenceInFinding: { level: confidenceFinding },
    confidenceInExplanation: { level: confidenceExplanation }
  };
}

/**
 * Confrontation multifactorielle — facteurs qui renforcent / atténuent / contredisent.
 */
export function confrontBehavioralEvidence({
  facts = [],
  references = [],
  signals = [],
  unknowns = [],
  aggravating = [],
  attenuating = [],
  contradictions = [],
  openHypotheses = [],
  observedConsequences = [],
  conditionalConsequences = [],
  orientation = null
} = {}) {
  return {
    factsEstablished: facts,
    individualReferences: references,
    indirectSignals: signals,
    reinforcing: aggravating,
    attenuating,
    contradictory: contradictions,
    openHypotheses,
    unknowns,
    observedConsequences,
    conditionalConsequences,
    defendableOrientation: orientation,
    note:
      'Confiance dans le constat ≠ confiance dans l’explication. Pas de causalité forcée par coïncidence.'
  };
}

function buildConfrontationFromContext(ctx) {
  const facts = [];
  const refs = [];
  const signals = [];
  const unknowns = [];
  const aggravating = [];
  const attenuating = [];
  const contradictions = [];
  const openHypotheses = [];
  const observed = [];
  const conditional = [];

  const ep = ctx.episode || {};
  const missed = ep.missedCount || 0;
  if (missed >= 1 && ctx.qualificationSummary?.mayInterpretMissed) {
    facts.push(`${missed} absence(s) confirmée(s) sur la séquence analysée.`);
  }
  if (ctx.resumeObserved) {
    facts.push('Séances de reprise documentées après l’interruption.');
  }
  if (ctx.justification) {
    facts.push(`Motif renseigné : ${ctx.justification}.`);
  } else if (ctx.qualificationSummary?.mayInterpretMissed) {
    unknowns.push('Motif exact de l’interruption inconnu.');
  }

  const resume =
    ctx.footprint?.resilience?.fromConfirmedMisses ||
    ctx.footprint?.resilience?.fromQuietStretches;
  if (resume?.ready) {
    refs.push(
      `Profil de reprise empirique : part immédiate ≈${Math.round((resume.immediateResumeShare || 0) * 100)} % · médiane ~${resume.medianQuietDays} · n=${resume.episodeCount}.`
    );
    if (resume.typicallyProlongs) {
      aggravating.push('Historique de reprises difficiles / interruptions souvent prolongées.');
    } else if (resume.immediateResumeShare >= 0.7) {
      attenuating.push('Reprises historiquement rapides après un écart.');
    }
  } else {
    unknowns.push('Profil de reprise encore indéterminé (effectif insuffisant).');
  }

  const traj = ctx.footprint?.dynamics?.trajectory;
  if (traj?.label === 'descending') {
    aggravating.push('Trajectoire de fréquence descendante (régime antérieur plus élevé).');
  } else if (traj?.label === 'ascending') {
    attenuating.push('Amélioration récente de la régularité avant l’écart.');
    aggravating.push('L’écart survient alors que les nouvelles habitudes sont encore récentes.');
  }

  if (ctx.loadIntensifiedBefore) {
    signals.push('Intensification de charge / difficulté déclarée avant l’interruption.');
    openHypotheses.push({
      id: 'sustainability_strain',
      status: 'open',
      text:
        'Difficulté à maintenir la nouvelle charge — hypothèse à examiner, pas une causalité établie.'
    });
  }

  if (ctx.justification === 'illness' || ctx.justification === 'maladie') {
    attenuating.push('Maladie renseignée : relativise l’hypothèse de désengagement.');
    contradictions.push(
      'Conséquence quantitative possible vs jugement comportemental non justifié.'
    );
  }

  if (ctx.familySkew?.underrepresented) {
    facts.push(
      `Absences concentrées sur la famille « ${ctx.familySkew.family} » alors que d’autres familles restent maintenues.`
    );
    observed.push('Déséquilibre de réalisation entre familles de séances (documenté).');
    conditional.push(
      'Écart de développement éventuel si l’objectif est un équilibre — non affirmé comme déficit physiologique.'
    );
  }

  if (ctx.qualificationSummary?.hasPostponedRealized) {
    attenuating.push('Report(s) réalisé(s) : volume potentiellement préservé.');
    openHypotheses.push({
      id: 'calendar_mismatch',
      status: 'open',
      text: 'Inadéquation calendaire plutôt que baisse d’investissement sportif.'
    });
  }

  if (ctx.resumeObserved) {
    attenuating.push('Reprise déjà constatée : alerte de prolongation devenue moins pertinente.');
  }

  let orientation = null;
  const dim = ctx.dimensions || {};
  const ir = dim.interventionRelevance?.level;
  if (ir === 'protect_health') {
    orientation =
      'Priorité à la santé : ne pas pousser une reprise forcée tant que le motif (maladie/douleur) reste pertinent.';
  } else if (ir === 'consolidate_resume') {
    orientation =
      'Consolider le rythme retrouvé sans surcompenser le volume manqué.';
  } else if (ir === 'prevent_prolongation') {
    orientation =
      'Limiter la durée de l’interruption ; une séance temporairement allégée peut être plus pertinente qu’attendre des conditions idéales.';
  } else if (ir === 'examine_sustainability') {
    orientation =
      'Examiner la soutenabilité de la charge récente plutôt que de renforcer uniquement la discipline.';
  } else if (ir === 'examine_local_structure') {
    orientation =
      'Examiner la structure / le positionnement des séances de la famille concernée, pas seulement la régularité globale.';
  } else if (ir === 'preserve_routine') {
    orientation =
      'Préserver la routine démontrée ; reprise adaptée plutôt que rattrapage intégral.';
  } else if (ir === 'none_urgent') {
    orientation =
      'Pas de recommandation urgente : observer la prochaine séance pour confirmer un écart ponctuel.';
  }

  return confrontBehavioralEvidence({
    facts,
    references: refs,
    signals,
    unknowns,
    aggravating,
    attenuating,
    contradictions,
    openHypotheses,
    observedConsequences: observed,
    conditionalConsequences: conditional,
    orientation
  });
}

function pickEditorialIntents(dimensions, ctx) {
  const intents = [];
  const ir = dimensions?.interventionRelevance?.level;
  if (ctx.resumeObserved) intents.push('consolider');
  if (ctx.justification === 'illness' || ctx.justification === 'pain' || ctx.justification === 'douleur') {
    intents.push('proteger');
  }
  if (dimensions?.singularity?.level === 'high') intents.push('alerter');
  else if (ir === 'none_urgent') intents.push('relativiser');
  if (ctx.loadIntensifiedBefore) intents.push('contextualiser');
  if (ctx.footprint?.dynamics?.trajectory?.label === 'ascending') intents.push('encourager');
  if (ir === 'examine_sustainability' || ir === 'examine_local_structure') intents.push('reorienter');
  if (dimensions?.confidenceInExplanation?.level === 'very_low') {
    intents.push('suspendre_jugement');
  }
  if (!intents.length) intents.push('contextualiser');
  return [...new Set(intents)];
}

function composeImplicationText(ctx, dimensions, normalities, confrontation) {
  const parts = [];
  const missed = ctx.episode?.missedCount || 0;
  const traj = ctx.footprint?.dynamics?.trajectory?.label;

  if (!ctx.qualificationSummary?.mayInterpretMissed) {
    return (
      confrontation.unknowns?.[0] ||
      'Couverture insuffisante : pas d’interprétation comportementale d’absence confirmée. Analyse limitée à la fréquence enregistrée si disponible.'
    );
  }

  // Observation + comparaison
  if (ctx.resumeObserved) {
    parts.push(
      `Après une interruption (${missed || 'plusieurs'} absence(s) confirmée(s)), des séances de reprise sont documentées. Le risque de prolongation immédiate n’est plus le sujet principal.`
    );
  } else if (
    dimensions.resumeDifficulty?.level === 'historically_difficult' &&
    missed >= 1
  ) {
    parts.push(
      missed === 1
        ? 'Bien que l’interruption ne concerne actuellement qu’une seule séance confirmée, ton historique montre que la difficulté apparaît surtout au moment de reprendre.'
        : `Ces ${missed} absences confirmées s’inscrivent dans un profil où les interruptions se prolongent souvent.`
    );
  } else if (
    dimensions.singularity?.level === 'high' ||
    dimensions.singularity?.level === 'moderate_to_high'
  ) {
    parts.push(
      missed >= 3
        ? `Ces ${missed} absences consécutives confirmées représentent une rupture notable par rapport à tes habitudes de reprise.`
        : 'Cet écart confirmé est inhabituel au regard de ta régularité / de tes reprises historiques.'
    );
  } else if (normalities.statistical?.label === 'compatible_with_habit') {
    parts.push(
      'Cette interruption n’est pas particulièrement inhabituelle au regard de ton historique. Cela ne la rend pas pour autant optimale pour tes objectifs.'
    );
  } else {
    parts.push(
      missed <= 1
        ? 'Cette absence confirmée constitue un écart ponctuel au regard des données disponibles.'
        : `Cette séquence de ${missed} absences confirmées est observable.`
    );
  }

  if (traj === 'ascending' && !ctx.resumeObserved) {
    parts.push(
      'Elle interrompt une dynamique d’amélioration récente : l’écart mérite attention sans effacer les gains déjà démontrés.'
    );
  } else if (traj === 'descending') {
    parts.push(
      'Elle s’inscrit dans une trajectoire de fréquence descendante par rapport à une période antérieure plus élevée — même si le taux actuel peut coïncider avec un autre profil en amélioration.'
    );
  }

  // Contexte / contradictions
  if (ctx.justification === 'illness' || ctx.justification === 'maladie') {
    parts.push(
      'Le motif maladie contextualise l’interruption : conséquence quantitative possible, sans révision disciplinaire de ton profil.'
    );
  } else if (ctx.loadIntensifiedBefore) {
    parts.push(
      'Une intensification de charge / difficulté précède l’interruption : l’hypothèse de soutenabilité est pertinente, sans causalité établie.'
    );
  } else if (confrontation.unknowns?.length) {
    parts.push('L’origine exacte reste indéterminée.');
  }

  if (ctx.familySkew?.underrepresented) {
    parts.push(
      `Les absences se concentrent sur « ${ctx.familySkew.family} » alors que d’autres familles restent davantage respectées — difficulté potentiellement locale, pas un désengagement général.`
    );
  }

  if (ctx.qualificationSummary?.hasPostponedRealized) {
    parts.push(
      'Des reports réalisés indiquent plutôt un décalage calendaire qu’une perte nette de volume.'
    );
  }

  // Orientation
  if (confrontation.defendableOrientation) {
    parts.push(confrontation.defendableOrientation);
  }

  // Limite
  if (dimensions.confidenceInExplanation?.level === 'very_low' || dimensions.confidenceInExplanation?.level === 'hypothesis_only') {
    parts.push(
      'Confiance élevée possible sur le constat, faible sur l’explication.'
    );
  }

  return parts.filter(Boolean).join(' ');
}

/**
 * Interprétation principale d’une situation comportementale (parcours A–F).
 */
export function interpretBehavioralSituation({
  footprint = null,
  qualifiedEvents = [],
  episode = null,
  justification = null,
  resumeObserved = false,
  loadIntensifiedBefore = false,
  familySkew = null,
  userObjective = null,
  openEnd = false
} = {}) {
  const rule = ruleRef('sk.adaptive_regularity_tolerance');
  const qualificationSummary = summarizeQualificationSet(qualifiedEvents);

  // Path B — couverture inconnue : s’abstenir d’absence comportementale
  if (
    qualificationSummary.hasUnknownCoverage &&
    !qualificationSummary.mayInterpretMissed &&
    !resumeObserved
  ) {
    return {
      ...empty('insufficient_miss_proof'),
      qualificationSummary,
      confrontation: confrontBehavioralEvidence({
        unknowns: [
          'Absence d’enregistrement sans plan fiable : réalisation inconnue.',
          'Pas d’interprétation comportementale d’une séance manquée.'
        ],
        orientation:
          'Conserver le dernier niveau d’adhérence confirmé ; conclusions récentes provisoires.'
      }),
      editorialIntents: ['suspendre_jugement'],
      limits: [
        'Si la provenance ne démontre pas l’absence, P7 s’abstient.',
        openEnd ? 'Fenêtre encore ouverte.' : null
      ].filter(Boolean)
    };
  }

  // Path B — report réalisé sans absence nette
  if (
    qualificationSummary.hasPostponedRealized &&
    !qualificationSummary.mayInterpretMissed &&
    (episode?.missedCount || 0) < 1
  ) {
    const confrontation = confrontBehavioralEvidence({
      facts: ['Séance(s) reportée(s) et réalisée(s).'],
      attenuating: ['Volume potentiellement maintenu malgré le décalage.'],
      openHypotheses: [
        {
          id: 'calendar_mismatch',
          status: 'open',
          text: 'Jours de programmation peut-être mal adaptés.'
        }
      ],
      orientation:
        'Modifier le positionnement des séances plutôt qu’augmenter l’investissement sportif.'
    });
    return {
      schema: P7_SCHEMA,
      claimType: CLAIM_TYPE.SPORTING_IMPLICATION,
      abstained: false,
      abstainReason: null,
      pathTag: 'postponed_realized',
      implication: {
        code: 'calendar_vs_sport_adherence',
        text: confrontation.defendableOrientation
          ? `Adhérence calendaire et adhérence sportive divergent. ${confrontation.defendableOrientation}`
          : 'Report réalisé : problème de planification plutôt que d’absence sportive.'
      },
      advice: {
        type: 'continuity',
        code: 'reposition_sessions',
        text: 'Réduire l’écart entre programme théorique et fonctionnement réel, en préservant le volume déjà tenu.',
        conditions: ['reports_realizes_documentes']
      },
      dimensions: assessIndependentDimensions({
        footprint,
        episode: { missedCount: 0 },
        justification,
        resumeObserved,
        qualificationSummary
      }),
      normalities: assessFourNormalities({
        footprint,
        episode,
        justification,
        userObjective,
        familySkew
      }),
      confrontation,
      editorialIntents: ['reorienter', 'contextualiser'],
      qualificationSummary,
      sportKnowledgeRefs: rule ? [rule] : [],
      limits: ['Report ≠ absence sportive automatique.', ...(rule?.limitations || [])],
      layer: 'p7',
      visible: true
    };
  }

  const ep = episode || {
    missedCount: qualificationSummary.confirmedMisses || 0,
    status: resumeObserved ? 'closed' : 'open'
  };

  if (!qualificationSummary.mayInterpretMissed && (ep.missedCount || 0) < 1 && !resumeObserved) {
    return empty('no_confirmed_miss_episode');
  }

  const dimensions = assessIndependentDimensions({
    footprint,
    episode: ep,
    justification,
    resumeObserved,
    loadIntensifiedBefore,
    familySkew,
    qualificationSummary
  });
  const normalities = assessFourNormalities({
    footprint,
    episode: ep,
    justification,
    userObjective,
    familySkew
  });
  const ctx = {
    footprint,
    episode: ep,
    justification,
    resumeObserved,
    loadIntensifiedBefore,
    familySkew,
    qualificationSummary,
    dimensions
  };
  const confrontation = buildConfrontationFromContext(ctx);
  const intents = pickEditorialIntents(dimensions, ctx);
  const text = composeImplicationText(ctx, dimensions, normalities, confrontation);

  let advice = null;
  const ir = dimensions.interventionRelevance?.level;
  if (ir === 'protect_health') {
    advice = {
      type: 'recovery',
      code: 'health_first_resume',
      text:
        'Reprendre seulement lorsque l’état le permet ; ne pas forcer le respect du programme au détriment de la santé.',
      conditions: ['motif_sante_renseigne']
    };
  } else if (ir === 'consolidate_resume') {
    advice = {
      type: 'continuity',
      code: 'consolidate_resume',
      text:
        'Consolider le rythme retrouvé. Le volume n’a pas besoin d’atteindre immédiatement le niveau antérieur.',
      conditions: ['reprise_documentee']
    };
  } else if (ir === 'prevent_prolongation') {
    advice = {
      type: 'continuity',
      code: 'limit_interruption_duration',
      text:
        'Pour toi, l’enjeu principal est de limiter la durée de l’interruption — éventuellement via une séance temporairement allégée.',
      conditions: ['profil_reprise_difficile_empirique']
    };
  } else if (ir === 'examine_sustainability') {
    advice = {
      type: 'progression',
      code: 'review_load_sustainability',
      text:
        'Envisager une reprise à un volume plus proche de celui maintenu avant l’intensification, avant de remonter la charge.',
      conditions: ['intensification_precedant_interruption', 'hypothese_non_causale']
    };
  } else if (ir === 'examine_local_structure') {
    advice = {
      type: 'continuity',
      code: 'local_session_structure',
      text:
        'Examiner la structure et le positionnement des séances de la famille concernée plutôt qu’une régularité générale indistincte.',
      conditions: ['absences_localisees_famille']
    };
  } else if (ir === 'preserve_routine') {
    advice = {
      type: 'continuity',
      code: 'preserve_routine_no_catchup',
      text:
        'Retrouver le rythme habituel si l’état le permet, sans chercher à rattraper immédiatement tout le travail manqué.',
      conditions: ['rupture_inhabituelle']
    };
  }

  // Obsolescence : si reprise, masquer conseil de prévention de prolongation
  if (resumeObserved && advice?.code === 'limit_interruption_duration') {
    advice = {
      type: 'continuity',
      code: 'consolidate_resume',
      text:
        'Consolider le rythme retrouvé. L’alerte de prolongation n’est plus le sujet principal.',
      conditions: ['reprise_documentee', 'conseil_prolongation_obsolete']
    };
  }

  return {
    schema: P7_SCHEMA,
    claimType: CLAIM_TYPE.SPORTING_IMPLICATION,
    abstained: false,
    abstainReason: null,
    pathTag: resumeObserved
      ? 'resume_after_interruption'
      : loadIntensifiedBefore
        ? 'interruption_after_load'
        : familySkew?.underrepresented
          ? 'localized_family'
          : dimensions.resumeDifficulty?.level === 'historically_difficult'
            ? 'fragile_resume_profile'
            : dimensions.resumeDifficulty?.level === 'historically_quick'
              ? 'resilient_profile'
              : 'generic_confirmed_miss',
    implication: {
      code: 'behavioral_multidim_interpretation',
      text
    },
    advice,
    dimensions,
    normalities,
    confrontation,
    editorialIntents: intents,
    qualificationSummary,
    sportKnowledgeRefs: rule ? [rule] : [],
    followUpIndicators: [
      resumeObserved ? 'resume_stability' : 'next_scheduled_session',
      'multi_temporal_refs'
    ],
    limits: [
      ...(rule?.limitations || []),
      'Dimensions indépendantes — pas de score global de discipline.',
      'Pas de causalité inventée à partir de coïncidences.',
      openEnd ? 'Fenêtre encore ouverte : lecture provisoire.' : null
    ].filter(Boolean),
    layer: 'p7',
    visible: true
  };
}

/**
 * Helpers de parcours A–F pour tests et démos contrôlées.
 */
export function buildPathAContrast(resilientFootprint, fragileFootprint, sharedEpisode) {
  const a = interpretBehavioralSituation({
    footprint: resilientFootprint,
    episode: sharedEpisode,
    qualifiedEvents: sharedEpisode.qualifiedEvents || [],
    justification: null,
    resumeObserved: false
  });
  const b = interpretBehavioralSituation({
    footprint: fragileFootprint,
    episode: sharedEpisode,
    qualifiedEvents: sharedEpisode.qualifiedEvents || [],
    justification: null,
    resumeObserved: false
  });
  return { resilient: a, fragile: b };
}
