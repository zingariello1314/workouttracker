/**
 * Arbitrage cumulatif multi-propositions (séance / cycle).
 */

import { APE_KIND, APE_REASON } from './apeConstants.js';
import { arbitrateApeDecision } from './apeArbitrate.js';
import { calculateApeImpact } from './apeImpact.js';

/**
 * Arbitre un ensemble de décisions candidates avant publication.
 * Une révision réactive étayée prime ; les anticipatifs incompatibles sont supprimés.
 */
export function arbitrateProposalSet({
  candidates = [],
  lockedOccurrenceIds = [],
  activeTrials = [],
  maxSessionVolumeJump = 0.35
} = {}) {
  const locked = new Set((lockedOccurrenceIds || []).map(String));
  const published = [];
  const suppressed = [];
  const sessionBuckets = new Map();

  for (const cand of candidates) {
    const occId = String(
      cand.exerciseOccurrenceId || cand.targets?.[0]?.exerciseOccurrenceId || cand.id || ''
    );
    if (locked.has(occId)) {
      suppressed.push({ candidate: cand, reason: APE_REASON.LOCKED });
      continue;
    }
    const trial = (activeTrials || []).find((t) =>
      (t.targets || []).some((x) => String(x.exerciseOccurrenceId) === occId)
    );
    const verdict = arbitrateApeDecision({
      locked: false,
      reactive: cand.kind === APE_KIND.REACTIVE ? cand.decision || cand : null,
      anticipative: cand.kind === APE_KIND.ANTICIPATIVE ? cand.decision || cand : null,
      trialInProgress: trial || null
    });
    if (
      verdict.action !== 'reactive_revision' &&
      verdict.action !== 'reactive_review' &&
      verdict.action !== 'anticipative_trial'
    ) {
      suppressed.push({ candidate: cand, reason: verdict.action, arbitration: verdict });
      continue;
    }
    published.push({ ...cand, arbitration: verdict });
  }

  // Réactif vs anticipatif sur même occurrence : déjà géré unitairement ;
  // ici on retire les anticipatifs si un réactif publie la même occurrence.
  const reactiveOcc = new Set(
    published
      .filter((p) => p.kind === APE_KIND.REACTIVE)
      .map((p) => String(p.exerciseOccurrenceId || p.targets?.[0]?.exerciseOccurrenceId || ''))
  );
  const filtered = [];
  for (const p of published) {
    const occ = String(p.exerciseOccurrenceId || p.targets?.[0]?.exerciseOccurrenceId || '');
    if (p.kind === APE_KIND.ANTICIPATIVE && reactiveOcc.has(occ)) {
      suppressed.push({ candidate: p, reason: APE_REASON.REACTIVE_PRIORITY });
      continue;
    }
    filtered.push(p);
    const sessionKey = p.targets?.[0]?.slotId || p.sessionId || 'unknown';
    if (!sessionBuckets.has(sessionKey)) sessionBuckets.set(sessionKey, []);
    sessionBuckets.get(sessionKey).push(p);
  }

  const cumulativeImpact = calculateApeImpact(
    filtered.map((p) => ({
      before: p.beforeSignature || p.prescription || null,
      after: p.candidateSignature || p.trialSignature || null,
      exerciseOccurrenceId: p.exerciseOccurrenceId || p.targets?.[0]?.exerciseOccurrenceId,
      slotId: p.targets?.[0]?.slotId,
      multiplier: 1
    }))
  );

  const sessionImpacts = {};
  for (const [sessionKey, list] of sessionBuckets.entries()) {
    sessionImpacts[sessionKey] = calculateApeImpact(
      list.map((p) => ({
        before: p.beforeSignature || p.prescription || null,
        after: p.candidateSignature || p.trialSignature || null,
        exerciseOccurrenceId: p.exerciseOccurrenceId || p.targets?.[0]?.exerciseOccurrenceId,
        slotId: sessionKey,
        multiplier: 1
      }))
    );
  }

  const warnings = [];
  for (const [sessionKey, impact] of Object.entries(sessionImpacts)) {
    const repsBefore = impact.dimensions?.reps?.before || 0;
    const repsAfter = impact.dimensions?.reps?.after || 0;
    if (repsBefore > 0) {
      const jump = (repsAfter - repsBefore) / repsBefore;
      if (jump > maxSessionVolumeJump) {
        warnings.push({
          sessionKey,
          reason: 'session_cumulative_jump',
          jump,
          message: 'Impact cumulé séance élevé — confirmation utilisateur requise'
        });
      }
    }
  }

  return {
    published: filtered,
    suppressed,
    cumulativeImpact,
    sessionImpacts,
    cycleImpact: cumulativeImpact,
    warnings,
    physiologyClaimed: false
  };
}
