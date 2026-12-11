/**
 * Politique décisionnelle APE v1 — seuils calibrables, versionnés.
 * Ce ne sont pas des lois physiologiques (§5.2 SPEC).
 */

import { APE_POLICY_VERSION } from './apeConstants.js';

export const DEFAULT_APE_POLICY = Object.freeze({
  version: APE_POLICY_VERSION,
  reactiveWindowSize: 4,
  reactiveWindowMaxForAlternance: 8,
  reactiveWindowMaxDays: 84,
  reactiveCycleExtendMaxDays: 180,
  interruptionMissedOccurrences: 2,
  interruptionMinDays: 14,
  interruptionIntervalMultiplier: 3,
  repeatedMinConcordant: 2,
  consolidatedMinConcordantOf4: 3,
  consolidatedRequireLastConcordant: true,
  belowMinConcordantOf4: 3,
  largeJumpRelative: 0.3,
  largeJumpMinConcordant: 3,
  multiDimMinConcordant: 3,
  anticipativeWindowSize: 6,
  anticipativeMinConsecutiveWithFeel: 4,
  anticipativeMinFavorableFeel: 2,
  anticipativeMinConsecutiveEasyFeel: 3,
  anticipativeMinConsecutiveNoFeel: 6,
  anticipativeMaxVolumeStep: 0.1,
  anticipativeHardVolumeCap: 0.15,
  multiTrialSessionVolumeReview: 0.1,
  declineReopenMinNewConcordant: 2,
  deferReturnMinOccurrences: 2,
  deferReturnMinDays: 14,
  proposalExpireDays: 42,
  followUpPreliminaryAfter: 2,
  followUpBalanceAfter: 3
});

/**
 * @param {Partial<typeof DEFAULT_APE_POLICY>} [overrides]
 */
export function resolveApePolicy(overrides = null) {
  if (!overrides || typeof overrides !== 'object') {
    return { ...DEFAULT_APE_POLICY };
  }
  return { ...DEFAULT_APE_POLICY, ...overrides, version: overrides.version || DEFAULT_APE_POLICY.version };
}
