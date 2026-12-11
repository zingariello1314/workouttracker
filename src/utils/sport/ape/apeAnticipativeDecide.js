/**
 * Décision anticipative APE — essai réversible, jamais révision permanente (§6).
 */

import {
  APE_INTERVENTION,
  APE_KIND,
  APE_MATURITY,
  APE_REASON,
  APE_SCHEMA_VERSION
} from './apeConstants.js';
import { hardExcludeEvidence } from './apeComparability.js';
import {
  formatsConcordant,
  relativeVolumeJump,
  signatureFromPrescriptionSeries
} from './apeFormatSignature.js';
import { resolveApePolicy } from './apePolicy.js';

/**
 * Propose un petit essai si le format prescrit est régulièrement complété.
 * @param {object} args
 * @param {string} args.prescriptionSeries
 * @param {import('./apeComparability.js').ApeEvidenceRow[]} args.evidence — plus ancien → plus récent
 * @param {object} [args.policy]
 * @param {boolean} [args.locked]
 * @param {boolean} [args.reactiveProposalActive] — §6.4 / A07 : réactif prioritaire
 * @param {boolean} [args.maintenanceGoal]
 */
export function decideAnticipativeTrial(args = {}) {
  const policy = resolveApePolicy(args.policy);
  const prescription = signatureFromPrescriptionSeries(args.prescriptionSeries);

  if (args.locked || args.maintenanceGoal) {
    return trialAbstain([APE_REASON.LOCKED], policy, prescription);
  }
  if (args.reactiveProposalActive) {
    return trialAbstain([APE_REASON.REACTIVE_PRIORITY], policy, prescription);
  }
  if (!prescription || prescription.kind !== 'uniform_reps') {
    return trialAbstain([APE_REASON.UNSUPPORTED_PRESCRIPTION], policy, prescription);
  }

  const window = [...(args.evidence || [])]
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .slice(-policy.anticipativeWindowSize);

  const completed = [];
  for (const row of window) {
    const hard = hardExcludeEvidence(row);
    if (hard.excluded) continue;
    if (row.difficultyHigh === true || row.painDeclared === true || row.maxEffort === true) {
      return trialAbstain(['recent_difficulty_or_pain'], policy, prescription);
    }
    if (!formatsConcordant(row.signature, row.load, prescription, row.load)) continue;
    if (row.signature?.sets !== prescription.sets) continue;
    // séries intégralement complétées : total >= prescrit
    if (!Number.isFinite(row.signature?.total) || row.signature.total < prescription.total) continue;
    completed.push(row);
  }

  // Exiger consécutif depuis la fin
  const consecutive = countTrailingComplete(window, prescription);
  const favorableFeel = consecutive.rows.filter((r) => r.feelFavorable === true).length;
  const hasFeelData = consecutive.rows.some((r) => r.feelFavorable === true || r.feelFavorable === false);

  let eligible = false;
  let reasons = [];

  if (
    consecutive.count >= policy.anticipativeMinConsecutiveEasyFeel &&
    consecutive.rows.every((r) => r.feelFavorable === true)
  ) {
    eligible = true;
    reasons.push('easy_feel_shortcut');
  } else if (
    consecutive.count >= policy.anticipativeMinConsecutiveWithFeel &&
    favorableFeel >= policy.anticipativeMinFavorableFeel
  ) {
    eligible = true;
    reasons.push('completed_with_favorable_feel');
  } else if (!hasFeelData && consecutive.count >= policy.anticipativeMinConsecutiveNoFeel) {
    eligible = true;
    reasons.push('completed_without_feel_margin_unknown');
  } else {
    return trialAbstain(
      [APE_REASON.INSUFFICIENT_EVIDENCE, `consecutive:${consecutive.count}`],
      policy,
      prescription
    );
  }

  const trialSignature = buildSmallestRepStep(prescription);
  if (!trialSignature) {
    return trialAbstain(['no_valid_small_step'], policy, prescription);
  }

  const jump = relativeVolumeJump(prescription, trialSignature);
  if (jump != null && jump > policy.anticipativeHardVolumeCap) {
    // ne pas imposer +25% (4×5→5×5) comme premier essai
    return {
      schemaVersion: APE_SCHEMA_VERSION,
      policyVersion: policy.version,
      kind: APE_KIND.ANTICIPATIVE,
      maturity: APE_MATURITY.EMERGING,
      intervention: APE_INTERVENTION.TRIAL_OPTIONAL,
      reasons: [...reasons, 'step_exceeds_cap_offer_free_trial'],
      prescription,
      trialSignature: null,
      freeTrial: true,
      proposeTrial: true,
      proposeRevision: false,
      volumeJump: jump
    };
  }

  return {
    schemaVersion: APE_SCHEMA_VERSION,
    policyVersion: policy.version,
    kind: APE_KIND.ANTICIPATIVE,
    maturity: APE_MATURITY.EMERGING,
    intervention: APE_INTERVENTION.TRIAL_OPTIONAL,
    reasons,
    prescription,
    trialSignature,
    freeTrial: false,
    proposeTrial: eligible,
    proposeRevision: false,
    volumeJump: jump,
    consecutiveCompleted: consecutive.count,
    favorableFeel
  };
}

function countTrailingComplete(window, prescription) {
  const rows = [];
  for (let i = window.length - 1; i >= 0; i -= 1) {
    const row = window[i];
    const hard = hardExcludeEvidence(row);
    if (hard.excluded) break;
    if (!formatsConcordant(row.signature, row.load, prescription, null)) break;
    if (!Number.isFinite(row.signature?.total) || row.signature.total < prescription.total) break;
    rows.unshift(row);
  }
  return { count: rows.length, rows };
}

/**
 * Premier palier : +1 rep sur la première série (ex. 4×5 → 6/5/5/5) si représentable.
 * Sinon  n×(r+1) seulement si le jump reste dans le budget — sinon null.
 */
export function buildSmallestRepStep(prescription) {
  if (!prescription || prescription.kind !== 'uniform_reps') return null;
  const sets = prescription.sets;
  const reps = prescription.repsPerSet;
  if (!sets || !reps) return null;

  const vector = Array.from({ length: sets }, (_, i) => (i === 0 ? reps + 1 : reps));
  const total = vector.reduce((s, n) => s + n, 0);
  const jump = (total - prescription.total) / prescription.total;
  if (jump <= 0.15) {
    return {
      kind: 'heterogeneous_vector',
      sets,
      repsPerSet: null,
      vector,
      total,
      display: vector.join('+'),
      volumeMode: 'reps',
      reason: null
    };
  }
  return null;
}

function trialAbstain(reasons, policy, prescription) {
  return {
    schemaVersion: APE_SCHEMA_VERSION,
    policyVersion: policy.version,
    kind: APE_KIND.ANTICIPATIVE,
    maturity: APE_MATURITY.ABSTAIN,
    intervention: APE_INTERVENTION.NONE,
    reasons,
    prescription,
    trialSignature: null,
    proposeTrial: false,
    proposeRevision: false
  };
}
