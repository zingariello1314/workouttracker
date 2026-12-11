/**
 * Suivi après adaptation (§12) — ne confond pas acceptation et progrès sportif.
 */

import { APE_MATURITY } from './apeConstants.js';
import { formatsConcordant } from './apeFormatSignature.js';
import { hardExcludeEvidence } from './apeComparability.js';
import { resolveApePolicy } from './apePolicy.js';

/**
 * @param {object} args
 * @param {object} args.adoptedSignature — format réellement choisi
 * @param {import('./apeComparability.js').ApeEvidenceRow[]} args.evidenceAfter — réalisations sous la nouvelle prescription
 * @param {object} [args.policy]
 */
export function evaluateFollowUp({ adoptedSignature, evidenceAfter = [], policy = null } = {}) {
  const pol = resolveApePolicy(policy);
  const eligible = [];
  for (const row of evidenceAfter || []) {
    const hard = hardExcludeEvidence(row);
    if (hard.excluded) continue;
    eligible.push(row);
  }

  const n = eligible.length;
  if (n === 0) {
    return {
      status: 'indeterminate',
      maturity: APE_MATURITY.OBSERVED,
      reason: 'no_eligible_realizations',
      eligible: 0,
      concordant: 0,
      claimProgress: false
    };
  }
  if (n < pol.followUpPreliminaryAfter) {
    return {
      status: 'following',
      maturity: APE_MATURITY.OBSERVED,
      reason: 'first_observations_only',
      eligible: n,
      concordant: countConcordant(eligible, adoptedSignature),
      claimProgress: false
    };
  }

  const window = eligible.slice(-4);
  const concordant = countConcordant(window, adoptedSignature);
  const last = window[window.length - 1];
  const lastOk = formatsConcordant(last.signature, last.load, adoptedSignature, last.load);

  let status = 'indeterminate';
  if (window.length >= 3 && concordant >= 3 && lastOk) status = 'maintained';
  else if (window.length >= 3 && concordant <= 1 && !lastOk) status = 'not_maintained';
  else if (concordant > 0 && concordant < window.length) status = 'partial';
  else if (n < pol.followUpBalanceAfter) status = 'following';

  return {
    status,
    maturity:
      status === 'maintained'
        ? APE_MATURITY.CONSOLIDATED
        : status === 'partial'
          ? APE_MATURITY.VARIABLE
          : APE_MATURITY.OBSERVED,
    reason: null,
    eligible: n,
    windowSize: window.length,
    concordant,
    lastConcordant: lastOk,
    claimProgress: false // acceptation ≠ progrès physiologique
  };
}

function countConcordant(rows, adoptedSignature) {
  let n = 0;
  for (const row of rows) {
    if (formatsConcordant(row.signature, row.load, adoptedSignature, row.load)) n += 1;
  }
  return n;
}
