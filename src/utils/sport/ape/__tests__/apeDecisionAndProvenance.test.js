import { describe, expect, it } from 'vitest';
import {
  APE_DECISION_ACTION,
  APE_REASON,
  buildSessionProvenanceEntry,
  evaluateFollowUp,
  interpretPersistOutcome,
  makeEvidence,
  makeUniformSets,
  mergeSessionProvenance,
  prepareApeProgramMutation,
  readApeDecisionMemory,
  resolveProvenanceForMutation,
  shouldSuppressProposal,
  signatureFromRealization,
  upsertProposal,
  withApeDecisionMemory,
  recordDecision,
  emptyApeDecisionMemory,
  buildProposalRecord
} from '../index.js';

describe('APE session provenance', () => {
  it('override React capturé à la sauvegarde → mutation ciblable', () => {
    const entry = buildSessionProvenanceEntry({
      dateStr: '2026-12-09',
      workoutDayOverride: 'lundi',
      calendarDayKey: 'mercredi'
    });
    expect(entry.overrideCaptured).toBe(true);
    expect(entry.sourceSlotKeys).toEqual(['lundi']);
    let data = mergeSessionProvenance({}, '2026-12-09', entry);
    const resolved = resolveProvenanceForMutation(data, '2026-12-09');
    expect(resolved.canTargetMutation).toBe(true);
  });

  it('sans provenance persistée → pas de mutation ciblée (override éphémère)', () => {
    const resolved = resolveProvenanceForMutation({}, '2026-12-09', {
      fallbackCalendarDay: 'mercredi'
    });
    expect(resolved.canTargetMutation).toBe(false);
    expect(resolved.reason).toBe('provenance_not_persisted');
  });

  it('combinaison multi-jours → ambiguë', () => {
    const entry = buildSessionProvenanceEntry({
      dateStr: '2026-12-09',
      workoutDayOverride: ['lundi', 'vendredi'],
      calendarDayKey: 'mercredi'
    });
    const data = mergeSessionProvenance({}, '2026-12-09', entry);
    const resolved = resolveProvenanceForMutation(data, '2026-12-09');
    expect(resolved.ambiguous).toBe(true);
    expect(resolved.canTargetMutation).toBe(false);
  });
});

describe('APE decision memory', () => {
  it('refus bloque une proposition quasi identique', () => {
    let mem = emptyApeDecisionMemory();
    const proposal = buildProposalRecord({
      kind: 'reactive',
      phenomenonParts: {
        programId: 'p1',
        targetsKey: 't1',
        dimension: 'format',
        formatFingerprint: 'fmt:uniform_reps:5x5'
      },
      decision: {
        proposeRevision: true,
        maturity: 'repeated',
        coverage: { concordant: 2 }
      },
      targets: [],
      evidenceVersions: ['a', 'b'],
      policyVersion: 'ape-policy-v1.0'
    });
    mem = upsertProposal(mem, proposal).memory;
    mem = recordDecision(mem, {
      id: 'dec1',
      proposalId: proposal.id,
      phenomenonId: proposal.phenomenonId,
      basisSignature: proposal.basisSignature,
      action: APE_DECISION_ACTION.DECLINE,
      decidedAt: '2026-12-01T10:00:00.000Z',
      coverageAtDecision: { concordant: 2 },
      selectedTargets: []
    });
    const again = { ...proposal, coverage: { concordant: 2 } };
    const gate = shouldSuppressProposal(mem, again);
    expect(gate.suppress).toBe(true);
    expect(gate.reason).toBe(APE_REASON.DECLINED_UNCHANGED);
  });
});

describe('APE confirm mutation + persist semantics', () => {
  it('prepare patch lundi seul', () => {
    const program = {
      id: 'p1',
      schedule: {
        lundi: { exercises: [{ id: 'ex1', series: '4×5' }] },
        vendredi: { exercises: [{ id: 'ex1', series: '4×5' }] }
      }
    };
    const candidate = signatureFromRealization({
      sets: makeUniformSets(5, 5).map((reps) => ({ reps }))
    });
    const proposal = {
      id: 'prop1',
      status: 'active',
      candidateSignature: candidate,
      targets: [{ programId: 'p1', slotId: 'slot:lundi|main', exerciseOccurrenceId: 'ex1' }]
    };
    const prepared = prepareApeProgramMutation({
      program,
      proposal,
      selectedTargets: proposal.targets
    });
    expect(prepared.ok).toBe(true);
    expect(prepared.intent.nextProgram.schedule.lundi.exercises[0].series).toBe('5×5');
    expect(prepared.intent.nextProgram.schedule.vendredi.exercises[0].series).toBe('4×5');
  });

  it('journal KO → uncertain, pas de faux succès', () => {
    const outcome = interpretPersistOutcome({
      programWriteOk: true,
      verifiedProgramMatches: true,
      journalWriteOk: false
    });
    expect(outcome.status).toBe('uncertain');
    expect(outcome.showSuccess).toBe(false);
  });
});

describe('APE follow-up', () => {
  it('acceptation seule ≠ progrès ; maintien après 3 concordances', () => {
    const adopted = signatureFromRealization({
      sets: makeUniformSets(5, 5).map((reps) => ({ reps }))
    });
    const early = evaluateFollowUp({
      adoptedSignature: adopted,
      evidenceAfter: [makeEvidence({ date: '2026-11-01', sets: makeUniformSets(5, 5) })]
    });
    expect(early.claimProgress).toBe(false);
    expect(early.status).toBe('following');

    const later = evaluateFollowUp({
      adoptedSignature: adopted,
      evidenceAfter: [1, 2, 3].map((i) =>
        makeEvidence({ date: `2026-11-0${i}`, sets: makeUniformSets(5, 5) })
      )
    });
    expect(later.status).toBe('maintained');
    expect(later.claimProgress).toBe(false);
  });
});

describe('APE memory round-trip on workoutData', () => {
  it('withApeDecisionMemory / readApeDecisionMemory', () => {
    const mem = emptyApeDecisionMemory();
    const data = withApeDecisionMemory({}, mem);
    expect(readApeDecisionMemory(data).schemaVersion).toBe(1);
  });
});
