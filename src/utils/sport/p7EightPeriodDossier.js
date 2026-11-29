/**
 * Dossier P7 compact — huit horizons, schéma momentum.p7EightPeriodDossier.v1.
 * Dérivé des paquets déjà calculés / publiés. Ne mute pas analyticalMemory.
 */

import { analysisEditionKey, ANALYSIS_EDITION_PARTS } from './analysisEdition';
import { downloadAnalysisJson } from './analysisExportDownload';
import { assessP7ImplicationAddedValue } from './p7ExplanatoryPresentation';

export const P7_DOSSIER_SCHEMA = 'momentum.p7EightPeriodDossier.v1';

export const EIGHT_PERIODS_P7 = Object.freeze([
  'today',
  '7d',
  '30d',
  '90d',
  '365d',
  'all',
  'custom',
  'month'
]);

const EXCLUDED = Object.freeze([
  'full_p6_cards',
  'full_inspections',
  'raw_garmin',
  'exercise_journals',
  'freeform_feedback_notes',
  'all_historical_events'
]);

function text(v, max = 480) {
  const s = String(v || '').trim();
  if (!s) return null;
  return s.length > max ? `${s.slice(0, max)}…` : s;
}

function compactRuleRefs(refs) {
  return (refs || [])
    .filter(Boolean)
    .map((r) => ({
      id: r.id || r.ruleId || null,
      version: r.version || null,
      domain: r.domain || null
    }));
}

function publicationLane(card) {
  if (!card) return 'unavailable';
  const role = card.role || card.p6Disposition || null;
  if (card.kind?.startsWith?.('disc_p7_') || card.metrics?.p7?.layer === 'p7') {
    if (card.metrics?.p7?.abstained) return 'p7_abstained';
    if (role === 'priority' || card.column) return 'p6_priority_with_p7';
    if (role === 'reserve') return 'catalogue_reserve';
    return 'p7_standalone';
  }
  if (card.metrics?.p7) {
    if (card.metrics.p7.abstained) return 'p7_on_p6_abstained';
    return 'p7_on_p6_card';
  }
  return 'p6_only';
}

function classifyP7Outcome(entry) {
  if (!entry) return 'not_calculated';
  if (entry.notCalculated) return 'not_calculated';
  if (entry.abstained) return 'abstained';
  if (entry.adviceSuppressed) return 'advice_suppressed_by_arbitration';
  if (entry.publishedPriority) return 'published_priority';
  if (entry.inCatalogue) return 'catalogue';
  if (entry.visibleOnP6Card) return 'visible_on_p6_card';
  if (entry.admissibleButNotSelected) return 'admissible_not_selected';
  if (entry.domRendered) return 'dom_rendered';
  if (entry.hasImplication) return 'admissible';
  return 'computed_undetermined';
}

function extractP7FromCard(card, { lane = null, provenance = null } = {}) {
  const p7 = card?.metrics?.p7 || null;
  const arbitration = card?.metrics?.p7Arbitration || null;
  const relations = card?.metrics?.discoveryRelations || null;
  const hasP7 = Boolean(p7) || String(card?.kind || '').startsWith('disc_p7_');
  if (!hasP7 && !relations?.length) return null;

  const implication = p7?.implication || null;
  const valueAdd = assessP7ImplicationAddedValue(card?.body, implication?.text);
  const outcome = classifyP7Outcome({
    abstained: Boolean(p7?.abstained),
    adviceSuppressed: Boolean(p7?.adviceSuppressedByArbitration),
    publishedPriority: lane === 'priority' || card?.role === 'priority',
    inCatalogue: lane === 'reserve' || card?.role === 'reserve',
    visibleOnP6Card: Boolean(p7) && !String(card?.kind || '').startsWith('disc_p7_'),
    hasImplication: Boolean(implication?.text),
    admissibleButNotSelected: card?.p6Disposition === 'source_retained',
    domRendered: provenance === 'published_rendered'
  });

  return {
    sourceDiscoveryId: card?.id || card?.publicationId || card?.kind || null,
    kind: card?.kind || null,
    title: text(card?.title, 160),
    conclusionKey: implication?.code || p7?.pathTag || card?.kind || null,
    claimType: p7?.claimType || null,
    observation: text(card?.body, 360),
    implication: implication
      ? {
          code: implication.code || null,
          text: text(implication.text, 400),
          addedValue: valueAdd,
          outlierDirection: p7?.outlierDirection || null
        }
      : null,
    advice: p7?.advice
      ? {
          type: p7.advice.type || null,
          text: text(p7.advice.text, 320),
          conditions: (p7.advice.conditions || []).slice(0, 6),
          published: p7.advicePublished !== false
        }
      : null,
    adviceSuppressedByArbitration: Boolean(p7?.adviceSuppressedByArbitration),
    projection: p7?.projection
      ? {
          horizonDays: p7.projection.horizonDays ?? null,
          expectedValue: p7.projection.expectedValue ?? null,
          uncertaintyStatus: p7.projection.uncertaintyStatus || null,
          assumptions: (p7.projection.assumptions || []).slice(0, 6),
          scenarios: (p7.projection.scenarios || []).slice(0, 4).map((s) => ({
            id: s.id || null,
            label: s.label || null,
            expectedValue: s.expectedValue ?? null,
            condition: text(s.condition, 160)
          }))
        }
      : null,
    abstained: Boolean(p7?.abstained),
    abstainReason: p7?.abstainReason || null,
    sportKnowledgeRefs: compactRuleRefs(p7?.sportKnowledgeRefs),
    limits: (p7?.limits || []).slice(0, 6).map((l) => text(l, 200)),
    dimensions: p7?.dimensions
      ? {
          singularity: p7.dimensions.singularity?.level || null,
          persistence: p7.dimensions.persistence?.level || null,
          consequence: p7.dimensions.consequence?.level || null,
          coverage: p7.dimensions.coverage?.level || null
        }
      : null,
    pathTag: p7?.pathTag || null,
    recoveryKind: p7?.recoveryKind || null,
    recoveryFocus: p7?.focus
      ? {
          kind: p7.focus.kind || null,
          label: p7.focus.label || null,
          text: text(p7.focus.text, 240)
        }
      : null,
    explanatoryChecks: p7?.explanatoryChecks || null,
    readingLevels: card?.metrics?.readingLevels || null,
    leadThesis: card?.metrics?.leadThesis || null,
    population: card?.metrics?.populationId || card?.metrics?.population || null,
    phenomenonId: card?.phenomenonId || card?.metrics?.phenomenonId || null,
    discoveryRelations: (relations || []).slice(0, 4).map((r) => ({
      type: r.type || null,
      editorial: text(r.editorial || r.note, 240),
      deltas: r.deltas || null,
      peerKind: r.peerKind || null,
      ok: r.ok !== false
    })),
    publication: {
      lane: lane || publicationLane(card),
      provenance: provenance || null,
      outcome,
      claimLayers: {
        observation: Boolean(card?.body),
        implication: Boolean(implication?.text) && !p7?.abstained,
        advice: Boolean(p7?.advice?.text) && p7?.advicePublished !== false,
        scenario: Boolean(p7?.projection)
      }
    },
    arbitrationSummary: arbitration
      ? {
          abstained: Boolean(arbitration.abstained),
          publishedCount: (arbitration.published || []).length,
          suppressedCount: (arbitration.suppressed || arbitration.redundant || []).length,
          reason: arbitration.reason || arbitration.abstainReason || null
        }
      : null
  };
}

function collectCardsFromPeriodDossier(periodDossier) {
  const cards = [];
  const push = (list, lane) => {
    (list || []).forEach((c) => cards.push({ card: c, lane }));
  };
  push(periodDossier?.conclusions?.priority, 'priority');
  push(periodDossier?.conclusions?.reserve, 'reserve');
  push(periodDossier?.registry?.raw, 'raw');
  push(periodDossier?.registry?.fused, 'fused');
  // Fallback si structure alternative
  if (!cards.length) {
    const insights = periodDossier?.insights || periodDossier?.bundle?.recapAssessment?.insights;
    ['shortTerm', 'mediumTerm', 'longTerm'].forEach((col) => {
      (insights?.[col] || []).forEach((c) => cards.push({ card: c, lane: 'priority' }));
    });
    (insights?.accessibleReserve || []).forEach((c) => cards.push({ card: c, lane: 'reserve' }));
  }
  return cards;
}

function fieldStatus(value, { emptyStatus = 'unknown', computedStatus = 'computed' } = {}) {
  if (value == null) return emptyStatus;
  if (typeof value === 'object' && value.status) return value.status;
  return computedStatus;
}

function compactQualification(p7Layer) {
  const q = p7Layer?.qualification || null;
  if (!q) {
    return {
      status: 'absent_from_period_pack',
      studiedDays: null,
      note:
        'Qualification non sérialisée dans le paquet période (défaut collecteur ou couche P7 absente).'
    };
  }
  if (q.status === 'abstention_justified' || q.status === 'absent_from_context') {
    return {
      status: q.status,
      abstainClass: q.abstainClass || null,
      abstainReason: q.abstainReason || null,
      studiedDays: null,
      historicalPlansReliable: 0,
      compareEligiblePlans: 0,
      confirmedAbsences: null,
      unknownDays: null,
      note: q.note || 'Absence de couverture plan démontrée — compteurs non inventés.'
    };
  }
  return {
    status: q.status || 'computed',
    studiedDays: q.studiedDays ?? null,
    dataCoverage: q.dataCoverage || null,
    historicalPlansReliable: q.historicalPlansReliable ?? null,
    compareEligiblePlans: q.compareEligiblePlans ?? null,
    recordedDays: q.recordedDays ?? null,
    confirmedAbsences: q.confirmedAbsences ?? null,
    unknownDays: q.unknownDays ?? null,
    openDays: q.openDays ?? null,
    documentedRests: q.documentedRests ?? null,
    postponedRealized: q.postponedRealized ?? null,
    qualificationCounts: q.qualificationCounts || null,
    mayInterpretMissed: q.mayInterpretMissed ?? null,
    reconstructible: q.reconstructible ?? null,
    abstainClass: q.abstainClass || null,
    note: q.note || 'Une journée sans enregistrement ≠ absence confirmée automatiquement.'
  };
}

function compactFootprint(fp, identityFallback = null) {
  if (!fp || fp.status === 'not_calculated') {
    // Repli : identité déjà calculée sur la couche P7 (régularité) — pas un recalcul.
    if (identityFallback?.ready) {
      return {
        ready: true,
        status: 'derived_from_identity',
        reason: 'footprint_object_absent_identity_available',
        sampleSize: identityFallback.sampleTrainingDays ?? null,
        weeksObserved: identityFallback.sampleWeeks ?? null,
        frequency: {
          meanPerWeek: identityFallback.meanPerWeek ?? null,
          stdPerWeek: identityFallback.stdPerWeek ?? null,
          bandLow: identityFallback.bandLow ?? null,
          bandHigh: identityFallback.bandHigh ?? null,
          recentRate: identityFallback.recentPerWeek ?? identityFallback.currentPerWeek ?? null,
          historicalMean: identityFallback.meanPerWeek ?? null
        },
        trajectory: null,
        interruptions: null,
        resume: null,
        note: 'Empreinte complète absente du paquet ; fréquences reprises de l’identité athlète calculée.'
      };
    }
    return {
      ready: false,
      status: fp?.status || 'absent_from_period_pack',
      reason: fp?.reason || 'absent_from_period_pack'
    };
  }
  const structure = fp.structure || null;
  const dynamics = fp.dynamics || null;
  return {
    ready: Boolean(fp.ready),
    status: fp.ready ? 'computed' : 'not_ready',
    reason: fp.reason || null,
    sampleSize: structure?.trainingDaysObserved ?? null,
    weeksObserved: structure?.weeksObserved ?? null,
    frequency: {
      meanPerWeek: structure?.meanPerWeek ?? null,
      stdPerWeek: structure?.stdPerWeek ?? null,
      recentRate: dynamics?.recentRate ?? null,
      historicalMean: dynamics?.historicalMean ?? null
    },
    trajectory: dynamics?.trajectory || null,
    interruptions: fp.interruptions || null,
    resume: fp.resilience
      ? {
          fromQuietN: fp.resilience.fromQuietN ?? null,
          fromMissN: fp.resilience.fromMissN ?? null
        }
      : null
  };
}

function compactObjective(obj) {
  if (!obj || obj.absent || obj.disabled || !(obj.value || obj.known && obj.type)) {
    const known = Boolean(obj?.known && (obj?.value || obj?.type));
    if (!known) {
      return {
        present: false,
        status: 'not_applicable',
        type: null,
        source: obj?.source || null,
        appliedAt: obj?.appliedAt || null,
        p7Consumption: 'not_applied_absent',
        note: 'Aucun objectif Analyses explicitement sélectionné — situation valide.'
      };
    }
  }
  const value = obj.value || obj.type || null;
  if (!value) {
    return {
      present: false,
      status: 'not_applicable',
      type: null,
      source: obj?.source || null,
      appliedAt: obj?.appliedAt || null,
      p7Consumption: 'not_applied_absent',
      note: 'Aucun objectif Analyses explicitement sélectionné — situation valide.'
    };
  }
  return {
    present: true,
    status: 'computed',
    type: value,
    source: obj.source || 'trainingPrefs.sportObjective',
    appliedAt: obj.appliedAt || null,
    p7Consumption: obj.consumedByP7 ? 'consumed' : 'available'
  };
}

function compactNutrition(n) {
  if (!n) {
    return {
      status: 'absent_from_period_pack',
      sources: 'unknown',
      coverage: null,
      implicationPossible: false,
      abstained: true,
      abstainReason: 'not_in_period_pack',
      rulesApplied: []
    };
  }
  if (n.status === 'abstention_justified' || n.abstained) {
    return {
      status: 'abstention_justified',
      sources: n.coverage?.hasQuantifiedIntakes
        ? 'quantified'
        : n.coverage?.planChecksPresent
          ? 'plan_checks_only'
          : 'absent',
      coverage: n.coverage || null,
      implicationPossible: false,
      abstained: true,
      abstainReason: n.abstainReason || 'nutrition_sources_absent',
      rulesApplied: []
    };
  }
  if (n.status === 'not_applicable') {
    return {
      status: 'not_applicable',
      sources: 'absent',
      coverage: null,
      implicationPossible: false,
      abstained: true,
      abstainReason: 'not_applicable',
      rulesApplied: []
    };
  }
  return {
    sources: n.coverage?.hasQuantifiedIntakes
      ? 'quantified'
      : n.coverage?.planChecksPresent
        ? 'plan_checks_only'
        : 'absent',
    coverage: n.coverage
      ? {
          daysWithAnyPlanCheck: n.coverage.daysWithAnyPlanCheck ?? null,
          hasQuantifiedIntakes: Boolean(n.coverage.hasQuantifiedIntakes)
        }
      : null,
    implicationPossible: !n.abstained && Boolean(n.implication),
    abstained: Boolean(n.abstained),
    abstainReason: n.abstainReason || null,
    rulesApplied: compactRuleRefs(n.sportKnowledgeRefs)
  };
}

function compactMemory(mem, episodeMemMeta = null) {
  const ep =
    episodeMemMeta ||
    mem?.behavioralEpisode ||
    mem?.episode ||
    mem?.p7Episode ||
    null;
  if (!mem && !episodeMemMeta) {
    return {
      present: false,
      status: 'absent_from_period_pack',
      episode: null,
      episodeAbsenceReason: 'memory_not_in_pack',
      exportDidNotMutate: true,
      note: 'Aucune mémoire comportementale dans ce paquet.'
    };
  }
  if (!ep || (!ep.episodeId && !ep.id && !ep.state && ep.state !== 0)) {
    return {
      present: Boolean(mem),
      status: 'not_applicable',
      episode: null,
      episodeAbsenceReason: 'no_admissible_behavioral_episode',
      exportDidNotMutate: true,
      note:
        'Aucun épisode comportemental admissible — episode=null est légitime (pas une perte d’export).'
    };
  }
  return {
    present: true,
    status: 'computed',
    episode: {
      id: ep.episodeId || ep.id || ep.stableId || null,
      previousState: ep.priorState || ep.previousState || ep.prevStatus || null,
      currentState: ep.state || ep.status || ep.currentState || null,
      transition: ep.transition || ep.lastTransition || null,
      newObservations: (ep.newFacts || ep.newObservations || ep.observations || []).slice(0, 6),
      obsoleteAdvice: (ep.obsoleteAdviceCodes || []).slice(0, 8),
      persistenceStatus: ep.persistenceStatus || mem?.persistenceStatus || null,
      revision: ep.revision || mem?.revision || null
    },
    exportDidNotMutate: true,
    note: 'Export en lecture seule — aucune transition artificielle.'
  };
}

function evaluatePassGate(dossier) {
  const slices = Object.values(dossier.periods || {});
  const guarantees = {
    outputsAvailable: (dossier.summary?.totalP7Outputs || 0) > 0,
    evidenceTraceable: slices.some((s) =>
      (s.outputs || []).some((o) => (o.sportKnowledgeRefs || []).length > 0)
    ),
    qualificationDocumented: slices.every((s) => {
      const st = s.qualification?.status;
      return st && st !== 'absent_from_period_pack' && st !== 'unknown';
    }),
    identityTemporalCoherent: slices.some(
      (s) => s.identity?.ready === true || s.identity?.status === 'not_ready'
    ),
    publicationDescribed: slices.every((s) => Boolean(s.provenance)),
    domVerifiedOrExplicitlyNot: slices.every(
      (s) =>
        s.domVerified === true ||
        s.domVerified === false ||
        s.provenance === 'computed_not_rendered' ||
        s.visualValidation === false
    ),
    runIdentityPresent: Boolean(dossier.analysisRunId && dossier.fingerprint)
  };
  const failed = Object.entries(guarantees)
    .filter(([, ok]) => !ok)
    .map(([k]) => k);
  if (!guarantees.outputsAvailable) {
    return {
      status: 'INCOMPLETE',
      guarantees,
      failed,
      reason: 'Aucune sortie P7 extractible.'
    };
  }
  if (failed.length) {
    return {
      status: 'PARTIAL',
      guarantees,
      failed,
      reason: `Documenté partiellement — garanties manquantes : ${failed.join(', ')}.`
    };
  }
  return {
    status: 'READY_FOR_CLOSURE_REVIEW',
    guarantees,
    failed: [],
    reason: 'Garanties essentielles du dossier P7 satisfaites pour revue de clôture.'
  };
}

function buildPublicationCounts(entries) {
  const counts = {
    not_calculated: 0,
    abstained: 0,
    admissible: 0,
    admissible_not_selected: 0,
    catalogue: 0,
    visible_on_p6_card: 0,
    advice_suppressed_by_arbitration: 0,
    published_priority: 0,
    dom_rendered: 0,
    computed_undetermined: 0
  };
  for (const e of entries) {
    const k = e?.publication?.outcome || 'computed_undetermined';
    counts[k] = (counts[k] || 0) + 1;
  }
  return counts;
}

/**
 * Construit une période du dossier P7 à partir d’un dossier d’audit période
 * (ou d’un paquet live équivalent).
 */
export function buildP7PeriodSlice({
  period,
  periodDossier = null,
  provenance = null,
  unavailableReason = null,
  domObserved = false,
  analysisRunId = null,
  fingerprint = null
} = {}) {
  if (!periodDossier) {
    return {
      period,
      provenance: provenance || 'unavailable',
      unavailableReason: unavailableReason || 'period_unavailable',
      visualValidation: false,
      domVerified: false,
      note:
        provenance === 'computed_not_rendered'
          ? 'Calcul non rendu — pas une validation visuelle DOM.'
          : 'Période indisponible.',
      analysisRunId: analysisRunId || null,
      fingerprint: fingerprint || null,
      publicationCounts: buildPublicationCounts([]),
      qualification: compactQualification(null),
      footprint: { ready: false, status: 'unavailable', reason: 'unavailable' },
      identity: { ready: false, status: 'unavailable' },
      outputs: [],
      objective: compactObjective(null),
      nutrition: compactNutrition(null),
      memory: compactMemory(null),
      arbitration: null
    };
  }

  const prov =
    provenance ||
    periodDossier.provenance ||
    periodDossier.source?.provenance ||
    'published_pack';
  const cards = collectCardsFromPeriodDossier(periodDossier);
  const outputs = [];
  const seen = new Set();
  for (const { card, lane } of cards) {
    const extracted = extractP7FromCard(card, {
      lane,
      provenance: domObserved || periodDossier.domVerified ? 'published_rendered' : prov
    });
    if (!extracted) continue;
    const key = `${extracted.sourceDiscoveryId}|${extracted.conclusionKey}|${extracted.kind}`;
    if (seen.has(key)) continue;
    seen.add(key);
    outputs.push(extracted);
  }

  const p7Layer =
    periodDossier.p7 ||
    periodDossier.metrics?.p7 ||
    periodDossier.bundle?.recapAssessment?.periodDiscoveries?.p7 ||
    null;

  const identityRaw = p7Layer?.identity || null;
  const identity = identityRaw
    ? {
        ready: Boolean(identityRaw.ready),
        status: identityRaw.ready ? 'computed' : identityRaw.status || 'not_ready',
        reason: identityRaw.reason || null,
        meanPerWeek: identityRaw.meanPerWeek ?? identityRaw.frequency?.meanPerWeek ?? null,
        stdPerWeek: identityRaw.stdPerWeek ?? identityRaw.frequency?.stdPerWeek ?? null,
        currentPerWeek:
          identityRaw.currentPerWeek ?? identityRaw.frequency?.currentPerWeek ?? null,
        recentPerWeek: identityRaw.recentPerWeek ?? null,
        bandLow: identityRaw.bandLow ?? null,
        bandHigh: identityRaw.bandHigh ?? null,
        zScore: identityRaw.zScore ?? null,
        sampleTrainingDays: identityRaw.sampleTrainingDays ?? null,
        sampleWeeks: identityRaw.sampleWeeks ?? null
      }
    : { ready: false, status: 'absent_from_period_pack', reason: 'p7_layer_missing' };

  const footprint = compactFootprint(p7Layer?.footprint, identity.ready ? identity : null);
  const qualification = compactQualification(p7Layer);
  const domVerified = Boolean(
    periodDossier.domVerified === true ||
      (domObserved && (prov === 'published_rendered' || periodDossier.provenance === 'published_rendered'))
  );

  return {
    period,
    provenance: prov,
    visualValidation: domVerified,
    domVerified,
    note:
      prov === 'computed_not_rendered'
        ? 'Calcul non rendu — ne pas traiter comme validation DOM.'
        : prov === 'dom_observation'
          ? 'Observation DOM uniquement.'
          : null,
    window: periodDossier.window || periodDossier.requestedWindow || null,
    analysisRunId:
      analysisRunId ||
      periodDossier.analysisRunId ||
      periodDossier.agreement?.analysisRunId ||
      null,
    fingerprint:
      fingerprint ||
      periodDossier.fingerprint ||
      periodDossier.sourceFingerprint ||
      periodDossier.agreement?.snapshot ||
      null,
    edition: periodDossier.engine?.edition || periodDossier.agreement?.edition || null,
    publicationCounts: buildPublicationCounts(outputs),
    qualification,
    footprint,
    identity,
    behavioral: p7Layer?.behavioral || null,
    normalities: p7Layer?.behavioral?.normalities || null,
    dimensions: p7Layer?.behavioral?.dimensions || null,
    outputs,
    objective: compactObjective(p7Layer?.objective || p7Layer?.userObjective || p7Layer?.sportObjective),
    nutrition: compactNutrition(p7Layer?.nutrition),
    memory: compactMemory(
      periodDossier.memorySnapshot || periodDossier.analyticalMemoryOut || null,
      p7Layer?.episodeMemory || p7Layer?.meta?.episodeMemory || null
    ),
    arbitration: p7Layer?.arbitration || outputs.find((o) => o.arbitrationSummary)?.arbitrationSummary || null,
    abstentions: p7Layer?.abstentions || null,
    discoveryRelations: [
      ...new Map(
        [
          ...(p7Layer?.discoveryRelations || []),
          ...outputs.flatMap((o) => o.discoveryRelations || [])
        ].map((r) => [`${r.type}|${r.peerKind}|${r.editorial}`, r])
      ).values()
    ].slice(0, 8),
    completeness: {
      outputsWithImplication: outputs.filter((o) => o.implication?.text).length,
      outputsAbstained: outputs.filter((o) => o.abstained).length,
      sectionsFilled: [
        outputs.length ? 'outputs' : null,
        footprint.ready ? 'footprint' : null,
        qualification.status === 'computed' || qualification.status === 'abstention_justified'
          ? 'qualification'
          : null,
        identity.ready || identity.status === 'not_ready' ? 'identity' : null
      ].filter(Boolean),
      layerPresent: Boolean(p7Layer),
      indicator:
        outputs.length === 0
          ? 'empty_p7_outputs'
          : !p7Layer
            ? 'outputs_without_p7_layer'
            : outputs.every((o) => o.abstained)
              ? 'all_abstained'
              : 'partial_or_full'
    }
  };
}

/**
 * Assemble le dossier 8 périodes à partir d’un export eight-period existant
 * (sans recalcul React, sans mutation mémoire).
 */
export function assembleP7EightPeriodDossier({
  eightPeriodExport = null,
  periodsOrder = null,
  capturedAt = null,
  analysisRunId = null,
  fingerprint = null,
  memorySnapshot = null,
  download = false
} = {}) {
  const order =
    periodsOrder ||
    eightPeriodExport?.periodOrder ||
    Object.keys(eightPeriodExport?.periods || {});
  const periodsList =
    order.length >= 1
      ? order
      : ['today', '7d', '30d', '90d', '365d', 'all', 'thisMonth', 'lastMonth'];

  const runId = analysisRunId || eightPeriodExport?.analysisRunId || null;
  const fp = fingerprint || eightPeriodExport?.fingerprint || null;
  const slices = {};
  const unavailable = [];
  for (const period of periodsList) {
    const pd = eightPeriodExport?.periods?.[period] || null;
    if (!pd) {
      unavailable.push({ period, reason: 'missing_in_eight_period_export' });
      slices[period] = buildP7PeriodSlice({
        period,
        periodDossier: null,
        unavailableReason: 'missing_in_eight_period_export',
        analysisRunId: runId,
        fingerprint: fp
      });
      continue;
    }
    slices[period] = buildP7PeriodSlice({
      period,
      periodDossier: pd,
      provenance: pd.provenance || pd.packRole || null,
      domObserved: Boolean(pd.domVerified || pd.domCapture),
      analysisRunId: runId,
      fingerprint: fp
    });
  }

  // Répétitivité inter-horizons : clé = code + identité de phénomène (pas le seul code générique).
  const phenomenonPeriods = new Map();
  for (const period of periodsList) {
    for (const o of slices[period]?.outputs || []) {
      const code = o.conclusionKey || o.implication?.code || null;
      if (!code) continue;
      const phenKey = `${code}|${o.phenomenonId || o.sourceDiscoveryId || o.kind || 'x'}`;
      if (!phenomenonPeriods.has(phenKey)) {
        phenomenonPeriods.set(phenKey, { code, periods: [], firstPeriod: period });
      }
      const entry = phenomenonPeriods.get(phenKey);
      if (!entry.periods.includes(period)) entry.periods.push(period);
    }
  }
  for (const period of periodsList) {
    slices[period].outputs = (slices[period].outputs || []).map((o) => {
      const code = o.conclusionKey || o.implication?.code || null;
      if (!code) return { ...o, crossHorizon: null };
      const phenKey = `${code}|${o.phenomenonId || o.sourceDiscoveryId || o.kind || 'x'}`;
      const entry = phenomenonPeriods.get(phenKey) || {
        code,
        periods: [period],
        firstPeriod: period
      };
      const uniquePeriods = [...new Set(entry.periods)];
      return {
        ...o,
        crossHorizon: {
          code,
          phenomenonKey: phenKey,
          periods: uniquePeriods,
          role:
            period === entry.firstPeriod
              ? 'primary_or_first_seen'
              : 'confirmation_on_wider_horizon',
          note:
            uniquePeriods.length > 1
              ? 'Même phénomène sur plusieurs horizons — confirmation temporelle, pas forcément une découverte nouvelle.'
              : null
        }
      };
    });
  }

  const allOutputs = Object.values(slices).flatMap((s) => s.outputs || []);
  const emptyAll = allOutputs.length === 0;
  const repeatedCodes = [...phenomenonPeriods.values()]
    .filter((e) => e.periods.length >= 3)
    .map((e) => ({
      code: e.code,
      periods: [...new Set(e.periods)],
      count: new Set(e.periods).size
    }));

  const dossier = {
    schema: P7_DOSSIER_SCHEMA,
    version: 2,
    capturedAt: capturedAt || eightPeriodExport?.capturedAt || new Date().toISOString(),
    analysisRunId: runId,
    fingerprint: fp,
    edition: {
      key: analysisEditionKey(),
      editorial: ANALYSIS_EDITION_PARTS.editorial,
      p7: ANALYSIS_EDITION_PARTS.p7
    },
    sportingRulesRevision: ANALYSIS_EDITION_PARTS.p7,
    programRevision: eightPeriodExport?.runEnvelope?.programRevision || null,
    memory: {
      ...compactMemory(memorySnapshot || eightPeriodExport?.analyticalMemorySnapshot),
      coherenceStatus: eightPeriodExport?.analyticalMemoryPersisted?.status || null
    },
    computationMode: eightPeriodExport?.runEnvelope?.executionMode || 'export',
    publicationMode: 'derived_from_eight_period_packs',
    periodOrder: periodsList,
    periods: slices,
    unavailable,
    complete: unavailable.length === 0,
    summary: {
      periods: periodsList.length,
      totalP7Outputs: allOutputs.length,
      withImplication: allOutputs.filter((o) => o.implication?.text).length,
      abstained: allOutputs.filter((o) => o.abstained).length,
      adviceSuppressed: allOutputs.filter((o) => o.adviceSuppressedByArbitration).length,
      interCardRelations: Object.values(slices).reduce(
        (n, s) => n + (s.discoveryRelations || []).length,
        0
      ),
      crossHorizonRepeatedCodes: repeatedCodes,
      layersPresent: Object.values(slices).filter((s) => s.completeness?.layerPresent).length,
      emptyAllSections: emptyAll
    },
    intentionallyExcluded: EXCLUDED,
    contractNotes: [
      'Absence d’affichage ≠ abstention ≠ défaillance de calcul.',
      'Calcul non rendu ≠ validation visuelle DOM.',
      'Jour sans enregistrement ≠ absence confirmée.',
      'Export lecture seule : analyticalMemory non mutée par cet assemblage.',
      'Les sorties P7 sur cartes P6 sont comptées même sans carte P7 autonome.',
      'passGate PARTIAL si qualifications/identité/run non documentés — même avec des sorties.'
    ],
    passGate: evaluatePassGate({
      analysisRunId: runId,
      fingerprint: fp,
      summary: { totalP7Outputs: allOutputs.length },
      periods: slices
    })
  };

  if (download) {
    const stamp = String(dossier.capturedAt).replace(/[:.]/g, '-');
    const editionTag = String(ANALYSIS_EDITION_PARTS.editorial || 'p7').replace(/[^a-z0-9._-]+/gi, '-');
    dossier.download = downloadAnalysisJson(dossier, {
      filename: `momentum-p7-eight-period-dossier-${editionTag}-${stamp}.json`
    });
  }

  return dossier;
}

/**
 * Exemple structurel sans données personnelles (pour documentation / tests).
 */
export function exampleP7DossierStructure() {
  return {
    schema: P7_DOSSIER_SCHEMA,
    version: 1,
    capturedAt: '2026-01-01T00:00:00.000Z',
    analysisRunId: 'example-run',
    edition: { editorial: 'p7-open-v5', p7: 'explanatory-export-v5' },
    periodOrder: ['30d'],
    periods: {
      '30d': {
        period: '30d',
        provenance: 'published_pack',
        visualValidation: false,
        publicationCounts: {
          abstained: 1,
          visible_on_p6_card: 1,
          published_priority: 0
        },
        qualification: {
          confirmedAbsences: 0,
          unknownDays: 2,
          note: 'Une journée sans enregistrement ≠ absence confirmée automatiquement.'
        },
        footprint: {
          ready: true,
          frequency: { meanPerWeek: 3.7, stdPerWeek: 1.5, recentRate: 4.3 }
        },
        outputs: [
          {
            kind: 'disc_composed_volume_decomp',
            conclusionKey: 'volume_rise_driven_by_more_active_days',
            implication: {
              text: 'Cette hausse ne démontre pas à elle seule une amélioration de capacité par séance.',
              addedValue: { useful: true, reason: 'adds_interpretive_limit' }
            },
            publication: {
              outcome: 'visible_on_p6_card',
              claimLayers: {
                observation: true,
                implication: true,
                advice: true,
                scenario: false
              }
            }
          }
        ],
        objective: { present: false, p7Consumption: 'not_applied_absent' },
        nutrition: { sources: 'absent', abstained: true },
        memory: { present: false, exportDidNotMutate: true }
      }
    },
    intentionallyExcluded: EXCLUDED,
    passGate: { status: 'READY_FOR_RECIPE' }
  };
}
