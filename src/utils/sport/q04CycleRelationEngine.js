/**
 * Q04 — Relations séance × cycle (couche de raisonnement, pas un 2ᵉ moteur de trajectoire).
 *
 * Distingue :
 * - cycle observé (dates / occurrences enregistrées)
 * - cycle prescrit live (schedule actuel — jamais preuve historique rétroactive)
 * - cycle prescrit historique (snapshots / journal — seulement si démontré)
 *
 * Réutilise parallelTrajectoryComposition, sessionStructureGraph, assessHabitualLevelAcrossSlots.
 */

import { buildProgramSessionGraph } from './sessionStructureGraph.js';

export const Q04_CYCLE_LAYER = Object.freeze({
  OBSERVED: 'observed_cycle',
  PRESCRIBED_LIVE: 'prescribed_cycle_live_schedule',
  PRESCRIBED_HISTORICAL: 'prescribed_cycle_historical_proof'
});

export const Q04_READING = Object.freeze({
  STABILITY_ACROSS_SLOTS: 'stability_across_slots',
  LOCALIZED_EXCEPTION: 'localized_exception',
  DURABLE_TRANSFORMATION: 'durable_transformation',
  TOTALS_NEAR_MEANS_DIVERGE: 'totals_near_means_diverge',
  OCCURRENCES_INCOMPARABLE: 'occurrences_incomparable',
  CYCLE_INCOMPLETE: 'cycle_incomplete_or_modified',
  ABSTAIN: 'abstain'
});

/**
 * Proximité des totaux ≠ similarité du niveau par séance.
 * Cas Dips 384 vs 360 (écart ~6 %) avec moyennes 48 vs 32,7.
 */
export function compareTotalsProximityVsMeans({
  totals = [],
  means = [],
  sessionCounts = [],
  nearRatioMax = 1.12
} = {}) {
  const t = (totals || []).map(Number).filter((n) => Number.isFinite(n) && n > 0);
  const m = (means || []).map(Number).filter((n) => Number.isFinite(n) && n > 0);
  const sc = (sessionCounts || []).map(Number).filter((n) => Number.isFinite(n) && n > 0);
  if (t.length < 2) {
    return {
      ok: false,
      reason: 'need_two_totals',
      preferredReading: null,
      totalsNear: false,
      meansDivergent: false
    };
  }
  const tMin = Math.min(...t);
  const tMax = Math.max(...t);
  const totalsRatio = tMin > 0 ? tMax / tMin : null;
  const totalsNear = totalsRatio != null && totalsRatio <= nearRatioMax;
  let meansRatio = null;
  let meansDivergent = false;
  if (m.length >= 2) {
    const mMin = Math.min(...m);
    const mMax = Math.max(...m);
    meansRatio = mMin > 0 ? mMax / mMin : null;
    meansDivergent = meansRatio != null && meansRatio >= 1.25;
  }
  const preferredReading =
    totalsNear && meansDivergent
      ? Q04_READING.TOTALS_NEAR_MEANS_DIVERGE
      : totalsNear
        ? 'totals_and_or_means_aligned'
        : 'totals_divergent';
  return {
    ok: true,
    totalsNear,
    meansDivergent,
    totalsRatio: totalsRatio != null ? Math.round(totalsRatio * 1000) / 1000 : null,
    meansRatio: meansRatio != null ? Math.round(meansRatio * 1000) / 1000 : null,
    preferredReading,
    sessionCounts: sc,
    note:
      preferredReading === Q04_READING.TOTALS_NEAR_MEANS_DIVERGE
        ? 'Totaux de fenêtre proches ; niveaux moyens par séance divergent — la proximité des cumuls ne décrit pas le même geste moyen.'
        : null
  };
}

/**
 * Stabilité / exception / transformation à partir d’un habitual déjà calculé.
 */
export function classifyCycleStabilityReading(habitual = null, { successiveLowCount = 0 } = {}) {
  if (!habitual?.ok) {
    return {
      reading: Q04_READING.ABSTAIN,
      reason: habitual?.reason || 'habitual_unavailable',
      mayClaimDurableChange: false
    };
  }
  if (habitual.isFullyStable) {
    return {
      reading: Q04_READING.STABILITY_ACROSS_SLOTS,
      reason: 'fully_stable_modal',
      mayClaimDurableChange: false,
      modalLevel: habitual.modalLevel
    };
  }
  if (habitual.isStableWithExceptions) {
    return {
      reading: Q04_READING.LOCALIZED_EXCEPTION,
      reason: 'stable_with_few_exceptions',
      mayClaimDurableChange: false,
      modalLevel: habitual.modalLevel,
      exceptionCount: habitual.exceptionCount,
      exceptions: habitual.exceptions || []
    };
  }
  if (successiveLowCount >= 3 || (habitual.stabilityRatio != null && habitual.stabilityRatio < 0.55)) {
    return {
      reading: Q04_READING.DURABLE_TRANSFORMATION,
      reason: 'repeated_departure_from_modal',
      mayClaimDurableChange: true,
      modalLevel: habitual.modalLevel,
      stabilityRatio: habitual.stabilityRatio
    };
  }
  return {
    reading: Q04_READING.OCCURRENCES_INCOMPARABLE,
    reason: 'mixed_or_unstable',
    mayClaimDurableChange: false,
    stabilityRatio: habitual.stabilityRatio
  };
}

/**
 * Sketch de cycle prescrit depuis le schedule **actuel** uniquement.
 * Ne doit jamais être présenté comme preuve historique rétroactive.
 */
export function buildPrescribedCycleSketch(activeProgram = null) {
  const graph = buildProgramSessionGraph(activeProgram);
  if (!graph.available) {
    return {
      layer: Q04_CYCLE_LAYER.PRESCRIBED_LIVE,
      available: false,
      reason: graph.reason || 'no_schedule',
      historicalProof: false
    };
  }
  return {
    layer: Q04_CYCLE_LAYER.PRESCRIBED_LIVE,
    available: true,
    historicalProof: false,
    warning: 'current_schedule_not_historical_proof',
    templateCount: graph.templateCount,
    templates: graph.templates,
    families: graph.families,
    relations: graph.relations,
    source: graph.source
  };
}

/**
 * Motif de weekdays observés pour un ensemble de dates de séances (cycle observé).
 */
export function buildObservedWeekdayPattern(sessionDates = []) {
  const FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const counts = new Map();
  for (const raw of sessionDates || []) {
    const ymd = String(raw || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) continue;
    const [y, m, d] = ymd.split('-').map(Number);
    const wd = FR[new Date(y, m - 1, d).getDay()];
    counts.set(wd, (counts.get(wd) || 0) + 1);
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return {
    layer: Q04_CYCLE_LAYER.OBSERVED,
    available: ranked.length > 0,
    weekdayCounts: Object.fromEntries(ranked),
    dominantWeekdays: ranked.filter(([, n]) => n >= 2).map(([w]) => w),
    note: 'Observed weekday recurrence ≠ proven prescribed A-day every Monday across history'
  };
}

/**
 * Enrichissement cycle pour une composition parallèle déjà calculée.
 * N’attribue pas de bonus éditorial ; fournit lecture + OV optionnels.
 */
export function enrichParallelWithCycleRelation({
  slotPopulations = [],
  habitual = null,
  narrativeVolumeBasis = null,
  planProvenance = null,
  occurrenceCount = 0
} = {}) {
  const totals = slotPopulations
    .map((s) => Number(s.windowTotalReps ?? s.windowTotal))
    .filter((n) => Number.isFinite(n) && n > 0);
  const means = slotPopulations
    .map((s) => Number(s.meanPerSession))
    .filter((n) => Number.isFinite(n) && n > 0);
  const sessionCounts = slotPopulations
    .map((s) => Number(s.sessionCount))
    .filter((n) => Number.isFinite(n) && n > 0);

  const totalsVsMeans = compareTotalsProximityVsMeans({ totals, means, sessionCounts });
  const stability = classifyCycleStabilityReading(habitual);
  const observedDates = slotPopulations.flatMap((s) =>
    (s.sessions || []).map((x) => x?.date || x).filter(Boolean)
  );
  const observedPattern = buildObservedWeekdayPattern(observedDates);

  const hasHistoricalPlan =
    planProvenance === 'historical_snapshot' || planProvenance === 'snapshot';

  let primaryReading = stability.reading;
  if (totalsVsMeans.preferredReading === Q04_READING.TOTALS_NEAR_MEANS_DIVERGE) {
    primaryReading = Q04_READING.TOTALS_NEAR_MEANS_DIVERGE;
  }
  if (occurrenceCount > 2 && means.length < occurrenceCount) {
    primaryReading = Q04_READING.OCCURRENCES_INCOMPARABLE;
  }

  const proseHint =
    primaryReading === Q04_READING.TOTALS_NEAR_MEANS_DIVERGE
      ? `La proximité des totaux (${totals.join(' et ')}) ne reflète pas le même niveau moyen par séance (${means
          .map((x) => Math.round(x * 10) / 10)
          .join(' vs ')}) : fréquence et contenu par séance restent distincts.`
      : primaryReading === Q04_READING.LOCALIZED_EXCEPTION
        ? null
        : null;

  const publishAsPrimaryThesis =
    primaryReading === Q04_READING.TOTALS_NEAR_MEANS_DIVERGE &&
    narrativeVolumeBasis === 'window_total';

  return {
    schema: 'momentum.q04.cycleRelation.v1',
    layerObserved: Q04_CYCLE_LAYER.OBSERVED,
    layerPrescribed: hasHistoricalPlan
      ? Q04_CYCLE_LAYER.PRESCRIBED_HISTORICAL
      : Q04_CYCLE_LAYER.PRESCRIBED_LIVE,
    prescribedIsHistoricalProof: Boolean(hasHistoricalPlan),
    primaryReading,
    totalsVsMeans,
    stability,
    observedPattern,
    proseHint,
    publishAsPrimaryThesis,
    editorial: {
      replacesIndividual: false,
      autoPriorityBonus: false,
      addsBeyondFrequency:
        primaryReading === Q04_READING.TOTALS_NEAR_MEANS_DIVERGE ||
        primaryReading === Q04_READING.LOCALIZED_EXCEPTION ||
        primaryReading === Q04_READING.STABILITY_ACROSS_SLOTS,
      note: 'Cycle enrichment — no automatic priority boost'
    },
    invariants: {
      sameNameNotSameMovement: true,
      sameMovementNotSameOccurrence: true,
      observedRecurrenceNotHistoricalPrescription: true,
      missingRecordNotMissedSession: true,
      cycleTotalNotSessionMean: true,
      isolatedExceptionNotDurableChange: !stability.mayClaimDurableChange
    }
  };
}
