/**
 * Arbitrage commun APE — une seule action publiable à la fois.
 * Pur : ne lit ni n'écrit la mémoire ou le programme.
 */

import {
  APE_INTERVENTION,
  APE_KIND,
  APE_MATURITY,
  APE_REASON,
  APE_SCHEMA_VERSION
} from './apeConstants.js';

/**
 * Priorité : verrou dur → réactif → essai en cours → anticipatif → observation.
 *
 * @param {object} args
 * @param {boolean} [args.locked]
 * @param {boolean} [args.hardLocked]
 * @param {object|null} [args.reactive]
 * @param {object|boolean|null} [args.trialInProgress]
 * @param {object|null} [args.anticipative]
 */
export function arbitrateApeDecision(args = {}) {
  const reactive = args.reactive || null;
  const anticipative = args.anticipative || null;
  const locked = args.hardLocked === true || args.locked === true;
  const activeTrial = normalizeActiveTrial(args.trialInProgress ?? args.activeTrial);

  if (locked) {
    return result({
      action: 'locked',
      kind: null,
      selected: null,
      reasons: [APE_REASON.LOCKED],
      suppressed: suppression(reactive, anticipative, true)
    });
  }

  if (isReactiveActionable(reactive)) {
    return result({
      action: reactive.proposeReview ? 'reactive_review' : 'reactive_revision',
      kind: reactive.kind || APE_KIND.REACTIVE,
      selected: reactive,
      reasons: reactive.reasons || [],
      suppressed: suppression(null, anticipative, Boolean(anticipative))
    });
  }

  if (activeTrial) {
    return result({
      action: 'trial_in_progress',
      kind: APE_KIND.ANTICIPATIVE,
      selected: activeTrial,
      reasons: [APE_REASON.TRIAL_PENDING],
      suppressed: suppression(reactive, anticipative, Boolean(anticipative))
    });
  }

  if (anticipative?.proposeTrial === true) {
    return result({
      action: 'anticipative_trial',
      kind: anticipative.kind || APE_KIND.ANTICIPATIVE,
      selected: anticipative,
      reasons: anticipative.reasons || [],
      suppressed: suppression(reactive, null, false)
    });
  }

  const observed = selectObservation(reactive, anticipative);
  return result({
    action: 'observe',
    kind: observed?.kind || null,
    selected: observed,
    reasons: observed?.reasons || [APE_REASON.INSUFFICIENT_EVIDENCE],
    suppressed: suppression(null, null, false)
  });
}

export const arbitrateApeDecisions = arbitrateApeDecision;

function isReactiveActionable(decision) {
  return Boolean(decision?.proposeRevision === true || decision?.proposeReview === true);
}

function normalizeActiveTrial(trial) {
  if (trial === true) return { status: 'trial_in_progress' };
  if (!trial || typeof trial !== 'object') return null;
  const status = String(trial.status || 'trial_in_progress').toLowerCase();
  if (['completed', 'cancelled', 'declined', 'expired', 'closed'].includes(status)) return null;
  return trial;
}

function selectObservation(reactive, anticipative) {
  if (reactive && reactive.maturity !== APE_MATURITY.ABSTAIN) return reactive;
  if (anticipative && anticipative.maturity !== APE_MATURITY.ABSTAIN) return anticipative;
  return reactive || anticipative || null;
}

function suppression(reactive, anticipative, forced) {
  return {
    reactive: Boolean(reactive && (forced || isReactiveActionable(reactive))),
    anticipative: Boolean(anticipative && (forced || anticipative.proposeTrial === true))
  };
}

function result({ action, kind, selected, reasons, suppressed }) {
  return {
    schemaVersion: APE_SCHEMA_VERSION,
    action,
    kind,
    selected,
    reasons: [...new Set((reasons || []).filter(Boolean))],
    intervention:
      action === 'observe'
        ? APE_INTERVENTION.OBSERVE
        : action === 'locked'
          ? APE_INTERVENTION.NONE
          : selected?.intervention || APE_INTERVENTION.NONE,
    proposeRevision: action === 'reactive_revision',
    proposeReview: action === 'reactive_review',
    proposeTrial: action === 'anticipative_trial',
    suppressed
  };
}
