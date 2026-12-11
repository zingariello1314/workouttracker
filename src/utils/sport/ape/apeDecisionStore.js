/**
 * Mémoire décisionnelle APE — additive, sans dupliquer le journal sportif.
 * Stockée sous workoutData.apeDecisionMemory (schema versionné).
 */

import {
  APE_DECISION_ACTION,
  APE_KIND,
  APE_REASON,
  APE_SCHEMA_VERSION
} from './apeConstants.js';
import { buildBasisSignature, buildPhenomenonId } from './apeOccurrenceKeys.js';
import { resolveApePolicy } from './apePolicy.js';

export const APE_MEMORY_KEY = 'apeDecisionMemory';
export const APE_MEMORY_SCHEMA = 1;

export function emptyApeDecisionMemory() {
  return {
    schemaVersion: APE_MEMORY_SCHEMA,
    introducedAt: null,
    proposals: {},
    decisions: {},
    trials: {},
    preferences: {},
    locks: {},
    followUps: {},
    operations: {}
  };
}

export function readApeDecisionMemory(workoutData) {
  const raw = workoutData?.[APE_MEMORY_KEY];
  if (!raw || typeof raw !== 'object') return emptyApeDecisionMemory();
  return {
    ...emptyApeDecisionMemory(),
    ...raw,
    proposals: { ...(raw.proposals || {}) },
    decisions: { ...(raw.decisions || {}) },
    trials: { ...(raw.trials || {}) },
    preferences: { ...(raw.preferences || {}) },
    locks: { ...(raw.locks || {}) },
    followUps: { ...(raw.followUps || {}) },
    operations: { ...(raw.operations || {}) }
  };
}

export function withApeDecisionMemory(workoutData, memory) {
  const next = {
    ...emptyApeDecisionMemory(),
    ...memory,
    schemaVersion: APE_MEMORY_SCHEMA,
    introducedAt: memory?.introducedAt || new Date().toISOString().slice(0, 10)
  };
  return {
    ...(workoutData || {}),
    [APE_MEMORY_KEY]: next
  };
}

export function isOccurrenceLocked(memory, { programId, slotId, exerciseOccurrenceId }) {
  const keys = [
    `occ:${programId}|${slotId}|${exerciseOccurrenceId}`,
    `ex:${programId}|${exerciseOccurrenceId}`,
    `prog:${programId}`
  ];
  return keys.some((k) => memory?.locks?.[k]?.active === true);
}

/**
 * Déduplique / suspend une proposition si refus récent sans nouvelle preuve matérielle.
 */
export function shouldSuppressProposal(memory, proposal, { policy } = {}) {
  const pol = resolveApePolicy(policy);
  if (!proposal?.phenomenonId) return { suppress: false };
  const decisions = Object.values(memory?.decisions || {}).filter(
    (d) => d.phenomenonId === proposal.phenomenonId
  );
  const lastDecline = [...decisions]
    .filter((d) => d.action === APE_DECISION_ACTION.DECLINE)
    .sort((a, b) => String(b.decidedAt).localeCompare(String(a.decidedAt)))[0];
  if (!lastDecline) return { suppress: false };

  const sameChange =
    lastDecline.basisSignature &&
    proposal.basisSignature &&
    lastDecline.basisSignature.split('::').slice(0, 2).join('::') ===
      proposal.basisSignature.split('::').slice(0, 2).join('::');

  if (!sameChange) return { suppress: false };

  const newConcordant = Number(proposal.coverage?.concordant || 0);
  const priorConcordant = Number(lastDecline.coverageAtDecision?.concordant || 0);
  if (newConcordant >= priorConcordant + pol.declineReopenMinNewConcordant) {
    return { suppress: false, reason: 'new_material_evidence' };
  }
  return { suppress: true, reason: APE_REASON.DECLINED_UNCHANGED };
}

export function upsertProposal(memory, proposal) {
  const next = { ...memory, proposals: { ...memory.proposals } };
  const id = proposal.id;
  const prev = next.proposals[id];
  if (prev && prev.basisSignature === proposal.basisSignature && prev.status === proposal.status) {
    return { memory: next, changed: false, proposal: prev };
  }
  next.proposals[id] = {
    ...proposal,
    schemaVersion: APE_SCHEMA_VERSION,
    updatedAt: new Date().toISOString()
  };
  return { memory: next, changed: true, proposal: next.proposals[id] };
}

export function recordDecision(memory, decision) {
  const next = {
    ...memory,
    decisions: { ...memory.decisions, [decision.id]: decision },
    proposals: { ...memory.proposals }
  };
  if (decision.proposalId && next.proposals[decision.proposalId]) {
    next.proposals[decision.proposalId] = {
      ...next.proposals[decision.proposalId],
      status: mapDecisionToProposalStatus(decision.action),
      decidedAt: decision.decidedAt
    };
  }
  if (decision.action === APE_DECISION_ACTION.LOCK) {
    next.locks = { ...next.locks };
    for (const t of decision.selectedTargets || []) {
      const key = `occ:${t.programId}|${t.slotId}|${t.exerciseOccurrenceId}`;
      next.locks[key] = {
        active: true,
        lockedAt: decision.decidedAt,
        decisionId: decision.id
      };
    }
  }
  if (decision.action === APE_DECISION_ACTION.ACCEPT_TRIAL) {
    next.trials = {
      ...next.trials,
      [decision.id]: {
        decisionId: decision.id,
        proposalId: decision.proposalId,
        status: 'trial_accepted',
        targets: decision.selectedTargets,
        finalPatch: decision.finalPatch,
        createdAt: decision.decidedAt
      }
    };
  }
  return next;
}

export function beginFollowUp(memory, {
  revisionId,
  decisionId,
  targets,
  beforeSignature,
  afterSignature,
  effectiveFrom
}) {
  const id = `fu:${revisionId || decisionId}`;
  const next = { ...memory, followUps: { ...memory.followUps } };
  next.followUps[id] = {
    id,
    revisionId,
    decisionId,
    targets,
    beforeSignature,
    afterSignature,
    effectiveFrom,
    status: 'following',
    createdAt: new Date().toISOString(),
    observations: []
  };
  return { memory: next, followUpId: id };
}

export function registerOperation(memory, {
  operationId,
  status,
  proposalId = null,
  revisionId = null,
  error = null
}) {
  if (!operationId) return memory;
  return {
    ...memory,
    operations: {
      ...memory.operations,
      [operationId]: {
        operationId,
        status, // pending | committed | uncertain | failed
        proposalId,
        revisionId,
        error,
        updatedAt: new Date().toISOString()
      }
    }
  };
}

export function invalidateProposalsForProgramChange(memory, { programId, structureFingerprint }) {
  const next = { ...memory, proposals: { ...memory.proposals } };
  let n = 0;
  for (const [id, p] of Object.entries(next.proposals)) {
    if (p.status !== 'active' && p.status !== 'presented') continue;
    const touches = (p.targets || []).some((t) => String(t.programId) === String(programId));
    if (!touches) continue;
    const stale =
      p.expectedStructureFingerprint &&
      structureFingerprint &&
      p.expectedStructureFingerprint !== structureFingerprint;
    if (stale || structureFingerprint == null) {
      next.proposals[id] = {
        ...p,
        status: 'superseded',
        supersededReason: APE_REASON.STALE_REVISION,
        supersededAt: new Date().toISOString()
      };
      n += 1;
    }
  }
  return { memory: next, invalidated: n };
}

export function buildProposalRecord({
  kind,
  phenomenonParts,
  decision,
  targets,
  evidenceVersions,
  policyVersion,
  expectedRevisionId,
  expectedStructureFingerprint
}) {
  const phenomenonId = buildPhenomenonId(phenomenonParts);
  const basisSignature = buildBasisSignature({
    phenomenonId,
    policyVersion,
    evidenceVersions,
    expectedRevisionId
  });
  const id = `prop:${phenomenonId}:${kind}`;
  return {
    id,
    kind: kind || APE_KIND.REACTIVE,
    phenomenonId,
    basisSignature,
    targets,
    status: decision?.proposeRevision || decision?.proposeTrial ? 'active' : 'observed',
    maturity: decision?.maturity,
    intervention: decision?.intervention,
    reasons: decision?.reasons || [],
    coverage: decision?.coverage || {},
    candidateSignature: decision?.candidateSignature || decision?.trialSignature || null,
    expectedRevisionId: expectedRevisionId || null,
    expectedStructureFingerprint: expectedStructureFingerprint || null,
    policyVersion,
    createdAt: new Date().toISOString(),
    schemaVersion: APE_SCHEMA_VERSION
  };
}

function mapDecisionToProposalStatus(action) {
  switch (action) {
    case APE_DECISION_ACTION.ACCEPT_REVISION:
    case APE_DECISION_ACTION.EDIT_AND_ACCEPT:
      return 'applied_pending';
    case APE_DECISION_ACTION.ACCEPT_TRIAL:
      return 'trial_accepted';
    case APE_DECISION_ACTION.DECLINE:
      return 'declined';
    case APE_DECISION_ACTION.DEFER:
      return 'deferred';
    case APE_DECISION_ACTION.LOCK:
      return 'locked';
    default:
      return 'presented';
  }
}
