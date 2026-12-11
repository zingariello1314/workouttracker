/**
 * Signatures de format APE — prescription et réalisation.
 * Un total seul ne produit jamais un schéma inventé (n×r).
 */

import { APE_LOAD_MODE, APE_PROOF } from './apeConstants.js';

/**
 * @param {string|null|undefined} seriesText
 * @returns {{ kind: string, sets: number|null, repsPerSet: number|null, vector: number[]|null, total: number|null, display: string|null, volumeMode: 'reps'|'seconds'|'minutes'|null }}
 */
export function signatureFromPrescriptionSeries(seriesText) {
  const original = String(seriesText || '').trim();
  if (!original) {
    return emptySignature('empty_prescription');
  }

  const normalized = original
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/x/gi, '×')
    .replace(/rep[s]?/gi, '')
    .trim();

  const timeMatch = normalized.match(/^(\d+)\s*×\s*(\d+(?:\.\d+)?)\s*(s|sec|seconds?|min|minutes?)$/i);
  if (timeMatch) {
    const sets = parseInt(timeMatch[1], 10);
    const val = Number(timeMatch[2]);
    const unit = /min/.test(timeMatch[3]) ? 'minutes' : 'seconds';
    return {
      kind: 'uniform_duration',
      sets,
      repsPerSet: val,
      vector: Array.from({ length: sets }, () => val),
      total: sets * val,
      display: `${sets}×${val} ${unit === 'minutes' ? 'min' : 's'}`,
      volumeMode: unit,
      reason: null
    };
  }

  const rangeMatch = normalized.match(/^(\d+)\s*×\s*(\d+)\s*-\s*(\d+)$/);
  if (rangeMatch) {
    const sets = parseInt(rangeMatch[1], 10);
    const min = parseInt(rangeMatch[2], 10);
    const max = parseInt(rangeMatch[3], 10);
    return {
      kind: 'uniform_range',
      sets,
      repsPerSet: null,
      repsMin: min,
      repsMax: max,
      vector: null,
      total: null,
      display: `${sets}×${min}-${max}`,
      volumeMode: 'reps',
      reason: null
    };
  }

  const fixedMatch = normalized.match(/^(\d+)\s*×\s*(\d+)$/);
  if (fixedMatch) {
    const sets = parseInt(fixedMatch[1], 10);
    const reps = parseInt(fixedMatch[2], 10);
    return {
      kind: 'uniform_reps',
      sets,
      repsPerSet: reps,
      vector: Array.from({ length: sets }, () => reps),
      total: sets * reps,
      display: `${sets}×${reps}`,
      volumeMode: 'reps',
      reason: null
    };
  }

  const pyramid = normalized.match(/^(\d+(?:\-\d+){2,})$/);
  if (pyramid) {
    const vector = pyramid[1].split('-').map((n) => parseInt(n, 10)).filter((n) => Number.isFinite(n));
    if (vector.length >= 3) {
      return {
        kind: 'heterogeneous_vector',
        sets: vector.length,
        repsPerSet: null,
        vector,
        total: vector.reduce((s, n) => s + n, 0),
        display: vector.join('+'),
        volumeMode: 'reps',
        reason: null
      };
    }
  }

  return {
    ...emptySignature('unparsed_prescription'),
    display: original
  };
}

/**
 * @param {{ sets?: Array<{ reps?: number, weight?: number|null }>, totalReps?: number|null, structureProof?: string }} input
 */
export function signatureFromRealization(input = {}) {
  const structureProof = input.structureProof || null;
  const sets = Array.isArray(input.sets) ? input.sets : [];
  const hasDeclaredTotal =
    input.totalReps != null &&
    String(input.totalReps).trim() !== '' &&
    Number.isFinite(Number(input.totalReps));
  const detailed = sets
    .map((s) => Math.max(0, Math.floor(Number(s?.reps) || 0)))
    .filter((n) => Number.isFinite(n));

  if (structureProof === APE_PROOF.CONTRADICTORY) {
    return {
      kind: 'contradictory',
      sets: null,
      repsPerSet: null,
      vector: null,
      total: hasDeclaredTotal ? Number(input.totalReps) : null,
      display: null,
      volumeMode: 'reps',
      structureProof: APE_PROOF.CONTRADICTORY,
      reason: 'contradiction_total_vs_sets'
    };
  }

  if (detailed.length > 0) {
    const vector = detailed;
    const total = vector.reduce((s, n) => s + n, 0);
    const declaredTotal = hasDeclaredTotal ? Number(input.totalReps) : null;
    if (declaredTotal != null && declaredTotal !== total) {
      return {
        kind: 'contradictory',
        sets: vector.length,
        repsPerSet: null,
        vector,
        total: declaredTotal,
        detailTotal: total,
        display: null,
        volumeMode: 'reps',
        structureProof: APE_PROOF.CONTRADICTORY,
        reason: 'contradiction_total_vs_sets'
      };
    }
    const uniform = vector.every((r) => r === vector[0]);
    if (uniform) {
      return {
        kind: 'uniform_reps',
        sets: vector.length,
        repsPerSet: vector[0],
        vector,
        total,
        display: `${vector.length}×${vector[0]}`,
        volumeMode: 'reps',
        structureProof: structureProof || APE_PROOF.CONFIRMED,
        reason: null
      };
    }
    return {
      kind: 'heterogeneous_vector',
      sets: vector.length,
      repsPerSet: null,
      vector,
      total,
      display: vector.join('+'),
      volumeMode: 'reps',
      structureProof: structureProof || APE_PROOF.CONFIRMED,
      reason: null
    };
  }

  const totalOnly = hasDeclaredTotal ? Number(input.totalReps) : null;
  if (totalOnly != null && totalOnly > 0) {
    return {
      kind: 'total_only',
      sets: null,
      repsPerSet: null,
      vector: null,
      total: totalOnly,
      display: `${totalOnly} reps`,
      volumeMode: 'reps',
      structureProof: APE_PROOF.TOTAL_ONLY,
      reason: 'total_without_sets'
    };
  }

  return emptySignature('no_realization');
}

/**
 * Charge / mode pour la signature de contexte (pas de conversion inventée).
 * @param {{ weight?: number|null, weightMode?: string|null, explicitZero?: boolean, bodyweightKnown?: boolean }} load
 */
export function normalizeLoadContext(load = {}) {
  if (load == null || typeof load !== 'object') {
    return { mode: APE_LOAD_MODE.UNKNOWN, weight: null, fingerprint: 'load:unknown' };
  }
  if (load.explicitZero === true) {
    return { mode: APE_LOAD_MODE.ADDED, weight: 0, fingerprint: 'load:added:0' };
  }
  if (load.weight == null || !Number.isFinite(Number(load.weight))) {
    if (load.bodyweightKnown === true) {
      return { mode: APE_LOAD_MODE.BODYWEIGHT, weight: null, fingerprint: 'load:bw' };
    }
    return { mode: APE_LOAD_MODE.ABSENT, weight: null, fingerprint: 'load:absent' };
  }
  const weight = Number(load.weight);
  const modeRaw = String(load.weightMode || '').toLowerCase();
  let mode = APE_LOAD_MODE.TOTAL;
  if (modeRaw === 'perhand' || modeRaw === 'per_arm' || modeRaw === 'perarm') {
    mode = APE_LOAD_MODE.PER_ARM;
  } else if (modeRaw === 'assisted' || modeRaw === 'assistance') {
    mode = APE_LOAD_MODE.ASSISTED;
  } else if (modeRaw === 'added' || weight > 0) {
    mode = APE_LOAD_MODE.ADDED;
  }
  return {
    mode,
    weight,
    fingerprint: `load:${mode}:${weight}`
  };
}

/**
 * Empreinte de structure seule (séries/reps/durée), sans charge.
 */
export function structureFingerprint(signature) {
  if (!signature || signature.kind === 'empty' || signature.kind === 'contradictory') {
    return null;
  }
  if (signature.kind === 'total_only') {
    return null;
  }
  if (signature.kind === 'uniform_reps' || signature.kind === 'uniform_duration') {
    return `fmt:${signature.kind}:${signature.sets}x${signature.repsPerSet}`;
  }
  if (signature.kind === 'heterogeneous_vector' && Array.isArray(signature.vector)) {
    return `fmt:vector:${signature.vector.join('+')}`;
  }
  if (signature.kind === 'uniform_range') {
    return `fmt:range:${signature.sets}x${signature.repsMin}-${signature.repsMax}`;
  }
  return null;
}

/**
 * Empreinte stable d'un format pour concordance (indépendante du jour de semaine).
 * Si la charge est absente/non spécifiée, seule la structure compte.
 */
export function formatFingerprint(signature, loadContext = null) {
  const structure = structureFingerprint(signature);
  if (!structure) return null;
  const loadFp = loadContext?.fingerprint;
  if (!loadFp || loadFp === 'load:unspecified' || loadFp === 'load:absent' || loadFp === 'load:unknown') {
    return structure;
  }
  return `${structure}|${loadFp}`;
}

/**
 * Concordance de format : ignore la charge si l'un des deux contextes ne la spécifie pas.
 */
export function formatsConcordant(signatureA, loadA, signatureB, loadB) {
  const structA = structureFingerprint(signatureA);
  const structB = structureFingerprint(signatureB);
  if (!structA || !structB || structA !== structB) return false;
  const fpA = formatFingerprint(signatureA, loadA);
  const fpB = formatFingerprint(signatureB, loadB);
  if (!fpA || !fpB) return false;
  // Si l'un n'a que la structure, la structure égale suffit.
  if (!fpA.includes('|') || !fpB.includes('|')) return true;
  return fpA === fpB;
}

/**
 * Hausse relative de volume (reps/durée) entre prescription et candidat.
 * @returns {number|null} ratio (0.25 = +25 %), null si incalculable
 */
export function relativeVolumeJump(fromSignature, toSignature) {
  const a = fromSignature?.total;
  const b = toSignature?.total;
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0) return null;
  return (b - a) / a;
}

function emptySignature(reason) {
  return {
    kind: 'empty',
    sets: null,
    repsPerSet: null,
    vector: null,
    total: null,
    display: null,
    volumeMode: null,
    structureProof: APE_PROOF.UNKNOWN,
    reason
  };
}
