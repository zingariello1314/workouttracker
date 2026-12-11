import { describe, expect, it } from 'vitest';
import {
  APE_KIND,
  buildProposalRecord,
  createProposalDraft,
  buildDraftSlotPatches,
  previewDraftDiff,
  editorToSignature,
  applyMultiSlotPrescriptionPatches,
  prepareApeProgramMutation,
  arbitrateProposalSet,
  signatureFromRealization,
  makeUniformSets,
  verifyDurableProgramMatchesIntent,
  verifyUntouchedSlotsPreserved
} from '../index.js';

describe('APE proposal draft §§9.3–9.5', () => {
  it('édite 5×5 → 4×6 et n’applique que le lundi', () => {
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
        targetsKey: 'lundi+vendredi',
        dimension: 'format',
        formatFingerprint: 'fmt:uniform_reps:5x5'
      },
      decision: {
        proposeRevision: true,
        maturity: 'repeated',
        candidateSignature: candidate,
        coverage: { concordant: 3 }
      },
      targets: [
        { programId: 'p1', slotId: 'slot:lundi|main', exerciseOccurrenceId: 'ex1' },
        { programId: 'p1', slotId: 'slot:vendredi|main', exerciseOccurrenceId: 'ex1' }
      ],
      evidenceVersions: ['a', 'b', 'c'],
      policyVersion: 'ape-policy-v1.0'
    });

    let draft = createProposalDraft(proposal, { program });
    draft = {
      ...draft,
      editor: { ...draft.editor, setCount: 4, repsMin: 6, repsMax: 6, volumeMode: 'reps', useRange: false },
      targets: draft.targets.map((t) =>
        t.slotId === 'slot:vendredi|main' ? { ...t, selected: false } : t
      )
    };
    expect(editorToSignature(draft.editor).display).toBe('4×6');
    const patches = buildDraftSlotPatches(draft);
    expect(patches).toHaveLength(1);
    expect(patches[0].target.slotId).toBe('slot:lundi|main');

    const prepared = prepareApeProgramMutation({
      program,
      proposal,
      slotPatches: patches
    });
    expect(prepared.ok).toBe(true);
    expect(prepared.intent.nextProgram.schedule.lundi.exercises[0].series).toBe('4×6');
    expect(prepared.intent.nextProgram.schedule.vendredi.exercises[0].series).toBe('4×5');

    const diff = previewDraftDiff(draft, program);
    expect(diff.rows[0].afterSeries).toBe('4×6');
  });

  it('marque une destination ajoutée comme choix utilisateur', () => {
    const multi = applyMultiSlotPrescriptionPatches(
      {
        id: 'p1',
        schedule: {
          lundi: { exercises: [{ id: 'ex1', series: '4×5' }] },
          mercredi: { exercises: [{ id: 'ex1', series: '4×5' }] }
        }
      },
      [
        {
          target: { programId: 'p1', slotId: 'slot:lundi|main', exerciseOccurrenceId: 'ex1' },
          signature: signatureFromRealization({ sets: makeUniformSets(5, 5).map((r) => ({ reps: r })) }),
          userChosen: false,
          engineRecommended: true
        },
        {
          target: { programId: 'p1', slotId: 'slot:mercredi|main', exerciseOccurrenceId: 'ex1' },
          signature: signatureFromRealization({ sets: makeUniformSets(4, 6).map((r) => ({ reps: r })) }),
          userChosen: true,
          engineRecommended: false
        }
      ]
    );
    expect(multi.ok).toBe(true);
    expect(multi.changed.some((c) => c.userChosen)).toBe(true);
    expect(multi.program.schedule.mercredi.exercises[0].series).toBe('4×6');
  });
});

describe('APE durable verify + global arbitrate', () => {
  it('détecte une divergence durable', () => {
    const intent = {
      changed: [
        { slotId: 'slot:lundi|main', exerciseOccurrenceId: 'ex1', afterSeries: '5×5' }
      ]
    };
    const durable = {
      schedule: { lundi: { exercises: [{ id: 'ex1', series: '4×5' }] } }
    };
    const v = verifyDurableProgramMatchesIntent(durable, intent);
    expect(v.matches).toBe(false);
  });

  it('préserve les slots non ciblés', () => {
    const before = {
      schedule: {
        lundi: { exercises: [{ id: 'ex1', series: '4×5' }] },
        vendredi: { exercises: [{ id: 'ex1', series: '4×5' }] }
      }
    };
    const after = {
      schedule: {
        lundi: { exercises: [{ id: 'ex1', series: '5×5' }] },
        vendredi: { exercises: [{ id: 'ex1', series: '4×5' }] }
      }
    };
    expect(
      verifyUntouchedSlotsPreserved(after, before, ['slot:lundi|main']).preserved
    ).toBe(true);
  });

  it('supprime un anticipatif incompatible avec un réactif', () => {
    const result = arbitrateProposalSet({
      candidates: [
        {
          id: 'r1',
          kind: APE_KIND.REACTIVE,
          exerciseOccurrenceId: 'ex1',
          decision: { proposeRevision: true, reasons: [] },
          candidateSignature: { kind: 'uniform_reps', sets: 5, repsPerSet: 5, total: 25 }
        },
        {
          id: 'a1',
          kind: APE_KIND.ANTICIPATIVE,
          exerciseOccurrenceId: 'ex1',
          decision: { proposeTrial: true, reasons: [] },
          trialSignature: { kind: 'uniform_reps', sets: 4, repsPerSet: 6, total: 24 }
        }
      ]
    });
    expect(result.published.some((p) => p.kind === APE_KIND.REACTIVE)).toBe(true);
    expect(result.suppressed.some((s) => s.reason === 'reactive_priority' || s.candidate?.id === 'a1')).toBe(
      true
    );
  });
});
