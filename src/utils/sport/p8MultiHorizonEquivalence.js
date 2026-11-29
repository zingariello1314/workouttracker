/**
 * P8 tranche 3 — Équivalence incrémental vs recalcul complet sur 8 horizons.
 * Niveau de calcul : L1 (horizons invalidés reconstruits intégralement).
 */

import {
  EIGHT_PERIODS,
  buildEightPeriodWindows,
  P8_ACHIEVED_CALC_LEVEL,
  resolveP8RecapInvalidation
} from './p8RecapInvalidation';
import {
  recomputePeriodDiscoveries,
  attachP8MutationsToPayload,
  detectRepMutations
} from './p8ProductBridge';
import { decideProductPublication, nextAnalysisGeneration } from './p8ConcurrencyGate';
import { fingerprintWorkoutAnalytics } from '../../services/sport/workoutAnalyticsRevision';

function semanticCardKey(d) {
  return [
    d?.kind || '',
    d?.metrics?.exerciseId || d?.metrics?.populationId || '',
    String(d?.title || '').slice(0, 80),
    d?.metrics?.p7?.implication?.code || ''
  ].join('|');
}

function compareDiscoveryLists(incremental, reference) {
  const incKeys = (incremental || []).map(semanticCardKey);
  const refKeys = (reference || []).map(semanticCardKey);
  const missing = refKeys.filter((k) => !incKeys.includes(k));
  const extra = incKeys.filter((k) => !refKeys.includes(k));
  const p7Inc = (incremental || [])
    .map((d) => d?.metrics?.p7?.implication?.code)
    .filter(Boolean)
    .sort();
  const p7Ref = (reference || [])
    .map((d) => d?.metrics?.p7?.implication?.code)
    .filter(Boolean)
    .sort();
  const p7Match = p7Inc.join(',') === p7Ref.join(',');
  return {
    equivalent: missing.length === 0 && extra.length === 0 && p7Match,
    missing,
    extra,
    p7Match,
    counts: { incremental: incKeys.length, reference: refKeys.length }
  };
}

/**
 * Applique une mutation sur clone, invalide les horizons touchés, recalcule
 * uniquement ceux-là (chemin P8 L1), puis compare à un recalcul froid des 8.
 */
export function runEightHorizonEquivalence({
  snapshotBefore,
  snapshotAfter = null,
  storageKey = null,
  afterValue = null,
  mutations = null,
  endYmd = '2026-11-28',
  getExerciseNameById = null,
  activeProgram = null,
  measurePerf = true,
  /** Limiter le froid de référence (tests rapides) ; défaut = 8 horizons. */
  fullReferencePeriods = null
} = {}) {
  const t0 = measurePerf && typeof performance !== 'undefined' ? performance.now() : 0;

  let after = snapshotAfter;
  let muts = mutations;
  if (!after && storageKey != null) {
    after = {
      ...snapshotBefore,
      reps: { ...(snapshotBefore.reps || {}), [storageKey]: afterValue },
      checkedExercises: {
        ...(snapshotBefore.checkedExercises || {}),
        ...(Number(afterValue) > 0 ? { [storageKey]: true } : {})
      }
    };
    if (Number(afterValue) <= 0) {
      delete after.reps[storageKey];
      delete after.checkedExercises[storageKey];
    }
  }
  if (!after) {
    return { ok: false, reason: 'missing_snapshot_after' };
  }

  const bridged = attachP8MutationsToPayload(snapshotBefore, after, {
    knownAt: `${endYmd}T12:00:00.000Z`,
    source: 'p8MultiHorizonEquivalence'
  });
  after = bridged.payload;
  muts = muts || bridged.mutations;
  if (!muts?.length) {
    muts = detectRepMutations(snapshotBefore, after).mutations;
  }

  const plan = resolveP8RecapInvalidation({
    mutations: muts,
    endYmd,
    discoveries: []
  });
  const windows = plan.periodWindows || buildEightPeriodWindows(endYmd);

  // Chemin A — P8 L1 : seulement horizons affectés
  const incremental = {};
  const incrementalTimings = {};
  for (const period of plan.periods) {
    const win = windows[period];
    const pack = recomputePeriodDiscoveries({
      snapshot: after,
      window: { start: win.start, end: win.end },
      period,
      getExerciseNameById,
      activeProgram
    });
    incremental[period] = pack.discoveries;
    incrementalTimings[period] = pack.timingMs;
  }

  // Horizons non touchés : on pourrait réutiliser « before » — pour l’équivalence
  // sémantique on les laisse hors comparaison A (indépendants).
  const preserved = {};
  for (const period of plan.skipped) {
    preserved[period] = { reused: true, note: 'non invalidé — hors chemin A' };
  }

  // Chemin B — froid indépendant : toujours les 8 sur snapshot final (sauf override test)
  const refPeriods = fullReferencePeriods || EIGHT_PERIODS;
  const full = {};
  const fullTimings = {};
  const tFull0 = measurePerf && typeof performance !== 'undefined' ? performance.now() : 0;
  for (const period of refPeriods) {
    const win = windows[period];
    if (!win) continue;
    const pack = recomputePeriodDiscoveries({
      snapshot: after,
      window: { start: win.start, end: win.end },
      period,
      getExerciseNameById,
      activeProgram
    });
    full[period] = pack.discoveries;
    fullTimings[period] = pack.timingMs;
  }
  const tFull1 = measurePerf && typeof performance !== 'undefined' ? performance.now() : 0;

  // Chemin C — froid avant mutation (pour horizons préservés : omission d’invalidation ?)
  const beforeCold = {};
  for (const period of plan.skipped) {
    if (fullReferencePeriods && !fullReferencePeriods.includes(period)) continue;
    const win = windows[period];
    if (!win) continue;
    const pack = recomputePeriodDiscoveries({
      snapshot: snapshotBefore,
      window: { start: win.start, end: win.end },
      period,
      getExerciseNameById,
      activeProgram
    });
    beforeCold[period] = pack.discoveries;
  }

  const perPeriod = {};
  const divergences = [];
  for (const period of plan.periods) {
    if (!full[period]) continue;
    const cmp = compareDiscoveryLists(incremental[period], full[period]);
    perPeriod[period] = { role: 'invalidated', ...cmp };
    if (!cmp.equivalent) {
      divergences.push({ period, role: 'invalidated', ...cmp });
    }
  }

  const preservationOmissions = [];
  for (const period of plan.skipped) {
    if (!full[period] || !beforeCold[period]) {
      perPeriod[period] = {
        role: 'preserved',
        checked: false,
        note: 'hors périmètre référence froide de ce run'
      };
      continue;
    }
    const cmp = compareDiscoveryLists(beforeCold[period], full[period]);
    perPeriod[period] = {
      role: 'preserved',
      checked: true,
      independentOk: cmp.equivalent,
      ...cmp
    };
    // Si froid(after) ≠ froid(before) alors l’horizon n’était pas indépendant.
    if (!cmp.equivalent) {
      preservationOmissions.push({
        period,
        reason: 'preserved_but_cold_after_differs_from_before',
        ...cmp
      });
      divergences.push({
        period,
        role: 'preservation_omission',
        ...cmp
      });
    }
  }

  const t1 = measurePerf && typeof performance !== 'undefined' ? performance.now() : 0;
  const incrementalMs = Object.values(incrementalTimings).reduce((s, n) => s + n, 0);
  const fullMs = Object.values(fullTimings).reduce((s, n) => s + n, 0);

  return {
    ok: true,
    calcLevel: P8_ACHIEVED_CALC_LEVEL,
    mutations: muts,
    plan: {
      periods: plan.periods,
      skipped: plan.skipped,
      conservative: plan.conservative,
      reason: plan.reason
    },
    equivalent: divergences.length === 0,
    divergences,
    preservationOmissions,
    perPeriod,
    preserved,
    performance: {
      incrementalMs: Math.round(incrementalMs * 100) / 100,
      fullMs: Math.round(fullMs * 100) / 100,
      wallIncrementalPathMs: Math.round((t1 - t0) * 100) / 100,
      wallFullOnlyMs: Math.round((tFull1 - tFull0) * 100) / 100,
      periodsInvalidated: plan.periods.length,
      periodsPreserved: plan.skipped.length,
      note:
        incrementalMs <= fullMs
          ? 'Chemin P8 (horizons touchés) ≤ somme froide mesurée sur cette fixture.'
          : 'Sur cette petite fixture, le chemin P8 peut être comparable ou légèrement plus coûteux.'
    },
    fingerprints: {
      before: fingerprintWorkoutAnalytics(snapshotBefore),
      after: fingerprintWorkoutAnalytics(after)
    }
  };
}

/**
 * Cas concurrence A puis B : B gagne, A rejeté au point publication.
 */
export function simulateOutOfOrderPublication() {
  const gA = nextAnalysisGeneration({ dataRevision: 'mut-A' });
  const gB = nextAnalysisGeneration({ dataRevision: 'mut-B' });
  const uiAtB = gB.generationId;
  const rejectA = decideProductPublication({
    uiGeneration: uiAtB,
    resultGeneration: gA.generationId,
    expectedRequestId: gB.requestId,
    resultRequestId: gA.requestId
  });
  const acceptB = decideProductPublication({
    uiGeneration: uiAtB,
    resultGeneration: gB.generationId,
    expectedRequestId: gB.requestId,
    resultRequestId: gB.requestId
  });
  return {
    rejectA,
    acceptB,
    ok: rejectA.publish === false && acceptB.publish === true && acceptB.writeMemory === true
  };
}

export { EIGHT_PERIODS, P8_ACHIEVED_CALC_LEVEL };
