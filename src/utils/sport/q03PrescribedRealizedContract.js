/**
 * Q03 — Contrat prescrit × réalisé (couche de classification, pas une 2ᵉ vérité).
 *
 * Réutilise :
 * - plannedVsPerformedAssessment (assessPlannedVsPerformed / assessHistoricalPlans)
 * - recapProgramAdherenceProgression (buildDayPlanRealizationRow / matrix)
 * - calendarPlanCaptureP33 (describeDayPlanProvenance)
 * - programRevisionJournalP34 (resolveHistoricalDayPlanFromJournal)
 * - disc_pending_session / disc_rest_day / disc_plan_data_insufficient (publication)
 *
 * Ne fabrique pas d’historique. Une prescription non démontrable → abstention (G).
 */

import {
  PLAN_PROVENANCE,
  DAY_STATUS,
  SESSION_STATUS,
  assessPlannedVsPerformed
} from './plannedVsPerformedAssessment.js';

/** Situations Q03 A–H */
export const Q03_SITUATION = Object.freeze({
  A_CONFORMING: 'A_conforming_session',
  B_PARTIAL: 'B_partial_session',
  C_PENDING_UNRECORDED: 'C_planned_not_yet_recorded',
  D_PROGRAMMED_REST: 'D_programmed_rest_day',
  E_OVERSHOOT_OR_DIFFERENT: 'E_overshoot_or_different',
  F_PROGRAM_CHANGED: 'F_program_changed',
  G_UNKNOWN_HISTORICAL_PLAN: 'G_unknown_historical_prescription',
  H_AMBIGUOUS_SERIES: 'H_ambiguous_series_or_reconstruction'
});

export const Q03_CERTAINTY = Object.freeze({
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
  ABSTAIN: 'abstain'
});

/**
 * Classifie une journée à partir d’un assessment assessPlannedVsPerformed
 * ou d’une ligne buildDayPlanRealizationRow (champs normalisés).
 *
 * @param {object} input
 * @returns {{ situation: string, certainty: string, mayAssertCompliance: boolean, reason: string|null, evidence: object }}
 */
export function classifyPrescribedRealizedDay(input = {}) {
  const provenance = input.planProvenance || input.planSource || null;
  const plannedRest = Boolean(input.plannedRest || input.dayKind === 'planned_rest');
  const dayStatus = input.dayStatus || DAY_STATUS.CLOSED;
  const sessionStatus = input.sessionStatus || SESSION_STATUS.FINISHED;
  const abstained = input.abstained === true;
  const abstainReason = input.reason || null;

  if (
    abstained ||
    provenance === PLAN_PROVENANCE.UNKNOWN ||
    provenance === PLAN_PROVENANCE.CURRENT_ONLY ||
    provenance === 'none' ||
    provenance === 'reconstruct_possible' ||
    input.proof === 'NON_RECONSTRUCTIBLE'
  ) {
    return {
      situation: Q03_SITUATION.G_UNKNOWN_HISTORICAL_PLAN,
      certainty: Q03_CERTAINTY.ABSTAIN,
      mayAssertCompliance: false,
      reason: abstainReason || 'plan_not_demonstrably_applicable',
      evidence: { provenance, proof: input.proof || null }
    };
  }

  if (plannedRest) {
    const hasActivity = Boolean(input.hasActivity || (input.performedTotal || 0) > 0);
    return {
      situation: hasActivity ? Q03_SITUATION.E_OVERSHOOT_OR_DIFFERENT : Q03_SITUATION.D_PROGRAMMED_REST,
      certainty: Q03_CERTAINTY.HIGH,
      mayAssertCompliance: !hasActivity,
      reason: hasActivity ? 'activity_on_planned_rest' : 'planned_rest',
      evidence: { plannedRest: true, hasActivity }
    };
  }

  if (
    dayStatus === DAY_STATUS.OPEN &&
    (sessionStatus === SESSION_STATUS.PLANNED || (input.performedTotal || 0) === 0)
  ) {
    return {
      situation: Q03_SITUATION.C_PENDING_UNRECORDED,
      certainty: Q03_CERTAINTY.HIGH,
      mayAssertCompliance: false,
      reason: 'session_planned_not_recorded_yet',
      evidence: { dayStatus, sessionStatus }
    };
  }

  if (input.programChanged === true || input.revisionBoundary === true) {
    return {
      situation: Q03_SITUATION.F_PROGRAM_CHANGED,
      certainty: Q03_CERTAINTY.MEDIUM,
      mayAssertCompliance: false,
      reason: 'do_not_compare_to_new_program_as_if_always_applicable',
      evidence: { revisionId: input.revisionId || null }
    };
  }

  const matches = Array.isArray(input.matches) ? input.matches : [];
  const hasAmbiguous = matches.some(
    (m) =>
      m?.setsAuthority === 'reconstructed' ||
      m?.setsTrusted === false ||
      m?.ambiguous === true
  );
  if (hasAmbiguous || input.seriesAmbiguous === true) {
    return {
      situation: Q03_SITUATION.H_AMBIGUOUS_SERIES,
      certainty: Q03_CERTAINTY.LOW,
      mayAssertCompliance: false,
      reason: 'series_detail_reconstructed_or_contradictory',
      evidence: { keepTotalAuthority: true }
    };
  }

  const statuses = matches.map((m) => m.status).filter(Boolean);
  if (statuses.some((s) => s === 'overshoot' || s === 'format_changed') || (input.addedCount || 0) > 0) {
    return {
      situation: Q03_SITUATION.E_OVERSHOOT_OR_DIFFERENT,
      certainty: Q03_CERTAINTY.HIGH,
      mayAssertCompliance: false,
      reason: 'recorded_differs_from_prescription_not_auto_progress',
      evidence: { statuses, addedCount: input.addedCount || 0 }
    };
  }
  if (statuses.some((s) => s === 'partial' || s === 'omitted')) {
    const allOmitted = statuses.length > 0 && statuses.every((s) => s === 'omitted');
    return {
      situation: allOmitted ? Q03_SITUATION.E_OVERSHOOT_OR_DIFFERENT : Q03_SITUATION.B_PARTIAL,
      certainty: Q03_CERTAINTY.HIGH,
      mayAssertCompliance: false,
      reason: allOmitted ? 'planned_not_realized' : 'partial_realization',
      evidence: { statuses }
    };
  }
  if (statuses.length > 0 && statuses.every((s) => s === 'matched')) {
    return {
      situation: Q03_SITUATION.A_CONFORMING,
      certainty: Q03_CERTAINTY.HIGH,
      mayAssertCompliance: true,
      reason: null,
      evidence: { statuses }
    };
  }

  // Ligne matrix : realized / partial / notRealized buckets
  if (input.matrixStatus === 'realized') {
    return {
      situation: Q03_SITUATION.A_CONFORMING,
      certainty: Q03_CERTAINTY.HIGH,
      mayAssertCompliance: true,
      reason: null,
      evidence: { matrixStatus: 'realized' }
    };
  }
  if (input.matrixStatus === 'partial') {
    return {
      situation: Q03_SITUATION.B_PARTIAL,
      certainty: Q03_CERTAINTY.HIGH,
      mayAssertCompliance: false,
      reason: 'partial_realization',
      evidence: { matrixStatus: 'partial' }
    };
  }
  if (input.matrixStatus === 'not_realized' && dayStatus === DAY_STATUS.OPEN) {
    return {
      situation: Q03_SITUATION.C_PENDING_UNRECORDED,
      certainty: Q03_CERTAINTY.HIGH,
      mayAssertCompliance: false,
      reason: 'session_planned_not_recorded_yet',
      evidence: { matrixStatus: 'not_realized', dayStatus }
    };
  }
  if (input.matrixStatus === 'not_realized') {
    return {
      situation: Q03_SITUATION.B_PARTIAL,
      certainty: Q03_CERTAINTY.MEDIUM,
      mayAssertCompliance: false,
      reason: 'planned_slots_not_realized_not_auto_abandon',
      evidence: { matrixStatus: 'not_realized' }
    };
  }

  return {
    situation: Q03_SITUATION.G_UNKNOWN_HISTORICAL_PLAN,
    certainty: Q03_CERTAINTY.ABSTAIN,
    mayAssertCompliance: false,
    reason: 'insufficient_structured_signals',
    evidence: { provenance }
  };
}

/**
 * Évalue prescrit × réalisé pour une journée avec plan snapshot historique.
 * Wrapper mince autour de assessPlannedVsPerformed — pas de nouveau producteur.
 */
export function evaluateDayPrescribedRealized(args) {
  const assessment = assessPlannedVsPerformed(args);
  const classified = classifyPrescribedRealizedDay({
    ...assessment,
    plannedRest: args.plannedRest,
    hasActivity: (args.performed || []).some((r) => (Number(r.reps) || 0) > 0),
    addedCount: (assessment.added || []).length,
    programChanged: args.programChanged,
    seriesAmbiguous: args.seriesAmbiguous
  });
  return {
    assessment,
    classification: classified,
    contract: {
      planned: args.planned || [],
      recorded: args.performed || [],
      date: args.date || null,
      programVersion: args.programVersion || args.programId || null,
      certainty: classified.certainty,
      situation: classified.situation,
      mayAssertCompliance: classified.mayAssertCompliance
    }
  };
}
