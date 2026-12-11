/**
 * Fixtures synthétiques APE — profils isolés, aucune donnée réelle.
 */

import { APE_LOAD_MODE, APE_PROOF } from './apeConstants.js';
import { normalizeLoadContext, signatureFromRealization } from './apeFormatSignature.js';
import { buildSlotId } from './apeOccurrenceKeys.js';

/**
 * @param {object} opts
 * @param {string} opts.date
 * @param {string} opts.slotDay — ex. 'lundi'
 * @param {number[]} [opts.sets] — vecteur de reps
 * @param {number|null} [opts.totalReps]
 * @param {string} [opts.structureProof]
 * @param {object} [opts.load]
 * @param {string} [opts.relation]
 * @param {boolean} [opts.confirmed]
 * @param {string} [opts.variant]
 */
export function makeEvidence(opts) {
  const slotId = buildSlotId(opts.slotDay || 'lundi', opts.variant || 'main');
  const signature = signatureFromRealization({
    sets: (opts.sets || []).map((reps) => ({ reps })),
    totalReps: opts.totalReps,
    structureProof: opts.structureProof || (opts.sets?.length ? APE_PROOF.CONFIRMED : APE_PROOF.TOTAL_ONLY)
  });
  const load = normalizeLoadContext(
    opts.load || { bodyweightKnown: true, weight: null, weightMode: null }
  );
  return {
    date: opts.date,
    slotId,
    realizationId: opts.realizationId || `real:${opts.date}|${slotId}`,
    signature,
    load,
    structureProof: signature.structureProof,
    planProof: opts.planProof || 'demonstrated',
    identityProof: opts.identityProof || APE_PROOF.CONFIRMED,
    identityAmbiguous: opts.identityAmbiguous === true,
    planUnproven: opts.planUnproven === true,
    confirmed: opts.confirmed !== false,
    workType: opts.workType || 'classique',
    relation: opts.relation || 'supports',
    feelFavorable: opts.feelFavorable,
    difficultyHigh: opts.difficultyHigh,
    painDeclared: opts.painDeclared,
    maxEffort: opts.maxEffort
  };
}

export function makeUniformSets(setCount, reps) {
  return Array.from({ length: setCount }, () => reps);
}

export function bodyweightLoad() {
  return normalizeLoadContext({ bodyweightKnown: true });
}

export function addedLoad(kg, mode = 'added') {
  return normalizeLoadContext({ weight: kg, weightMode: mode });
}

export { APE_LOAD_MODE, buildSlotId };
