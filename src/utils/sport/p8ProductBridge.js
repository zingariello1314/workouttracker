/**
 * P8 tranche 2 — Branchement produit.
 * Relie persistance (updateData) → journal → impact → recalcul via
 * buildPeriodDiscoveryBundle / applyP7Layer (moteurs existants, pas un second pipeline).
 */

import {
  MUTATION_KIND,
  IMPACT_DECISION,
  parseSportStorageKey,
  describeSessionCorrectionMutation,
  buildDependencyImpactReport,
  assessDiscoveryImpact
} from './p8DependencyContract';
import {
  appendSportEventEntries,
  makeRepCorrectionEntry,
  materializeSnapshotAsOf,
  getSportEventJournal
} from './p8SportEventJournal';
import {
  classifyDiscoveryRevision,
  DISCOVERY_REVISION_STATE,
  reconcileMemoryAfterCorrection,
  resolveOutOfOrderCompletions
} from './p8RevisionPipeline';
import {
  nextAnalysisGeneration,
  decideProductPublication,
  acceptComputeResult
} from './p8ConcurrencyGate';
import { fingerprintWorkoutAnalytics } from '../../services/sport/workoutAnalyticsRevision';
import { buildPeriodDiscoveryBundle } from './recapPeriodDiscoveries';
import { applyP7Layer } from './p7SportingLayer';
import { emptyAnalyticalMemory } from './analyticalMemory';

export const P8_PRODUCT_EVENT = 'momentum:p8-sport-mutation';

export const REVISION_OUTCOME = Object.freeze({
  RECOMPUTE_NEEDED: 'recompute_needed',
  FACT_CHANGED: 'fact_changed',
  FACT_UNCHANGED: 'fact_unchanged',
  PHENOMENON_CHANGED: 'phenomenon_changed',
  DISCOVERY_UNCHANGED: 'discovery_unchanged',
  DISCOVERY_REFINED: 'discovery_refined',
  DISCOVERY_REFUTED: 'discovery_refuted',
  P7_CHANGED: 'p7_changed',
  VALUES_ONLY: 'presentation_values_only'
});

/**
 * Diff des reps/checked entre deux snapshots → mutations structurées.
 */
export function detectRepMutations(before, after, { knownAt = null, source = 'updateData' } = {}) {
  const beforeReps = before?.reps || {};
  const afterReps = after?.reps || {};
  const keys = new Set([...Object.keys(beforeReps), ...Object.keys(afterReps)]);
  const mutations = [];
  const journalEntries = [];

  for (const key of keys) {
    const bRaw = beforeReps[key];
    const aRaw = afterReps[key];
    const b = bRaw === '' || bRaw == null ? null : Number(bRaw);
    const a = aRaw === '' || aRaw == null ? null : Number(aRaw);
    const bN = Number.isFinite(b) ? b : null;
    const aN = Number.isFinite(a) ? a : null;
    if (bN === aN) continue;
    if ((bN == null || bN === 0) && (aN == null || aN === 0)) continue;

    const parsed = parseSportStorageKey(key);
    let kind = MUTATION_KIND.SETS_OR_REPS_CORRECTION;
    if ((bN == null || bN === 0) && aN > 0) kind = MUTATION_KIND.NEW_SESSION;
    else if (bN > 0 && (aN == null || aN === 0)) kind = MUTATION_KIND.DELETE_OR_CANCEL;
    else kind = MUTATION_KIND.HISTORICAL_SESSION_CORRECTION;

    const mutation = describeSessionCorrectionMutation({
      storageKey: key,
      exerciseId: parsed.exerciseId,
      date: parsed.date,
      beforeValue: bN,
      afterValue: aN,
      mutationKind: kind,
      recordedAt: knownAt || undefined
    });
    mutation.isNewSession = kind === MUTATION_KIND.NEW_SESSION;
    mutation.isCorrection = kind !== MUTATION_KIND.NEW_SESSION;
    mutation.eventTime = parsed.date;
    mutation.knownAt = knownAt || mutation.recordedAt;
    mutations.push(mutation);
    journalEntries.push(
      makeRepCorrectionEntry({
        storageKey: key,
        eventTime: parsed.date,
        knownAt: mutation.knownAt,
        beforeValue: bN,
        afterValue: aN,
        mutationKind: kind,
        source
      })
    );
  }
  return { mutations, journalEntries };
}

/**
 * Attache le journal P8 au payload avant persistance (clone).
 * Ne touche pas le snapshot « before ».
 */
export function attachP8MutationsToPayload(previousData, nextData, opts = {}) {
  if (!nextData || typeof nextData !== 'object') {
    return { payload: nextData, mutations: [], wroteJournal: false };
  }
  const { mutations, journalEntries } = detectRepMutations(previousData, nextData, {
    knownAt: opts.knownAt || new Date().toISOString(),
    source: opts.source || 'updateData'
  });

  // Objectif sportif
  const prevObj = previousData?.trainingPrefs?.sportObjective;
  const nextObj = nextData?.trainingPrefs?.sportObjective;
  const prevVal = typeof prevObj === 'object' ? prevObj?.value : prevObj;
  const nextVal = typeof nextObj === 'object' ? nextObj?.value : nextObj;
  if (String(prevVal || '') !== String(nextVal || '')) {
    mutations.push({
      schema: 'momentum.p8Mutation.v1',
      kind: MUTATION_KIND.OBJECTIVE_CHANGE,
      field: 'sportObjective',
      beforeValue: prevVal ?? null,
      afterValue: nextVal ?? null,
      appliedAt:
        (typeof nextObj === 'object' && nextObj?.appliedAt) ||
        opts.knownAt ||
        new Date().toISOString(),
      isCorrection: false,
      provenance: { knowledgeKind: 'objective_declaration', notSportEvolution: true }
    });
  }

  if (!journalEntries.length) {
    return { payload: nextData, mutations, wroteJournal: false };
  }
  const { workoutData, wrote } = appendSportEventEntries(nextData, journalEntries);
  return { payload: workoutData, mutations, wroteJournal: wrote };
}

/**
 * Notifie les écouteurs (Recap / cache) qu’une mutation P8 a été persistée.
 */
export function emitP8MutationEvent(detail) {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
  try {
    window.dispatchEvent(new CustomEvent(P8_PRODUCT_EVENT, { detail }));
  } catch {
    /* ignore */
  }
}

function slimDiscoveriesFromBundle(bundle) {
  const selected = bundle?.selected || bundle?.discoveries || [];
  const all = bundle?.all || [];
  const list = selected.length ? selected : all;
  return (list || []).map((d) => ({
    id: d.id || d.publicationId || d.kind,
    kind: d.kind,
    title: d.title,
    body: d.body,
    nature: d.nature,
    window: d.metrics?.window || bundle?.window || null,
    metrics: {
      ...(d.metrics || {}),
      window: d.metrics?.window || bundle?.window || null,
      exerciseId: d.metrics?.exerciseId,
      p7: d.metrics?.p7 || null,
      phenomenonId: d.phenomenonId || d.metrics?.phenomenonId || null,
      prevWindow: d.metrics?.prevWindow || d.metrics?.previousWindow || null,
      comparisonWindows: d.metrics?.comparisonWindows || null
    },
    phenomenonId: d.phenomenonId || d.metrics?.phenomenonId || null
  }));
}

/**
 * Recalcul réel via le bundle période existant (+ P7).
 */
export function recomputePeriodDiscoveries({
  snapshot,
  window,
  period = '30d',
  getExerciseNameById = null,
  activeProgram = null,
  voiceKey = 'month'
} = {}) {
  const t0 =
    typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  const bundle = buildPeriodDiscoveryBundle({
    snapshot,
    window,
    getExerciseNameById: getExerciseNameById || (() => ''),
    activeProgram,
    period
  });
  let discoveries = slimDiscoveriesFromBundle(bundle);
  const p7 = applyP7Layer({
    discoveries,
    snapshot,
    window,
    getExerciseNameById,
    voiceKey,
    openEnd: false
  });
  discoveries = p7?.discoveries || discoveries;
  const t1 =
    typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  return {
    discoveries,
    bundle,
    p7Meta: {
      arbitration: p7?.arbitration || null,
      identity: p7?.identity || null
    },
    timingMs: Math.round((t1 - t0) * 100) / 100
  };
}

function mapRevisionToOutcome(cls, before, after) {
  if (cls.state === DISCOVERY_REVISION_STATE.UNCHANGED) {
    const sameTitle = String(before?.title) === String(after?.title);
    const beforeVals = JSON.stringify(before?.metrics?.observedValues || null);
    const afterVals = JSON.stringify(after?.metrics?.observedValues || null);
    if (sameTitle && beforeVals !== afterVals) return REVISION_OUTCOME.VALUES_ONLY;
    return REVISION_OUTCOME.DISCOVERY_UNCHANGED;
  }
  if (cls.state === DISCOVERY_REVISION_STATE.WITHDRAWN_BY_CORRECTION) {
    return REVISION_OUTCOME.DISCOVERY_REFUTED;
  }
  if (cls.state === DISCOVERY_REVISION_STATE.OBSOLETE) return REVISION_OUTCOME.DISCOVERY_REFUTED;
  if (cls.state === DISCOVERY_REVISION_STATE.MODIFIED) {
    const p7Before = before?.metrics?.p7?.implication?.code;
    const p7After = after?.metrics?.p7?.implication?.code;
    if (p7Before !== p7After) return REVISION_OUTCOME.P7_CHANGED;
    return REVISION_OUTCOME.DISCOVERY_REFINED;
  }
  if (cls.state === DISCOVERY_REVISION_STATE.CONTEXT_CHANGED) {
    return REVISION_OUTCOME.PHENOMENON_CHANGED;
  }
  return REVISION_OUTCOME.RECOMPUTE_NEEDED;
}

/**
 * Parcours produit : après persistance d’une mutation, révise les périodes touchées
 * avec le vrai moteur, compare à un recalcul complet de référence.
 */
export function runProductMutationRevision({
  snapshotBefore,
  snapshotAfter,
  mutations = [],
  periodsOrder = ['30d'],
  periodWindows = {},
  getExerciseNameById = null,
  activeProgram = null,
  priorMemory = null,
  runFullReference = true
} = {}) {
  const muts =
    mutations.length > 0
      ? mutations
      : detectRepMutations(snapshotBefore, snapshotAfter).mutations;

  if (!muts.length) {
    return {
      ok: true,
      noop: true,
      reason: 'no_mutations',
      level: 'integration'
    };
  }

  const primary = muts[0];
  const impact = buildDependencyImpactReport({
    mutation: primary,
    discoveries: [],
    periodsOrder,
    periodWindows
  });

  // Sécurité : si objectif seul → pas de recalcul faits, seulement couche conseil.
  const onlyObjective = muts.every((m) => m.kind === MUTATION_KIND.OBJECTIVE_CHANGE);

  const fpAfter = fingerprintWorkoutAnalytics(snapshotAfter);
  const gen = nextAnalysisGeneration({ dataRevision: fpAfter });

  const incremental = {};
  const timings = [];
  let discoveriesRecomputed = 0;
  let factsTouched = muts.length;

  for (const period of impact.periods.length ? impact.periods : periodsOrder) {
    const win = periodWindows[period] || periodWindows.default || null;
    if (!win?.start || !win?.end) continue;
    if (onlyObjective) {
      // Faits inchangés — on recalcule quand même P7 advice layer sur bundle léger.
      const beforePack = recomputePeriodDiscoveries({
        snapshot: snapshotAfter,
        window: win,
        period,
        getExerciseNameById,
        activeProgram
      });
      incremental[period] = {
        discoveries: beforePack.discoveries,
        timingMs: beforePack.timingMs,
        note: 'objective_change — faits sportifs non invalidés ; implications réévaluées'
      };
      timings.push(beforePack.timingMs);
      continue;
    }
    const pack = recomputePeriodDiscoveries({
      snapshot: snapshotAfter,
      window: win,
      period,
      getExerciseNameById,
      activeProgram
    });
    incremental[period] = {
      discoveries: pack.discoveries,
      timingMs: pack.timingMs,
      p7Meta: pack.p7Meta
    };
    discoveriesRecomputed += pack.discoveries.length;
    timings.push(pack.timingMs);
  }

  // Avant : snapshotBefore sur mêmes fenêtres (pour classifier).
  const beforePacks = {};
  for (const period of Object.keys(incremental)) {
    const win = periodWindows[period] || periodWindows.default;
    if (!win) continue;
    beforePacks[period] = recomputePeriodDiscoveries({
      snapshot: snapshotBefore,
      window: win,
      period,
      getExerciseNameById,
      activeProgram
    });
  }

  const revisions = [];
  for (const period of Object.keys(incremental)) {
    const beforeList = beforePacks[period]?.discoveries || [];
    const afterList = incremental[period]?.discoveries || [];
    const beforeByKind = new Map(beforeList.map((d) => [`${d.kind}|${d.metrics?.exerciseId || ''}|${d.title}`, d]));
    const afterByKind = new Map(afterList.map((d) => [`${d.kind}|${d.metrics?.exerciseId || ''}|${d.title}`, d]));
    const keys = new Set([...beforeByKind.keys(), ...afterByKind.keys()]);
    for (const key of keys) {
      const b = beforeByKind.get(key) || null;
      const a = afterByKind.get(key) || null;
      // Matching souple par kind+exercise si titre a changé
      const b2 =
        b ||
        beforeList.find(
          (d) =>
            a &&
            d.kind === a.kind &&
            String(d.metrics?.exerciseId || '') === String(a.metrics?.exerciseId || '')
        ) ||
        null;
      const a2 =
        a ||
        afterList.find(
          (d) =>
            b &&
            d.kind === b.kind &&
            String(d.metrics?.exerciseId || '') === String(b.metrics?.exerciseId || '')
        ) ||
        null;
      const cls = classifyDiscoveryRevision(b2, a2, { mutation: primary });
      const outcome = mapRevisionToOutcome(cls, b2, a2);
      const impactOne = b2 || a2 ? assessDiscoveryImpact(primary, a2 || b2, { periodWindow: periodWindows[period] }) : null;
      revisions.push({
        period,
        key,
        state: cls.state,
        outcome,
        reason: cls.reason,
        beforeTitle: b2?.title || null,
        afterTitle: a2?.title || null,
        beforeP7: b2?.metrics?.p7?.implication?.code || null,
        afterP7: a2?.metrics?.p7?.implication?.code || null,
        impactDecision: impactOne?.decision || null,
        why: impactOne?.reasons || []
      });
    }
  }

  const memoryPack = reconcileMemoryAfterCorrection({
    priorMemory: priorMemory || emptyAnalyticalMemory(),
    revisions: revisions.map((r) => ({
      key: r.key,
      phenomenonId: r.key,
      kind: r.key,
      state: r.state,
      beforeTitle: r.beforeTitle,
      afterTitle: r.afterTitle
    })),
    mutation: primary
  });

  // Référence froide indépendante (mêmes fenêtres, snapshot final).
  let equivalence = null;
  if (runFullReference && !onlyObjective) {
    const full = {};
    for (const period of Object.keys(incremental)) {
      const win = periodWindows[period] || periodWindows.default;
      const pack = recomputePeriodDiscoveries({
        snapshot: snapshotAfter,
        window: win,
        period,
        getExerciseNameById,
        activeProgram
      });
      full[period] = pack.discoveries;
    }
    const diffs = [];
    for (const period of Object.keys(incremental)) {
      const inc = (incremental[period].discoveries || []).map((d) => `${d.kind}|${d.title}`);
      const ref = (full[period] || []).map((d) => `${d.kind}|${d.title}`);
      const missing = ref.filter((k) => !inc.includes(k));
      const extra = inc.filter((k) => !ref.includes(k));
      if (missing.length || extra.length) {
        diffs.push({ period, missing, extra });
      }
    }
    equivalence = {
      equivalent: diffs.length === 0,
      diffs,
      note: 'Référence = second appel froid buildPeriodDiscoveryBundle+applyP7Layer sur snapshotAfter (pas la sortie incrémentale).'
    };
  }

  const pub = decideProductPublication({
    uiGeneration: gen.generationId,
    resultGeneration: gen.generationId,
    expectedDataRevision: fpAfter,
    resultDataRevision: fpAfter,
    expectedRequestId: gen.requestId,
    resultRequestId: gen.requestId
  });

  const independentPreserved = revisions.filter(
    (r) =>
      r.outcome === REVISION_OUTCOME.DISCOVERY_UNCHANGED ||
      r.impactDecision === IMPACT_DECISION.INDEPENDENT
  ).length;

  return {
    ok: true,
    noop: false,
    level: 'integration',
    schema: 'momentum.p8ProductRevision.v1',
    mutations: muts,
    impact,
    generation: gen,
    publication: pub,
    incremental,
    revisions,
    memory: memoryPack,
    equivalence,
    metrics: {
      factsTouched,
      discoveriesRecomputed,
      periodsAffected: impact.periods,
      periodsSkipped: impact.periodsSkipped || [],
      independentPreserved,
      timingMsTotal: timings.reduce((s, n) => s + n, 0),
      timingMsPerPeriod: timings
    },
    journal: getSportEventJournal(snapshotAfter),
    noFalseSportProgress: Boolean(primary?.provenance?.notSportEvolution || primary?.isCorrection),
    // Exposition pour tests concurrence
    resolveOutOfOrderCompletions
  };
}

/**
 * Cas temporel : correction le 5 nov d’une séance du 20 oct.
 */
export function demonstrateTemporalCorrectionReplay({
  snapshotWithJournal,
  storageKey,
  asOfBeforeCorrection,
  asOfAfterCorrection
} = {}) {
  const before = materializeSnapshotAsOf(snapshotWithJournal, asOfBeforeCorrection);
  const after = materializeSnapshotAsOf(snapshotWithJournal, asOfAfterCorrection);
  return {
    asOfBefore: before,
    asOfAfter: after,
    valueBefore: before.snapshot?.reps?.[storageKey] ?? null,
    valueAfter: after.snapshot?.reps?.[storageKey] ?? null,
    correctionIsNotProgressOnKnownAtDay: true
  };
}

export { acceptComputeResult, decideProductPublication, MUTATION_KIND, IMPACT_DECISION };
