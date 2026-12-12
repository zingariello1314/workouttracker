/**
 * Comparabilité APE — résultat explicable, pas un score opaque.
 */

import { APE_COMPARISON, APE_PROOF, APE_REASON } from './apeConstants.js';
import { formatFingerprint, formatsConcordant } from './apeFormatSignature.js';

/**
 * @typedef {object} ApeEvidenceRow
 * @property {string} date
 * @property {string} [slotId]
 * @property {string} [realizationId]
 * @property {object} signature
 * @property {object} [load]
 * @property {string} [structureProof]
 * @property {string} [planProof]
 * @property {string} [identityProof]
 * @property {boolean} [confirmed]
 * @property {string} [workType] classique|max|gtg|complement|warmup|exceptional
 */

/**
 * Filtre dur avant comparaison (§4.2).
 * @param {ApeEvidenceRow} row
 */
export function hardExcludeEvidence(row) {
  if (!row) return { excluded: true, reason: APE_REASON.INSUFFICIENT_EVIDENCE };
  if (row.confirmed === false) {
    return { excluded: true, reason: 'unconfirmed_source' };
  }
  if (row.identityProof === APE_PROOF.UNKNOWN || row.identityAmbiguous === true) {
    return { excluded: true, reason: APE_REASON.IDENTITY_AMBIGUOUS };
  }
  if (row.planProof === 'non_reconstructible' || row.planUnproven === true) {
    return { excluded: true, reason: APE_REASON.PLAN_UNPROVEN };
  }
  const work = String(row.workType || 'classique').toLowerCase();
  if (['max', 'gtg', 'complement', 'warmup', 'échauffement', 'exceptional'].includes(work)) {
    return { excluded: true, reason: 'non_classic_work' };
  }
  if (row.structureProof === APE_PROOF.RECONSTRUCTED) {
    // Autofill / inférence non confirmée par l'utilisateur : jamais une preuve de structure.
    return { excluded: true, reason: 'unconfirmed_structure' };
  }
  if (row.signature?.kind === 'contradictory') {
    return { excluded: true, reason: APE_REASON.UNKNOWN_SET_STRUCTURE };
  }
  if (row.signature?.kind === 'total_only' || row.structureProof === APE_PROOF.TOTAL_ONLY) {
    return { excluded: true, reason: APE_REASON.TOTAL_WITHOUT_SETS };
  }
  if (row.signature?.kind === 'empty' || !row.signature) {
    return { excluded: true, reason: APE_REASON.INSUFFICIENT_EVIDENCE };
  }
  return { excluded: false, reason: null };
}

/**
 * Compare deux contextes d'exécution.
 */
export function compareExecutionContexts(a, b, { requireLoad = false } = {}) {
  const limitations = [];
  const differences = [];
  const unknowns = [];

  if (!a?.signature || !b?.signature) {
    return {
      result: APE_COMPARISON.UNKNOWN,
      limitations: ['missing_signature'],
      differences,
      unknowns: ['signature'],
      sameFormat: false
    };
  }

  const fpA = formatFingerprint(a.signature, a.load);
  const fpB = formatFingerprint(b.signature, b.load);
  if (!fpA || !fpB) {
    unknowns.push('format_fingerprint');
  }

  if (a.signature.volumeMode && b.signature.volumeMode && a.signature.volumeMode !== b.signature.volumeMode) {
    return {
      result: APE_COMPARISON.INCOMPATIBLE,
      limitations: ['volume_mode_mismatch'],
      differences: ['volumeMode'],
      unknowns,
      sameFormat: false
    };
  }

  if (requireLoad) {
    if (!a.load || !b.load || a.load.mode === 'unknown' || a.load.mode === 'absent') {
      unknowns.push('load');
      return {
        result: APE_COMPARISON.LIMITED,
        limitations: [APE_REASON.UNKNOWN_LOAD],
        differences,
        unknowns,
        sameFormat: fpA != null && fpA === fpB
      };
    }
    if (a.load.mode !== b.load.mode) {
      return {
        result: APE_COMPARISON.INCOMPATIBLE,
        limitations: ['load_mode_mismatch'],
        differences: ['loadMode'],
        unknowns,
        sameFormat: false
      };
    }
    if (
      a.load.mode === 'per_arm' &&
      b.load.mode === 'total'
    ) {
      return {
        result: APE_COMPARISON.INCOMPATIBLE,
        limitations: ['per_arm_vs_total'],
        differences: ['loadMode'],
        unknowns,
        sameFormat: false
      };
    }
  } else if (a.load && b.load && a.load.fingerprint && b.load.fingerprint) {
    if (a.load.fingerprint !== b.load.fingerprint) {
      differences.push('load');
      limitations.push('load_changed');
    }
  } else {
    unknowns.push('load');
  }

  const sameFormat = fpA != null && fpB != null && fpA === fpB;
  if (differences.includes('load') && sameFormat === false) {
    return {
      result: APE_COMPARISON.LIMITED,
      limitations,
      differences,
      unknowns,
      sameFormat: false
    };
  }

  if (unknowns.length && !sameFormat) {
    return {
      result: APE_COMPARISON.LIMITED,
      limitations,
      differences,
      unknowns,
      sameFormat: false
    };
  }

  return {
    result: sameFormat ? APE_COMPARISON.COMPATIBLE : APE_COMPARISON.LIMITED,
    limitations,
    differences,
    unknowns,
    sameFormat,
    fingerprintA: fpA,
    fingerprintB: fpB
  };
}

/**
 * Partitionne une fenêtre d'évidences : éligibles / concordantes / divergentes / exclues.
 * @param {ApeEvidenceRow[]} rows
 * @param {object} candidateSignature
 * @param {object|null} candidateLoad
 */
export function partitionEvidenceWindow(rows, candidateSignature, candidateLoad = null) {
  const excluded = [];
  const eligible = [];
  const concordant = [];
  const divergent = [];
  const returnsToPlan = [];

  for (const row of rows || []) {
    const hard = hardExcludeEvidence(row);
    if (hard.excluded) {
      excluded.push({ row, reason: hard.reason });
      continue;
    }
    eligible.push(row);
    const cmp = compareExecutionContexts(
      { signature: row.signature, load: row.load },
      { signature: candidateSignature, load: candidateLoad },
      { requireLoad: Boolean(candidateLoad && candidateLoad.mode && candidateLoad.mode !== 'absent' && candidateLoad.mode !== 'unknown') }
    );
    const sameFormat = formatsConcordant(
      row.signature,
      row.load,
      candidateSignature,
      candidateLoad
    );
    if (sameFormat && cmp.result !== APE_COMPARISON.INCOMPATIBLE) {
      concordant.push(row);
    } else if (row.relation === 'returns_to_plan') {
      returnsToPlan.push(row);
      divergent.push(row);
    } else {
      divergent.push(row);
    }
  }

  return {
    eligible,
    concordant,
    divergent,
    returnsToPlan,
    excluded,
    counts: {
      eligible: eligible.length,
      concordant: concordant.length,
      divergent: divergent.length,
      excluded: excluded.length,
      returnsToPlan: returnsToPlan.length
    }
  };
}

