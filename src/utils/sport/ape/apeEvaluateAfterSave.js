/**
 * Point d'entrée post-save APE — à appeler hors chemin critique
 * (après paint / idle), jamais pendant coche/frappe.
 */

import { APE_KIND, APE_REASON } from './apeConstants.js';
import {
  buildProposalRecord,
  isOccurrenceLocked,
  readApeDecisionMemory,
  shouldSuppressProposal,
  upsertProposal,
  withApeDecisionMemory
} from './apeDecisionStore.js';
import { evaluateApeForOccurrence, findProgramTargetsForOccurrence } from './apeEvidenceFromWorkout.js';
import { resolveProvenanceForMutation } from './apeSessionProvenance.js';
import { resolveApePolicy } from './apePolicy.js';
import { formatFingerprint } from './apeFormatSignature.js';
import { arbitrateApeDecision } from './apeArbitrate.js';
import { calculateApeImpact } from './apeImpact.js';
import { arbitrateProposalSet } from './apeGlobalArbitrate.js';

/**
 * Évalue les occurrences touchées par une sauvegarde confirmée.
 * Retourne workoutData éventuellement enrichi (mémoire propositions) + candidats.
 *
 * @param {object} args
 * @param {object} args.workoutData
 * @param {object} args.program — programme actif
 * @param {string[]} [args.occurrenceIds] — si omis, dérivé des cibles programme × clés du jour
 * @param {string} [args.sessionDay]
 * @param {object} [args.policy]
 */
export function evaluateApeAfterConfirmedSave({
  workoutData,
  program,
  occurrenceIds = null,
  sessionDay = null,
  policy = null
} = {}) {
  const started = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const pol = resolveApePolicy(policy);
  let memory = readApeDecisionMemory(workoutData);
  const proposals = [];
  const skipped = [];

  if (!program?.id || !program?.schedule) {
    return {
      workoutData,
      proposals,
      skipped: [{ reason: 'no_program' }],
      timing: {
        evaluateMs:
          Math.round(
            ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - started) * 100
          ) / 100
      },
      policyVersion: pol.version
    };
  }

  const ids =
    Array.isArray(occurrenceIds) && occurrenceIds.length
      ? occurrenceIds
      : collectOccurrenceIdsFromProgram(program);

  const activeTrials = Object.values(memory.trials || {}).filter(
    (t) => t && !['completed', 'cancelled', 'declined', 'expired', 'closed'].includes(String(t.status || '').toLowerCase())
  );

  for (const occurrenceId of ids) {
    const lockedWildcard = isOccurrenceLocked(memory, {
      programId: program?.id,
      slotId: '*',
      exerciseOccurrenceId: occurrenceId
    });
    const evaluated = evaluateApeForOccurrence({
      program,
      workoutData,
      exerciseOccurrenceId: occurrenceId,
      policy: pol,
      locked: lockedWildcard,
      bodyweightKnown: true
    });
    if (!evaluated.ok) {
      skipped.push({ occurrenceId, reason: evaluated.reason });
      continue;
    }

    for (const group of evaluated.groups || []) {
      const slotLocked = (group.targets || []).some((t) =>
        isOccurrenceLocked(memory, {
          programId: program.id,
          slotId: t.slotId,
          exerciseOccurrenceId: occurrenceId
        })
      );
      const trialForOcc = activeTrials.find((t) =>
        (t.targets || []).some((x) => String(x.exerciseOccurrenceId) === String(occurrenceId))
      );

      const verdict = arbitrateApeDecision({
        locked: lockedWildcard || slotLocked,
        reactive: group.reactive,
        anticipative: group.anticipative,
        trialInProgress: trialForOcc || null
      });

      if (verdict.action === 'locked') {
        skipped.push({ occurrenceId, reason: APE_REASON.LOCKED, arbitration: verdict.action });
        continue;
      }
      if (verdict.action === 'trial_in_progress') {
        skipped.push({ occurrenceId, reason: APE_REASON.TRIAL_PENDING, arbitration: verdict.action });
        continue;
      }
      if (verdict.action === 'observe') {
        skipped.push({
          occurrenceId,
          reason: (verdict.reasons && verdict.reasons[0]) || APE_REASON.INSUFFICIENT_EVIDENCE,
          arbitration: verdict.action
        });
        continue;
      }

      let targets = group.targets || group.reactive?.targets || [];
      if (sessionDay) {
        const prov = resolveProvenanceForMutation(workoutData, sessionDay);
        if (prov.ambiguous && !prov.canTargetMutation && prov.reason === 'combined_sources') {
          skipped.push({ occurrenceId, reason: 'combined_provenance', arbitration: verdict.action });
          continue;
        }
      }

      if (verdict.action === 'reactive_revision' || verdict.action === 'reactive_review') {
        const reactive = verdict.selected || group.reactive;
        targets = (reactive?.targets || targets).filter(Boolean);
        if (!targets.length) {
          skipped.push({ occurrenceId, reason: 'no_targets', arbitration: verdict.action });
          continue;
        }
        const fp =
          reactive.candidateFingerprint ||
          formatFingerprint(reactive.candidateSignature, reactive.candidateLoad);
        const impact = calculateApeImpact([
          {
            before: group.prescription || reactive.prescription,
            after: reactive.candidateSignature,
            scope: 'exercise',
            multiplier: targets.length
          }
        ]);
        const proposal = buildProposalRecord({
          kind: APE_KIND.REACTIVE,
          phenomenonParts: {
            programId: String(program.id),
            targetsKey: targets.map((t) => t.slotId).sort().join('+'),
            dimension: 'format',
            formatFingerprint: fp || 'unknown'
          },
          decision: reactive,
          targets,
          evidenceVersions: [`n:${reactive.coverage?.concordant || 0}`],
          policyVersion: pol.version
        });
        proposal.arbitration = {
          action: verdict.action,
          suppressed: verdict.suppressed || null,
          reasons: verdict.reasons || []
        };
        proposal.impact = impact;
        proposal.beforeSignature = group.prescription || reactive.prescription || null;
        const gate = shouldSuppressProposal(memory, proposal, { policy: pol });
        if (gate.suppress) {
          skipped.push({ occurrenceId, reason: gate.reason, arbitration: verdict.action });
          continue;
        }
        const up = upsertProposal(memory, proposal);
        memory = up.memory;
        proposals.push(up.proposal);
        continue;
      }

      if (verdict.action === 'anticipative_trial') {
        const trial = verdict.selected || group.anticipative;
        const fp = formatFingerprint(trial.trialSignature, null) || 'trial';
        const proposal = buildProposalRecord({
          kind: APE_KIND.ANTICIPATIVE,
          phenomenonParts: {
            programId: String(program.id),
            targetsKey: (group.targets || []).map((t) => t.slotId).sort().join('+') || occurrenceId,
            dimension: 'trial',
            formatFingerprint: fp
          },
          decision: { ...trial, proposeRevision: false },
          targets: group.targets || [],
          evidenceVersions: [`trial:${trial.consecutiveCompleted || 0}`],
          policyVersion: pol.version
        });
        proposal.status = 'active';
        proposal.proposeTrial = true;
        proposal.beforeSignature = group.prescription || null;
        proposal.arbitration = {
          action: verdict.action,
          suppressed: verdict.suppressed || null,
          reasons: verdict.reasons || []
        };
        const gate = shouldSuppressProposal(memory, proposal, { policy: pol });
        if (gate.suppress) {
          skipped.push({ occurrenceId, reason: gate.reason, arbitration: verdict.action });
          continue;
        }
        const up = upsertProposal(memory, proposal);
        memory = up.memory;
        proposals.push(up.proposal);
      }
    }
  }

  // Arbitrage cumulatif sur l'ensemble des propositions candidates de cette passe.
  const global = arbitrateProposalSet({
    candidates: proposals.map((p) => ({
      ...p,
      decision: p,
      exerciseOccurrenceId: p.targets?.[0]?.exerciseOccurrenceId,
      beforeSignature: null,
      candidateSignature: p.candidateSignature,
      trialSignature: p.candidateSignature
    })),
    lockedOccurrenceIds: Object.keys(memory.locks || {})
      .filter((k) => memory.locks[k]?.active)
      .map((k) => String(k).split('|').pop()),
    activeTrials
  });

  // Retirer de la mémoire les propositions globalement supprimées (ex. anticipatif vs réactif).
  if (global.suppressed?.length) {
    for (const row of global.suppressed) {
      const id = row.candidate?.id;
      if (id && memory.proposals?.[id] && row.reason === APE_REASON.REACTIVE_PRIORITY) {
        memory = {
          ...memory,
          proposals: {
            ...memory.proposals,
            [id]: {
              ...memory.proposals[id],
              status: 'superseded',
              supersededReason: APE_REASON.REACTIVE_PRIORITY,
              supersededAt: new Date().toISOString()
            }
          }
        };
      }
    }
  }

  const elapsedMs =
    (typeof performance !== 'undefined' ? performance.now() : Date.now()) - started;

  return {
    workoutData: withApeDecisionMemory(workoutData, memory),
    proposals: global.published?.length ? global.published : proposals,
    skipped,
    globalArbitration: {
      warnings: global.warnings || [],
      cumulativeImpact: global.cumulativeImpact || null,
      sessionImpacts: global.sessionImpacts || {},
      suppressedCount: global.suppressed?.length || 0
    },
    timing: { evaluateMs: Math.round(elapsedMs * 100) / 100 },
    policyVersion: pol.version
  };
}

function collectOccurrenceIdsFromProgram(program) {
  const ids = new Set();
  const schedule = program?.schedule;
  if (!schedule) return [];
  for (const day of Object.values(schedule)) {
    for (const list of [
      day?.exercises,
      day?.salleVariants?.semaineA?.exercises,
      day?.salleVariants?.semaineB?.exercises
    ]) {
      if (!Array.isArray(list)) continue;
      for (const ex of list) {
        if (ex?.id != null) ids.add(String(ex.id));
      }
    }
  }
  return [...ids];
}

export { findProgramTargetsForOccurrence };
