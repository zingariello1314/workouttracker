/**
 * P8 — Garde-fou de concurrence publication.
 * Empêche qu’un calcul plus ancien termine après un plus récent
 * et republie des conclusions périmées.
 */

export const P8_CONCURRENCY_SCHEMA = 'momentum.p8ConcurrencyGate.v1';

let _generation = 0;

export function nextAnalysisGeneration(meta = {}) {
  _generation += 1;
  return {
    schema: P8_CONCURRENCY_SCHEMA,
    generationId: _generation,
    startedAt: new Date().toISOString(),
    dataRevision: meta.dataRevision || null,
    period: meta.period || null,
    requestId: meta.requestId || `p8-${_generation}-${Date.now()}`
  };
}

/** Test-only / reset. */
export function resetAnalysisGenerationForTests() {
  _generation = 0;
}

/**
 * Accepte le résultat seulement s’il correspond à la génération courante attendue
 * et à l’empreinte de données.
 */
export function acceptComputeResult({
  expectedGenerationId,
  resultGenerationId,
  expectedDataRevision = null,
  resultDataRevision = null,
  expectedRequestId = null,
  resultRequestId = null
} = {}) {
  if (
    expectedGenerationId != null &&
    resultGenerationId != null &&
    Number(expectedGenerationId) !== Number(resultGenerationId)
  ) {
    return {
      accept: false,
      reason: 'generation_superseded',
      detail: `attendu ${expectedGenerationId}, reçu ${resultGenerationId}`
    };
  }
  if (
    expectedDataRevision != null &&
    resultDataRevision != null &&
    String(expectedDataRevision) !== String(resultDataRevision)
  ) {
    return {
      accept: false,
      reason: 'data_revision_mismatch',
      detail: `attendu ${expectedDataRevision}, reçu ${resultDataRevision}`
    };
  }
  if (
    expectedRequestId != null &&
    resultRequestId != null &&
    String(expectedRequestId) !== String(resultRequestId)
  ) {
    return {
      accept: false,
      reason: 'requestId',
      detail: `attendu ${expectedRequestId}, reçu ${resultRequestId}`
    };
  }
  return { accept: true, reason: 'current' };
}

/**
 * Ordonne deux résultats concurrents : le plus récent gagne.
 */
export function pickFreshestResult(a, b) {
  const ga = Number(a?.generationId);
  const gb = Number(b?.generationId);
  if (Number.isFinite(ga) && Number.isFinite(gb)) {
    return ga >= gb ? a : b;
  }
  const ta = Date.parse(a?.completedAt || a?.startedAt || 0) || 0;
  const tb = Date.parse(b?.completedAt || b?.startedAt || 0) || 0;
  return ta >= tb ? a : b;
}

/**
 * Point de publication produit unifié : génération UI + empreinte + requestId worker.
 * Un seul verdict — pas de gates concurrents incompatibles.
 * @param {object} opts
 * @param {number} opts.uiGeneration — gen locale (useRecapTabMetrics genRef)
 * @param {number} opts.resultGeneration — génération du résultat candidat
 * @param {string} [opts.expectedDataRevision]
 * @param {string} [opts.resultDataRevision]
 * @param {string} [opts.expectedRequestId]
 * @param {string} [opts.resultRequestId]
 * @param {boolean} [opts.allowMemoryWrite=true] — si reject → caller ne doit pas écrire la mémoire
 */
export function decideProductPublication(opts = {}) {
  const base = acceptComputeResult({
    expectedGenerationId: opts.uiGeneration,
    resultGenerationId: opts.resultGeneration,
    expectedDataRevision: opts.expectedDataRevision,
    resultDataRevision: opts.resultDataRevision,
    expectedRequestId: opts.expectedRequestId,
    resultRequestId: opts.resultRequestId
  });
  if (!base.accept) {
    return {
      ...base,
      publish: false,
      writeMemory: false,
      schema: P8_CONCURRENCY_SCHEMA
    };
  }
  return {
    accept: true,
    publish: true,
    writeMemory: opts.allowMemoryWrite !== false,
    reason: 'current',
    schema: P8_CONCURRENCY_SCHEMA
  };
}
