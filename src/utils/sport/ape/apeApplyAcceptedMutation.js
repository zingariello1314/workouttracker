/**
 * Orchestration acceptation APE → mutation Programme canonique.
 * N'écrit pas elle-même : délègue à updateProgram / updateData fournis.
 */

import { APE_DECISION_ACTION, APE_KIND, APE_REASON } from './apeConstants.js';
import {
  prepareApeProgramMutation,
  finalizeApeMutationMemory
} from './apeConfirmMutation.js';
import {
  readApeDecisionMemory,
  withApeDecisionMemory,
  registerOperation,
  recordDecision
} from './apeDecisionStore.js';
import { seriesTextFromSignature } from './apePrescriptionPatch.js';
import {
  interpretDurablePersistOutcome,
  verifyDurableProgramMatchesIntent,
  verifyUntouchedSlotsPreserved
} from './apeVerifyDurableProgram.js';

/**
 * Accepte une révision permanente via le chemin Programme.
 *
 * @param {() => Promise<object|null>|object|null} [args.readDurableProgram]
 *        Relecture indépendante (IndexedDB / gateway) — obligatoire pour committed.
 * @param {Array} [args.slotPatches] — formats éventuellement distincts par destination
 */
export async function commitApeAcceptedRevision({
  program,
  proposal,
  workoutData,
  getLatestWorkoutData = null,
  selectedTargets = null,
  editedSignature = null,
  slotPatches = null,
  effectiveFrom = null,
  persistProgram,
  persistWorkoutData,
  readDurableProgram = null,
  /** @deprecated préfère readDurableProgram */
  readBackProgram = null,
  operationId = null,
  expectedStructureFingerprint = null,
  currentStructureFingerprint = null
} = {}) {
  if (typeof persistProgram !== 'function' || typeof persistWorkoutData !== 'function') {
    return { ok: false, reason: 'missing_persist_fns', showSuccess: false };
  }
  if (proposal?.kind === APE_KIND.ANTICIPATIVE || proposal?.proposeTrial) {
    return { ok: false, reason: 'use_trial_path', showSuccess: false };
  }

  // Ne pas rejouer une opération déjà pending/uncertain sur la même proposition.
  const priorMem = readApeDecisionMemory(workoutData);
  const priorOps = Object.values(priorMem.operations || {}).filter(
    (op) =>
      op.proposalId === proposal.id &&
      (op.status === 'pending' || op.status === 'uncertain')
  );
  if (priorOps.length) {
    return {
      ok: false,
      reason: 'operation_pending_or_uncertain',
      status: 'uncertain',
      showSuccess: false,
      message: 'Une opération APE est déjà en cours ou incertaine — réconciliation requise',
      priorOperations: priorOps
    };
  }

  const prepared = prepareApeProgramMutation({
    program,
    proposal,
    selectedTargets,
    editedSignature,
    slotPatches,
    effectiveFrom,
    expectedStructureFingerprint:
      expectedStructureFingerprint ?? proposal?.expectedStructureFingerprint ?? null,
    currentStructureFingerprint,
    operationId
  });
  if (!prepared.ok || !prepared.intent) {
    return {
      ok: false,
      reason: prepared.reason || 'prepare_failed',
      showSuccess: false,
      requiresReconfirm: prepared.requiresReconfirm || false
    };
  }

  const intent = prepared.intent;
  let memory = priorMem;
  memory = registerOperation(memory, {
    operationId: intent.operationId,
    status: 'pending',
    proposalId: intent.proposalId
  });
  try {
    await persistWorkoutData(withApeDecisionMemory(workoutData, memory));
  } catch (error) {
    return {
      ok: false,
      reason: 'memory_pending_persist_failed',
      showSuccess: false,
      error,
      intent
    };
  }

  let programWriteOk = false;
  let journalWriteOk = null;
  let revisionId = null;
  let persistError = null;
  try {
    const result = (await persistProgram(intent.nextProgram)) || {};
    programWriteOk = result.ok !== false;
    journalWriteOk = result.journalOk == null ? null : Boolean(result.journalOk);
    revisionId = result.revisionId || null;
  } catch (error) {
    persistError = error;
    programWriteOk = false;
  }

  const reader = readDurableProgram || readBackProgram;
  let durableProgram = null;
  let durableMatches = false;
  let untouchedPreserved = true;
  if (programWriteOk && typeof reader === 'function') {
    try {
      durableProgram = await Promise.resolve(reader(intent.programId));
      const v = verifyDurableProgramMatchesIntent(durableProgram, intent);
      durableMatches = v.matches;
      const untouched = verifyUntouchedSlotsPreserved(
        durableProgram,
        intent.beforeProgram,
        (intent.changed || []).map((c) => c.slotId)
      );
      untouchedPreserved = untouched.preserved;
    } catch (error) {
      durableMatches = false;
      persistError = persistError || error;
    }
  } else if (programWriteOk) {
    // Sans relecture durable : jamais committed (exigence consolidation).
    durableMatches = false;
  }

  const outcome = interpretDurablePersistOutcome({
    programWriteOk,
    journalOk: journalWriteOk,
    durableMatches,
    untouchedPreserved
  });

  const latestData =
    typeof getLatestWorkoutData === 'function' ? getLatestWorkoutData() || workoutData : workoutData;
  // Préserver le journal P3.4 écrit pendant persistProgram (évite écrasement par snapshot stale).
  const priorJournal =
    latestData?.programRevisionLog || workoutData?.programRevisionLog || null;
  memory = readApeDecisionMemory(latestData);
  const finalized = finalizeApeMutationMemory(memory, intent, outcome.status, {
    revisionId,
    error: persistError ? String(persistError.message || persistError) : null
  });

  try {
    const withMem = withApeDecisionMemory(latestData, finalized.memory);
    await persistWorkoutData(
      priorJournal && !withMem.programRevisionLog
        ? { ...withMem, programRevisionLog: priorJournal }
        : withMem
    );
  } catch (error) {
    return {
      ok: false,
      reason: APE_REASON.PERSIST_UNCERTAIN,
      status: 'uncertain',
      showSuccess: false,
      message: 'Mutation programme possible ; mémoire APE non confirmée',
      intent,
      error,
      durableProgram
    };
  }

  return {
    ok: outcome.status === 'committed',
    status: outcome.status,
    showSuccess: outcome.showSuccess,
    message: outcome.message || null,
    intent,
    decision: finalized.decision,
    revisionId,
    durableProgram,
    durableMatches,
    untouchedPreserved
  };
}

/**
 * Essai ponctuel : variation quotidienne (series override), pas de mutation Programme.
 */
export async function commitApeAcceptedTrial({
  proposal,
  workoutData,
  dateStr,
  applySeriesOverride,
  persistWorkoutData
} = {}) {
  if (typeof applySeriesOverride !== 'function') {
    return { ok: false, reason: 'missing_override_fn', showSuccess: false };
  }
  const signature = proposal?.candidateSignature || proposal?.trialSignature;
  const series = seriesTextFromSignature(signature);
  if (!series.ok) {
    return { ok: false, reason: series.reason, showSuccess: false };
  }

  const targets = proposal?.targets || [];
  const primary = targets[0];
  if (!primary?.exerciseOccurrenceId) {
    return { ok: false, reason: 'no_targets', showSuccess: false };
  }

  const occId = primary.exerciseOccurrenceId;
  const numericId = /^\d+$/.test(String(occId)) ? Number(occId) : occId;

  try {
    await applySeriesOverride(dateStr, numericId, series.series);
  } catch (error) {
    return { ok: false, reason: 'override_failed', showSuccess: false, error };
  }

  let memory = readApeDecisionMemory(workoutData);
  memory = recordDecision(memory, {
    id: `dec:trial:${proposal.id}:${Date.now()}`,
    proposalId: proposal.id,
    phenomenonId: proposal.phenomenonId,
    basisSignature: proposal.basisSignature,
    action: APE_DECISION_ACTION.ACCEPT_TRIAL,
    decidedAt: new Date().toISOString(),
    selectedTargets: targets,
    finalPatch: { signature, series: series.series },
    persistStatus: 'committed'
  });

  if (typeof persistWorkoutData === 'function') {
    await persistWorkoutData(withApeDecisionMemory(workoutData, memory));
  }

  return {
    ok: true,
    status: 'committed',
    showSuccess: true,
    kind: 'trial',
    series: series.series
  };
}
