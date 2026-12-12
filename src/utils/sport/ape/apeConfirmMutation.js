/**
 * Confirmation de mutation APE — validation + patch + états de persistance.
 * N'appelle PAS updateProgram directement : retourne un intent pour le hook canonique.
 */

import { APE_DECISION_ACTION, APE_REASON } from './apeConstants.js';
import { applyPrescriptionPatchToProgram } from './apePrescriptionPatch.js';
import { applyMultiSlotPrescriptionPatches } from './apeMultiSlotPatch.js';
import { recordDecision, registerOperation, beginFollowUp } from './apeDecisionStore.js';

/**
 * Prépare une mutation durable après confirmation utilisateur.
 * Revalide cibles + empreinte ; refuse les propositions obsolètes.
 * @param {Array<{ target, signature, userChosen?: boolean }>} [slotPatches] — formats éventuellement distincts par destination
 */
export function prepareApeProgramMutation({
  program,
  proposal,
  selectedTargets,
  editedSignature = null,
  slotPatches = null,
  expectedStructureFingerprint = null,
  currentStructureFingerprint = null,
  operationId = null,
  decidedAt = null,
  effectiveFrom = null
} = {}) {
  if (!program?.id) {
    return { ok: false, reason: 'no_program', intent: null };
  }
  if (!proposal) {
    return { ok: false, reason: 'no_proposal', intent: null };
  }
  if (proposal.status === 'superseded' || proposal.status === 'declined') {
    return { ok: false, reason: APE_REASON.STALE_REVISION, intent: null };
  }
  if (
    expectedStructureFingerprint &&
    currentStructureFingerprint &&
    expectedStructureFingerprint !== currentStructureFingerprint
  ) {
    return { ok: false, reason: APE_REASON.STALE_REVISION, intent: null, requiresReconfirm: true };
  }

  let patched;
  let targets;
  let signature;
  let edited = false;

  if (Array.isArray(slotPatches) && slotPatches.length) {
    targets = slotPatches.map((p) => p.target);
    signature = slotPatches[0]?.signature || editedSignature || proposal.candidateSignature;
    edited = slotPatches.some(
      (p) =>
        p.userChosen ||
        JSON.stringify(p.signature) !== JSON.stringify(proposal.candidateSignature)
    );
    patched = applyMultiSlotPrescriptionPatches(program, slotPatches);
  } else {
    targets = Array.isArray(selectedTargets) && selectedTargets.length
      ? selectedTargets
      : proposal.targets || [];
    if (!targets.length) {
      return { ok: false, reason: 'no_targets', intent: null };
    }
    signature = editedSignature || proposal.candidateSignature;
    if (!signature) {
      return { ok: false, reason: 'no_signature', intent: null };
    }
    edited = Boolean(editedSignature && editedSignature !== proposal.candidateSignature);
    patched = applyPrescriptionPatchToProgram(program, targets, signature);
  }

  if (!patched.ok || !patched.program) {
    return {
      ok: false,
      reason: patched.reason || APE_REASON.UNSUPPORTED_PRESCRIPTION,
      intent: null,
      missing: patched.missing || []
    };
  }

  const opId = operationId || `ape-op:${proposal.id}:${Date.now()}`;
  const when = decidedAt || new Date().toISOString();
  const applicable = effectiveFrom || when;

  return {
    ok: true,
    reason: null,
    intent: {
      operationId: opId,
      proposalId: proposal.id,
      programId: program.id,
      action: edited ? APE_DECISION_ACTION.EDIT_AND_ACCEPT : APE_DECISION_ACTION.ACCEPT_REVISION,
      selectedTargets: targets,
      recommendedSignature: proposal.candidateSignature,
      finalSignature: signature,
      slotPatches: slotPatches || null,
      beforeProgram: program,
      nextProgram: {
        ...patched.program,
        updatedAt: when
      },
      changed: patched.changed,
      decidedAt: when,
      effectiveFrom: applicable
    }
  };
}

/**
 * Applique le résultat de persistance sur la mémoire APE (après appel updateProgram).
 * @param {'committed'|'failed'|'uncertain'} persistStatus
 */
export function finalizeApeMutationMemory(memory, intent, persistStatus, { revisionId = null, error = null } = {}) {
  let next = registerOperation(memory, {
    operationId: intent.operationId,
    status: persistStatus,
    proposalId: intent.proposalId,
    revisionId,
    error
  });

  const decision = {
    id: `dec:${intent.operationId}`,
    proposalId: intent.proposalId,
    decidedAt: intent.decidedAt,
    action: intent.action,
    selectedTargets: intent.selectedTargets,
    finalPatch: {
      signature: intent.finalSignature,
      changed: intent.changed
    },
    effectiveFrom: intent.effectiveFrom,
    mutationOperationId: intent.operationId,
    resultingRevisionId: revisionId,
    persistStatus
  };
  next = recordDecision(next, decision);

  // Après décision : applied_pending = en cours de finalisation.
  // Une fois committed, la proposition ne doit plus apparaître comme à confirmer.
  if (intent.proposalId && next.proposals?.[intent.proposalId]) {
    const terminalStatus =
      persistStatus === 'committed'
        ? 'applied'
        : persistStatus === 'failed'
          ? 'apply_failed'
          : 'applied_uncertain';
    next = {
      ...next,
      proposals: {
        ...next.proposals,
        [intent.proposalId]: {
          ...next.proposals[intent.proposalId],
          status: terminalStatus,
          persistStatus,
          resultingRevisionId: revisionId,
          finalizedAt: new Date().toISOString()
        }
      }
    };
  }

  if (persistStatus === 'committed') {
    const fu = beginFollowUp(next, {
      revisionId,
      decisionId: decision.id,
      targets: intent.selectedTargets,
      beforeSignature: intent.recommendedSignature,
      afterSignature: intent.finalSignature,
      effectiveFrom: intent.effectiveFrom
    });
    next = fu.memory;
  }

  return { memory: next, decision };
}

/**
 * Protocole explicite pour les limites P3.4 multi-store :
 * success UI seulement si programme relu + opération committed.
 */
export function interpretPersistOutcome({
  programWriteOk,
  journalWriteOk,
  verifiedProgramMatches
} = {}) {
  if (programWriteOk && verifiedProgramMatches && journalWriteOk !== false) {
    return { status: 'committed', showSuccess: true };
  }
  if (programWriteOk && verifiedProgramMatches && journalWriteOk === false) {
    return {
      status: 'uncertain',
      showSuccess: false,
      message: 'Programme modifié ; journal de révision non confirmé — réconciliation requise'
    };
  }
  if (!programWriteOk) {
    return { status: 'failed', showSuccess: false, message: 'Programme non modifié' };
  }
  return {
    status: 'uncertain',
    showSuccess: false,
    message: 'État de persistance non vérifié'
  };
}
