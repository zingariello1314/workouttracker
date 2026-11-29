/**
 * P8 — Pipeline de révision ciblée après mutation des données sportives.
 * Réutilise empreintes, mémoire et couches P6/P7 — pas un moteur parallèle.
 */

import {
  MUTATION_KIND,
  IMPACT_DECISION,
  describeSessionCorrectionMutation,
  buildDependencyImpactReport,
  extractDiscoveryDependencyAnchors
} from './p8DependencyContract';
import {
  nextAnalysisGeneration,
  acceptComputeResult,
  pickFreshestResult
} from './p8ConcurrencyGate';
import {
  emptyAnalyticalMemory,
  upsertPhenomenon,
  decideInformativePriority
} from './analyticalMemory';
import { fingerprintWorkoutAnalytics } from '../../services/sport/workoutAnalyticsRevision';

export const P8_REVISION_SCHEMA = 'momentum.p8RevisionResult.v1';

export const DISCOVERY_REVISION_STATE = Object.freeze({
  NEW: 'new',
  CONFIRMED: 'confirmed',
  MODIFIED: 'modified',
  OBSOLETE: 'obsolete',
  WITHDRAWN_BY_CORRECTION: 'withdrawn_by_correction',
  CONTEXT_CHANGED: 'context_changed',
  UNCHANGED: 'unchanged'
});

function normText(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function discoveryKey(d) {
  const a = extractDiscoveryDependencyAnchors(d);
  if (a.phenomenonIds[0]) return `phen:${a.phenomenonIds[0]}`;
  if (a.id) return `id:${a.id}`;
  const ex = a.exerciseIds[0] || 'x';
  return `kind:${d?.kind || '?'}|ex:${ex}|${normText(d?.title).slice(0, 48)}`;
}

/**
 * Compare une découverte avant/après recalcul.
 */
export function classifyDiscoveryRevision(before, after, { mutation = null } = {}) {
  if (!before && after) {
    return {
      state: DISCOVERY_REVISION_STATE.NEW,
      reason: 'apparition_après_recalcul'
    };
  }
  if (before && !after) {
    if (mutation?.isCorrection || mutation?.provenance?.notSportEvolution) {
      return {
        state: DISCOVERY_REVISION_STATE.WITHDRAWN_BY_CORRECTION,
        reason: 'faits_corrigés_rétrospectivement — conclusion retirée'
      };
    }
    return {
      state: DISCOVERY_REVISION_STATE.OBSOLETE,
      reason: 'plus_soutenue_par_les_faits'
    };
  }
  if (!before && !after) {
    return { state: DISCOVERY_REVISION_STATE.UNCHANGED, reason: 'absent_des_deux_côtés' };
  }

  const sameTitle = normText(before.title) === normText(after.title);
  const sameBody = normText(before.body) === normText(after.body);
  const beforeP7 = before?.metrics?.p7?.implication?.code || null;
  const afterP7 = after?.metrics?.p7?.implication?.code || null;
  const beforeP7Text = normText(before?.metrics?.p7?.implication?.text);
  const afterP7Text = normText(after?.metrics?.p7?.implication?.text);

  if (sameTitle && sameBody && beforeP7 === afterP7 && beforeP7Text === afterP7Text) {
    return {
      state: DISCOVERY_REVISION_STATE.UNCHANGED,
      reason: 'texte_et_implication_identiques'
    };
  }

  if (sameTitle && (!sameBody || beforeP7 !== afterP7 || beforeP7Text !== afterP7Text)) {
    return {
      state: DISCOVERY_REVISION_STATE.MODIFIED,
      reason: 'même_phénomène_contenu_ou_implication_révisée'
    };
  }

  if (!sameTitle && before?.kind === after?.kind) {
    return {
      state: DISCOVERY_REVISION_STATE.CONTEXT_CHANGED,
      reason: 'même_kind_lecture_différente'
    };
  }

  return {
    state: DISCOVERY_REVISION_STATE.MODIFIED,
    reason: 'écart_titre_ou_corps'
  };
}

/**
 * Applique une correction de reps sur un snapshot **cloné** (jamais destructif sur l’entrée).
 */
export function applySessionRepCorrection(snapshot, { storageKey, afterValue }) {
  if (!snapshot || typeof snapshot !== 'object' || !storageKey) {
    return { ok: false, reason: 'invalid_input', snapshot: snapshot || null };
  }
  const next = {
    ...snapshot,
    reps: { ...(snapshot.reps || {}) },
    checkedExercises: { ...(snapshot.checkedExercises || {}) }
  };
  const before = next.reps[storageKey];
  const n = Number(afterValue);
  if (!Number.isFinite(n) || n < 0) {
    return { ok: false, reason: 'invalid_after_value', snapshot };
  }
  if (n === 0) {
    delete next.reps[storageKey];
    delete next.checkedExercises[storageKey];
  } else {
    next.reps[storageKey] = n;
    next.checkedExercises[storageKey] = true;
  }
  return {
    ok: true,
    snapshot: next,
    beforeValue: before == null ? null : Number(before),
    afterValue: n,
    sourceMutatedInPlace: false
  };
}

/**
 * Réconcilie la mémoire : correction ≠ évolution sportive.
 */
export function reconcileMemoryAfterCorrection({
  priorMemory = null,
  revisions = [],
  mutation = null,
  asOf = null
} = {}) {
  let memory = priorMemory
    ? JSON.parse(JSON.stringify(priorMemory))
    : emptyAnalyticalMemory();

  const correctionLog = Array.isArray(memory.corrections) ? [...memory.corrections] : [];
  correctionLog.push({
    at: asOf || mutation?.recordedAt || new Date().toISOString(),
    mutationKind: mutation?.kind || MUTATION_KIND.UNKNOWN,
    storageKey: mutation?.storageKey || null,
    exerciseId: mutation?.exerciseId || null,
    date: mutation?.date || null,
    beforeValue: mutation?.beforeValue ?? null,
    afterValue: mutation?.afterValue ?? null,
    knowledgeKind: 'retrospective_data_correction',
    notSportEvolution: true
  });
  memory.corrections = correctionLog.slice(-80);

  for (const rev of revisions || []) {
    const id = rev.phenomenonId || rev.key;
    if (!id) continue;
    if (
      rev.state === DISCOVERY_REVISION_STATE.WITHDRAWN_BY_CORRECTION ||
      rev.state === DISCOVERY_REVISION_STATE.OBSOLETE
    ) {
      memory = upsertPhenomenon(memory, {
        id,
        exerciseId: mutation?.exerciseId || null,
        phenomenon: rev.kind || 'discovery',
        state: 'withdrawn_data_correction',
        transition: 'data_correction',
        previousConclusion: rev.beforeTitle || null,
        lastConclusion: null,
        updatedAt: asOf || null,
        proofIds: [`correction:${mutation?.storageKey || mutation?.date || 'x'}`]
      });
      continue;
    }
    if (
      rev.state === DISCOVERY_REVISION_STATE.MODIFIED ||
      rev.state === DISCOVERY_REVISION_STATE.CONTEXT_CHANGED
    ) {
      memory = upsertPhenomenon(memory, {
        id,
        exerciseId: mutation?.exerciseId || null,
        phenomenon: rev.kind || 'discovery',
        state: 'revised_after_correction',
        transition: 'data_correction',
        previousConclusion: rev.beforeTitle || null,
        lastConclusion: rev.afterTitle || null,
        updatedAt: asOf || null,
        proofIds: [`correction:${mutation?.storageKey || 'x'}`]
      });
    }
  }

  const priority = decideInformativePriority({
    transition: 'data_correction',
    newFacts: false,
    supportCount: revisions.filter((r) => r.state === DISCOVERY_REVISION_STATE.MODIFIED).length
  });

  return {
    memory,
    priority,
    fabricatedSportEpisode: false,
    note: 'Correction rétrospective — aucun nouvel épisode comportemental artificiel.'
  };
}

/**
 * Parcours vertical : correction d’une séance ancienne.
 *
 * @param {object} opts
 * @param {object} opts.snapshotBefore — données avant correction
 * @param {string} opts.storageKey — clé `date_exerciseId`
 * @param {number} opts.afterValue — nouvelles reps
 * @param {Array} opts.discoveriesBefore — cartes/découvertes publiées avant
 * @param {Function} opts.recomputeDiscoveries — (snapshot) => discoveries[]
 * @param {Function} [opts.recomputeP7] — (discoveries, snapshot) => discoveries enrichies
 * @param {string[]} [opts.periodsOrder]
 * @param {object} [opts.periodWindows] — { period: {start,end} }
 * @param {object} [opts.priorMemory]
 */
export function runHistoricalSessionCorrectionPass({
  snapshotBefore,
  storageKey,
  afterValue,
  discoveriesBefore = [],
  recomputeDiscoveries,
  recomputeP7 = null,
  periodsOrder = ['today', '7d', '30d', '3m', '6m', '1y', '2y', 'all'],
  periodWindows = {},
  priorMemory = null,
  dataRevisionBefore = null
} = {}) {
  if (typeof recomputeDiscoveries !== 'function') {
    return { ok: false, reason: 'recomputeDiscoveries_required' };
  }

  const applied = applySessionRepCorrection(snapshotBefore, { storageKey, afterValue });
  if (!applied.ok) return { ok: false, reason: applied.reason };

  const mutation = describeSessionCorrectionMutation({
    storageKey,
    beforeValue: applied.beforeValue,
    afterValue: applied.afterValue,
    mutationKind:
      applied.beforeValue == null
        ? MUTATION_KIND.NEW_SESSION
        : MUTATION_KIND.HISTORICAL_SESSION_CORRECTION
  });

  // Empreinte avant/après — les sources d’entrée ne sont pas mutées en place.
  const fpBefore =
    dataRevisionBefore || fingerprintWorkoutAnalytics(snapshotBefore);
  const fpAfter = fingerprintWorkoutAnalytics(applied.snapshot);
  const sourcesUnchanged =
    fingerprintWorkoutAnalytics(snapshotBefore) === fpBefore;

  const impact = buildDependencyImpactReport({
    mutation,
    discoveries: discoveriesBefore,
    periodsOrder,
    periodWindows
  });

  const gen = nextAnalysisGeneration({
    dataRevision: fpAfter,
    period: impact.periods[0] || null
  });

  // Recalcul ciblé : on recalcule les découvertes ; le rapport dit lesquelles
  // étaient indépendantes (conservées) vs à remplacer.
  let afterDiscoveries = recomputeDiscoveries(applied.snapshot) || [];
  if (typeof recomputeP7 === 'function') {
    afterDiscoveries = recomputeP7(afterDiscoveries, applied.snapshot) || afterDiscoveries;
  }

  const beforeByKey = new Map((discoveriesBefore || []).map((d) => [discoveryKey(d), d]));
  const afterByKey = new Map((afterDiscoveries || []).map((d) => [discoveryKey(d), d]));
  const keys = new Set([...beforeByKey.keys(), ...afterByKey.keys()]);

  const revisions = [];
  for (const key of keys) {
    const before = beforeByKey.get(key) || null;
    const after = afterByKey.get(key) || null;
    // Si la carte avant était indépendante et existe encore à l’identique → inchangée.
    const priorImpact = before
      ? impact.independentDiscoveries.find(
          (x) => x.id === (before.id || before.kind) || discoveryKey(before) === key
        )
      : null;
    const cls = classifyDiscoveryRevision(before, after, { mutation });
    revisions.push({
      key,
      phenomenonId: extractDiscoveryDependencyAnchors(after || before).phenomenonIds[0] || key,
      kind: (after || before)?.kind || null,
      beforeTitle: before?.title || null,
      afterTitle: after?.title || null,
      beforeP7: before?.metrics?.p7?.implication?.code || null,
      afterP7: after?.metrics?.p7?.implication?.code || null,
      state: cls.state,
      reason: cls.reason,
      wasIndependent: Boolean(priorImpact)
    });
  }

  const memoryPack = reconcileMemoryAfterCorrection({
    priorMemory,
    revisions,
    mutation,
    asOf: mutation.recordedAt
  });

  const gate = acceptComputeResult({
    expectedGenerationId: gen.generationId,
    resultGenerationId: gen.generationId,
    expectedDataRevision: fpAfter,
    resultDataRevision: fpAfter,
    expectedRequestId: gen.requestId,
    resultRequestId: gen.requestId
  });

  const published = afterDiscoveries;
  const withdrawn = revisions.filter(
    (r) =>
      r.state === DISCOVERY_REVISION_STATE.WITHDRAWN_BY_CORRECTION ||
      r.state === DISCOVERY_REVISION_STATE.OBSOLETE
  );
  const modified = revisions.filter(
    (r) =>
      r.state === DISCOVERY_REVISION_STATE.MODIFIED ||
      r.state === DISCOVERY_REVISION_STATE.CONTEXT_CHANGED
  );
  const unchangedIndependent = revisions.filter(
    (r) => r.state === DISCOVERY_REVISION_STATE.UNCHANGED && r.wasIndependent
  );

  return {
    ok: true,
    schema: P8_REVISION_SCHEMA,
    mutation,
    fingerprints: { before: fpBefore, after: fpAfter, sourcesUnchanged },
    impact,
    generation: gen,
    publicationGate: gate,
    discoveriesAfter: published,
    revisions,
    summary: {
      periodsAffected: impact.periods,
      periodsSkipped: (impact.periodsSkipped || []).map((p) => p.period || p),
      withdrawnCount: withdrawn.length,
      modifiedCount: modified.length,
      unchangedIndependentCount: unchangedIndependent.length,
      p7Obsolete: revisions.some(
        (r) =>
          r.beforeP7 &&
          (!r.afterP7 ||
            r.state === DISCOVERY_REVISION_STATE.WITHDRAWN_BY_CORRECTION ||
            r.state === DISCOVERY_REVISION_STATE.MODIFIED)
      )
    },
    memory: memoryPack,
    // Comparaison éventuelle avec un recalcul de référence (test I).
    compareToFullRecompute(fullDiscoveries) {
      const fullKeys = new Set((fullDiscoveries || []).map(discoveryKey));
      const incKeys = new Set((published || []).map(discoveryKey));
      const missing = [...fullKeys].filter((k) => !incKeys.has(k));
      const extra = [...incKeys].filter((k) => !fullKeys.has(k));
      return {
        equivalent: missing.length === 0 && extra.length === 0,
        missing,
        extra
      };
    }
  };
}

/**
 * Deux mutations rapides : ne publier que le résultat le plus frais.
 */
export function resolveOutOfOrderCompletions(results = []) {
  if (!results.length) return { accepted: null, rejected: [] };
  let best = results[0];
  for (let i = 1; i < results.length; i += 1) {
    best = pickFreshestResult(best, results[i]);
  }
  const rejected = results.filter((r) => r !== best).map((r) => ({
    generationId: r.generationId,
    reason: 'generation_superseded'
  }));
  return { accepted: best, rejected };
}

export { MUTATION_KIND, IMPACT_DECISION, DISCOVERY_REVISION_STATE as REVISION_STATE };
