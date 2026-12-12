import { describe, expect, it } from 'vitest';
import {
  storageKeysForOccurrence,
  collectEvidenceForOccurrence
} from '../apeEvidenceFromWorkout.js';
import {
  finalizeApeMutationMemory,
  prepareApeProgramMutation
} from '../apeConfirmMutation.js';
import {
  emptyApeDecisionMemory,
  buildProposalRecord,
  APE_MEMORY_KEY,
  withApeDecisionMemory,
  readApeDecisionMemory
} from '../apeDecisionStore.js';
import { APE_KIND, APE_DECISION_ACTION } from '../apeConstants.js';
import { makeUniformSets, signatureFromRealization } from '../index.js';
import { createEmptyWorkoutAggregate, projectPersistedWorkout } from '../../../../services/workout/workoutAggregateDefaults.js';
import {
  prepareProgramMutationBundle,
  getProgramRevisionLog,
  resolveRevisionForProgramAtDate,
  resolveHistoricalDayPlanFromJournal
} from '../../../programRevisionJournalP34.js';

describe('APE correctifs critiques — identités', () => {
  it('digit-string et number pointent la même clé de stockage', () => {
    expect(storageKeysForOccurrence('2026-11-10', 91001)[0]).toBe('2026-11-10_91001');
    expect(storageKeysForOccurrence('2026-11-10', '91001')[0]).toBe('2026-11-10_91001');
  });

  it('ne fusionne pas un id opaque avec un numérique', () => {
    const a = storageKeysForOccurrence('2026-11-10', 'ex_pullups')[0];
    const b = storageKeysForOccurrence('2026-11-10', 91001)[0];
    expect(a).not.toBe(b);
  });

  it('zéros initiaux : pas de fusion avec l’id numérique canonique', () => {
    const withZero = storageKeysForOccurrence('2026-11-10', '091001')[0];
    const canonical = storageKeysForOccurrence('2026-11-10', 91001)[0];
    expect(withZero).not.toBe(canonical);
    expect(canonical).toBe('2026-11-10_91001');
  });

  it('collectEvidence retrouve les rows pour id string numérique', () => {
    const wd = {
      checkedExercises: { '2026-11-10_91001': true },
      reps: { '2026-11-10_91001': 20 },
      exerciseSetLogs: {
        '2026-11-10_91001': {
          sets: makeUniformSets(4, 5).map((reps) => ({ reps })),
          inference: { method: 'manual', confidence: 1 }
        }
      }
    };
    const rowsNum = collectEvidenceForOccurrence({
      workoutData: wd,
      exerciseOccurrenceId: 91001,
      bodyweightKnown: true
    });
    const rowsStr = collectEvidenceForOccurrence({
      workoutData: wd,
      exerciseOccurrenceId: '91001',
      bodyweightKnown: true
    });
    expect(rowsNum.length).toBe(1);
    expect(rowsStr.length).toBe(1);
  });
});

describe('APE correctifs critiques — applied terminal', () => {
  it('finalize committed → proposal status applied (plus applied_pending)', () => {
    const candidate = signatureFromRealization({
      sets: makeUniformSets(4, 6).map((reps) => ({ reps }))
    });
    const proposal = buildProposalRecord({
      kind: APE_KIND.REACTIVE,
      phenomenonParts: {
        programId: 'p1',
        targetsKey: 'slot:lundi|main',
        dimension: 'format',
        formatFingerprint: 'fmt:uniform_reps:4x6'
      },
      decision: {
        proposeRevision: true,
        maturity: 'repeated',
        candidateSignature: candidate,
        coverage: { concordant: 3 }
      },
      targets: [{ programId: 'p1', slotId: 'slot:lundi|main', exerciseOccurrenceId: '91001' }],
      evidenceVersions: ['a'],
      policyVersion: 'ape-policy-v1.0'
    });
    let mem = emptyApeDecisionMemory();
    mem.proposals[proposal.id] = proposal;

    const prepared = prepareApeProgramMutation({
      program: {
        id: 'p1',
        schedule: {
          lundi: { exercises: [{ id: 91001, series: '4×5' }] },
          vendredi: { exercises: [{ id: 91001, series: '4×5' }] }
        }
      },
      proposal,
      selectedTargets: [{ programId: 'p1', slotId: 'slot:lundi|main', exerciseOccurrenceId: '91001' }],
      editedSignature: candidate,
      effectiveFrom: '2026-12-15'
    });
    expect(prepared.ok).toBe(true);

    const finalized = finalizeApeMutationMemory(mem, prepared.intent, 'committed', {
      revisionId: 'rev_test_1'
    });
    expect(finalized.memory.proposals[proposal.id].status).toBe('applied');
    expect(finalized.decision.persistStatus).toBe('committed');
    expect(finalized.decision.effectiveFrom).toBe('2026-12-15');
  });
});

describe('APE correctifs critiques — agrégat persistant', () => {
  it('projectPersistedWorkout conserve programRevisionLog et apeDecisionMemory', () => {
    const empty = createEmptyWorkoutAggregate();
    expect('programRevisionLog' in empty).toBe(true);
    expect('apeDecisionMemory' in empty).toBe(true);

    const source = {
      checkedExercises: { a: true },
      reps: { a: 10 },
      programRevisionLog: {
        provenanceVersion: 'p34.v1',
        revisions: [{ revisionId: 'rev1', applicableFrom: '2026-12-11T00:00:00.000Z' }]
      },
      apeDecisionMemory: emptyApeDecisionMemory()
    };
    const projected = projectPersistedWorkout(source);
    expect(projected.programRevisionLog.revisions[0].revisionId).toBe('rev1');
    expect(projected.apeDecisionMemory).toBeTruthy();
  });

  it('ancien schéma sans ces clés → null par défaut, pas de crash', () => {
    const projected = projectPersistedWorkout({ checkedExercises: {}, reps: {} });
    expect(projected.programRevisionLog).toBeNull();
    expect(projected.apeDecisionMemory).toBeNull();
  });
});

describe('APE correctifs critiques — applicableFrom journal', () => {
  it('prepareProgramMutationBundle honore applicableFrom APE', () => {
    const prev = {
      id: 'p1',
      schedule: { lundi: { exercises: [{ id: 91001, series: '4×5', name: 'Tractions pronation' }] } }
    };
    const next = {
      id: 'p1',
      schedule: { lundi: { exercises: [{ id: 91001, series: '4×6', name: 'Tractions pronation' }] } }
    };
    const bundle = prepareProgramMutationBundle({
      workoutData: {},
      previousActiveProgram: prev,
      nextActiveProgram: next,
      nextProgramForRevision: next,
      todayYmd: '2026-12-11',
      applicableFrom: '2026-12-15T00:00:00.000Z',
      source: 'update'
    });
    expect(bundle.revisionWrote).toBe(true);
    expect(bundle.revision.applicableFrom).toBe('2026-12-15T00:00:00.000Z');
    const log = getProgramRevisionLog(bundle.workoutData);
    const atPast = resolveRevisionForProgramAtDate(log, 'p1', '2026-12-10');
    const atFuture = resolveRevisionForProgramAtDate(log, 'p1', '2026-12-16');
    // Avant applicabilité : pas encore la nouvelle révision ouverte (ou précédente)
    expect(atFuture?.revisionId).toBe(bundle.revision.revisionId);
  });
});
