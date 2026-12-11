import { describe, expect, it, vi } from 'vitest';
import {
  APE_KIND,
  buildProposalRecord,
  commitApeAcceptedRevision,
  commitApeAcceptedTrial,
  buildApeAnalyseEnrichment,
  evaluateApeAfterConfirmedSave,
  makeUniformSets,
  signatureFromRealization,
  withApeDecisionMemory,
  emptyApeDecisionMemory,
  readApeDecisionMemory,
  APE_MEMORY_KEY
} from '../index.js';

describe('APE commit revision → programme', () => {
  it('applique 4×5 → 5×5 sur un seul slot et finalise la mémoire', async () => {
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
    const proposal = buildProposalRecord({
      kind: APE_KIND.REACTIVE,
      phenomenonParts: {
        programId: 'p1',
        targetsKey: 'slot:lundi|main',
        dimension: 'format',
        formatFingerprint: 'fmt:uniform_reps:5x5'
      },
      decision: {
        proposeRevision: true,
        maturity: 'repeated',
        candidateSignature: candidate,
        coverage: { concordant: 3 }
      },
      targets: [{ programId: 'p1', slotId: 'slot:lundi|main', exerciseOccurrenceId: 'ex1' }],
      evidenceVersions: ['a', 'b', 'c'],
      policyVersion: 'ape-policy-v1.0'
    });

    let workoutData = withApeDecisionMemory({}, emptyApeDecisionMemory());
    let storedProgram = program;
    let durableStore = null;

    const result = await commitApeAcceptedRevision({
      program,
      proposal,
      workoutData,
      getLatestWorkoutData: () => workoutData,
      selectedTargets: proposal.targets,
      persistProgram: async (next) => {
        storedProgram = next;
        durableStore = JSON.parse(JSON.stringify(next));
        return { ok: true, journalOk: true, program: next };
      },
      persistWorkoutData: async (next) => {
        workoutData = next;
      },
      readDurableProgram: async () => durableStore
    });

    expect(result.showSuccess).toBe(true);
    expect(result.durableMatches).toBe(true);
    expect(storedProgram.schedule.lundi.exercises[0].series).toBe('5×5');
    expect(storedProgram.schedule.vendredi.exercises[0].series).toBe('4×5');
    const mem = readApeDecisionMemory(workoutData);
    expect(Object.values(mem.decisions).length).toBeGreaterThan(0);
    expect(Object.values(mem.followUps).length).toBeGreaterThan(0);
  });

  it('refuse de rejouer si une opération pending/uncertain existe déjà', async () => {
    const program = {
      id: 'p1',
      schedule: { lundi: { exercises: [{ id: 'ex1', series: '4×5' }] } }
    };
    const candidate = signatureFromRealization({
      sets: makeUniformSets(5, 5).map((reps) => ({ reps }))
    });
    const proposal = {
      id: 'prop:x',
      kind: APE_KIND.REACTIVE,
      status: 'active',
      candidateSignature: candidate,
      targets: [{ programId: 'p1', slotId: 'slot:lundi|main', exerciseOccurrenceId: 'ex1' }]
    };
    const workoutData = withApeDecisionMemory(
      {},
      {
        ...emptyApeDecisionMemory(),
        operations: {
          'ape-op:prop:x:1': {
            operationId: 'ape-op:prop:x:1',
            status: 'uncertain',
            proposalId: 'prop:x'
          }
        }
      }
    );
    const persistProgram = vi.fn(async (next) => ({ ok: true, journalOk: true, program: next }));
    const result = await commitApeAcceptedRevision({
      program,
      proposal,
      workoutData,
      persistProgram,
      persistWorkoutData: async () => {},
      readDurableProgram: async () => program
    });
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('operation_pending_or_uncertain');
    expect(persistProgram).not.toHaveBeenCalled();
  });

  it('sans relecture durable → jamais committed', async () => {
    const program = {
      id: 'p1',
      schedule: { lundi: { exercises: [{ id: 'ex1', series: '4×5' }] } }
    };
    const candidate = signatureFromRealization({
      sets: makeUniformSets(5, 5).map((reps) => ({ reps }))
    });
    const proposal = {
      id: 'prop:y',
      kind: APE_KIND.REACTIVE,
      status: 'active',
      candidateSignature: candidate,
      targets: [{ programId: 'p1', slotId: 'slot:lundi|main', exerciseOccurrenceId: 'ex1' }]
    };
    let stored = program;
    const result = await commitApeAcceptedRevision({
      program,
      proposal,
      workoutData: {},
      persistProgram: async (next) => {
        stored = next;
        return { ok: true, journalOk: true, program: next };
      },
      persistWorkoutData: async () => {},
      readDurableProgram: null
    });
    expect(result.status).toBe('uncertain');
    expect(result.showSuccess).toBe(false);
    expect(stored.schedule.lundi.exercises[0].series).toBe('5×5');
  });
});

describe('APE trial → variation quotidienne', () => {
  it('écrit un series override sans muter le programme', async () => {
    const candidate = signatureFromRealization({
      sets: makeUniformSets(5, 5).map((reps) => ({ reps }))
    });
    const proposal = {
      id: 'prop-trial',
      kind: APE_KIND.ANTICIPATIVE,
      proposeTrial: true,
      candidateSignature: candidate,
      targets: [{ programId: 'p1', slotId: 'slot:lundi|main', exerciseOccurrenceId: '42' }]
    };
    const apply = vi.fn(async () => {});
    const result = await commitApeAcceptedTrial({
      proposal,
      workoutData: {},
      dateStr: '2026-12-10',
      applySeriesOverride: apply,
      persistWorkoutData: async () => {}
    });
    expect(result.ok).toBe(true);
    expect(apply).toHaveBeenCalledWith('2026-12-10', 42, '5×5');
  });
});

describe('APE analyse enrichment §13', () => {
  it('produit des candidats consommables par le pipeline', () => {
    const candidate = signatureFromRealization({
      sets: makeUniformSets(5, 5).map((reps) => ({ reps }))
    });
    const proposal = buildProposalRecord({
      kind: APE_KIND.REACTIVE,
      phenomenonParts: {
        programId: 'p1',
        targetsKey: 't',
        dimension: 'format',
        formatFingerprint: 'fmt:uniform_reps:5x5'
      },
      decision: {
        proposeRevision: true,
        maturity: 'repeated',
        candidateSignature: candidate,
        coverage: { concordant: 3 }
      },
      targets: [{ programId: 'p1', slotId: 'slot:lundi|main', exerciseOccurrenceId: 'ex1' }],
      evidenceVersions: ['a'],
      policyVersion: 'ape-policy-v1.0'
    });
    const mem = emptyApeDecisionMemory();
    mem.proposals[proposal.id] = proposal;
    const data = { [APE_MEMORY_KEY]: mem };
    const enrichment = buildApeAnalyseEnrichment(data, { period: '30d' });
    expect(enrichment.candidates.length).toBeGreaterThan(0);
    expect(enrichment.publishedFamilies.length).toBeGreaterThan(0);
    expect(enrichment.candidates.every((c) => c.text.length >= 80)).toBe(true);
    expect(enrichment.candidates.every((c) => c.source === 'ape')).toBe(true);
  });
});

describe('APE evaluateAfterSave', () => {
  it('retourne un timing et une mémoire stable sans programme', () => {
    const result = evaluateApeAfterConfirmedSave({
      workoutData: {},
      program: null,
      sessionDay: '2026-12-10'
    });
    expect(result.proposals).toEqual([]);
  });
});
