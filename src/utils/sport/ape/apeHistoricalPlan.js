/**
 * Pont APE ↔ preuves de plan historiques P3.3/P3.4.
 * Une prescription LIVE actuelle n'est jamais une preuve du passé.
 */

import {
  DAY_PLAN_PROOF,
  resolveHistoricalDayPlanFromJournal
} from '../../programRevisionJournalP34.js';
import { getDayPlanSnapshot } from '../../calendarDayPlanSnapshot.js';
import { APE_PROOF, APE_REASON } from './apeConstants.js';

/**
 * Niveau de preuve plan pour une date — jamais déduit du programme actif seul.
 */
export function resolveApePlanProof(workoutData, dateStr, opts = {}) {
  const resolved = resolveHistoricalDayPlanFromJournal(workoutData, dateStr, opts);
  const proof = resolved?.proof || DAY_PLAN_PROOF.NON_RECONSTRUCTIBLE;

  if (proof === DAY_PLAN_PROOF.DEMONSTRATED) {
    return {
      planProof: 'demonstrated',
      planUnproven: false,
      canMutateFromEvidence: true,
      source: resolved.source,
      snapshot: resolved.snapshot,
      revision: resolved.revision,
      programId: resolved.programId,
      reason: null
    };
  }
  if (proof === DAY_PLAN_PROOF.PROBABLE) {
    return {
      planProof: 'probable',
      planUnproven: true,
      canMutateFromEvidence: false,
      source: resolved.source,
      snapshot: resolved.snapshot,
      revision: resolved.revision,
      programId: resolved.programId,
      reason: APE_REASON.PLAN_UNPROVEN
    };
  }
  return {
    planProof: 'non_reconstructible',
    planUnproven: true,
    canMutateFromEvidence: false,
    source: resolved?.source || 'unknown',
    snapshot: resolved?.snapshot || getDayPlanSnapshot(workoutData, dateStr),
    revision: null,
    programId: resolved?.programId || null,
    reason: APE_REASON.PLAN_UNPROVEN
  };
}

/**
 * Prescription historiquement applicable pour une occurrence à une date.
 * Refuse le programme live comme substitut du passé.
 */
export function resolveHistoricalPrescriptionSeries(workoutData, dateStr, exerciseOccurrenceId, opts = {}) {
  const plan = resolveApePlanProof(workoutData, dateStr, opts);
  if (!plan.snapshot || !Array.isArray(plan.snapshot.exercises)) {
    return {
      ...plan,
      series: null,
      identityProof: APE_PROOF.UNKNOWN,
      found: false
    };
  }

  const id = String(exerciseOccurrenceId);
  const numericHint = opts.storageNumericId != null ? String(opts.storageNumericId) : null;
  const hit = plan.snapshot.exercises.find((ex) => {
    const sid = String(ex.storageId || ex.id || '');
    const oid = String(ex.originalId || ex.exerciseId || '');
    return sid === id || oid === id || (numericHint && sid === numericHint);
  });

  if (!hit) {
    return {
      ...plan,
      series: null,
      identityProof: APE_PROOF.UNKNOWN,
      found: false,
      reason: 'occurrence_absent_in_snapshot'
    };
  }

  const series = String(hit.series || '').trim() || null;
  return {
    ...plan,
    series,
    identityProof: APE_PROOF.CONFIRMED,
    found: Boolean(series),
    sourceDay: hit.sourceDay || null,
    snapshotExercise: hit
  };
}

/**
 * Enrichit une évidence APE avec le niveau de preuve plan (sans muter les sources).
 */
export function attachPlanProofToEvidence(workoutData, evidenceRow, opts = {}) {
  if (!evidenceRow?.date) return evidenceRow;
  const plan = resolveApePlanProof(workoutData, evidenceRow.date, opts);
  return {
    ...evidenceRow,
    planProof: plan.planProof,
    planUnproven: plan.planUnproven,
    planSource: plan.source,
    planProgramId: plan.programId
  };
}
