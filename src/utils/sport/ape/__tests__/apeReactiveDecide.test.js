import { describe, expect, it } from 'vitest';
import {
  APE_INTERVENTION,
  APE_MATURITY,
  applyPrescriptionPatchToProgram,
  buildSlotId,
  decideAnticipativeTrial,
  decideReactiveAdaptation,
  makeEvidence,
  makeUniformSets,
  signatureFromPrescriptionSeries,
  signatureFromRealization
} from '../index.js';

const occ = 'ex_pullups_1';
const mon = buildSlotId('lundi', 'main');
const fri = buildSlotId('vendredi', 'main');

function targetsBoth() {
  return [
    { slotId: mon, exerciseOccurrenceId: occ, programId: 'prog1' },
    { slotId: fri, exerciseOccurrenceId: occ, programId: 'prog1' }
  ];
}

function targetsMon() {
  return [{ slotId: mon, exerciseOccurrenceId: occ, programId: 'prog1' }];
}

describe('APE format signatures', () => {
  it('parse 4×5 uniforme', () => {
    const s = signatureFromPrescriptionSeries('4×5');
    expect(s.kind).toBe('uniform_reps');
    expect(s.sets).toBe(4);
    expect(s.repsPerSet).toBe(5);
    expect(s.total).toBe(20);
  });

  it('R11 — total seul ≠ 5×5 inventé', () => {
    const s = signatureFromRealization({ totalReps: 25 });
    expect(s.kind).toBe('total_only');
    expect(s.display).not.toMatch(/5×5/);
  });

  it('R12 — vecteur 7+6+6+6 exact', () => {
    const s = signatureFromRealization({ sets: [7, 6, 6, 6].map((reps) => ({ reps })) });
    expect(s.kind).toBe('heterogeneous_vector');
    expect(s.display).toBe('7+6+6+6');
  });

  it('R13 — 5×4 même total que 4×5, structure différente', () => {
    const a = signatureFromRealization({ sets: makeUniformSets(5, 4).map((reps) => ({ reps })) });
    const b = signatureFromPrescriptionSeries('4×5');
    expect(a.total).toBe(b.total);
    expect(a.sets).not.toBe(b.sets);
  });

  it('R14 — contradiction total vs séries', () => {
    const s = signatureFromRealization({
      sets: makeUniformSets(5, 5).map((reps) => ({ reps })),
      totalReps: 20
    });
    expect(s.kind).toBe('contradictory');
  });
});

describe('APE réactif — matrice R', () => {
  it('R01 — une seule fois 5×5 → observation silencieuse', () => {
    const decision = decideReactiveAdaptation({
      prescriptionSeries: '4×5',
      targets: targetsMon(),
      evidence: [
        makeEvidence({ date: '2026-11-03', slotDay: 'lundi', sets: makeUniformSets(5, 5) })
      ]
    });
    expect(decision.maturity).toBe(APE_MATURITY.OBSERVED);
    expect(decision.proposeRevision).toBe(false);
    expect(decision.intervention).toBe(APE_INTERVENTION.SILENT);
  });

  it('R02 — 5×5 puis retour 4×5 → attendre', () => {
    const decision = decideReactiveAdaptation({
      prescriptionSeries: '4×5',
      targets: targetsMon(),
      evidence: [
        makeEvidence({ date: '2026-11-03', slotDay: 'lundi', sets: makeUniformSets(5, 5) }),
        makeEvidence({
          date: '2026-11-10',
          slotDay: 'lundi',
          sets: makeUniformSets(4, 5),
          relation: 'returns_to_plan'
        })
      ]
    });
    expect(decision.proposeRevision).toBe(false);
    expect(decision.reasons).toContain('return_to_plan');
  });

  it('R03 — deux 5×5 même slot → proposition prudente ciblée', () => {
    const decision = decideReactiveAdaptation({
      prescriptionSeries: '4×5',
      targets: targetsBoth(),
      evidence: [
        makeEvidence({ date: '2026-11-03', slotDay: 'lundi', sets: makeUniformSets(5, 5) }),
        makeEvidence({ date: '2026-11-10', slotDay: 'lundi', sets: makeUniformSets(5, 5) })
      ]
    });
    expect(decision.maturity).toBe(APE_MATURITY.REPEATED);
    expect(decision.proposeRevision).toBe(true);
    expect(decision.targets.every((t) => t.slotId === mon)).toBe(true);
    expect(decision.targets.some((t) => t.slotId === fri)).toBe(false);
  });

  it('R04 — deux slots apparentés, chacun 5×5 → suggestion commune prudente', () => {
    const decision = decideReactiveAdaptation({
      prescriptionSeries: '4×5',
      targets: targetsBoth(),
      evidence: [
        makeEvidence({ date: '2026-11-03', slotDay: 'lundi', sets: makeUniformSets(5, 5) }),
        makeEvidence({ date: '2026-11-07', slotDay: 'vendredi', sets: makeUniformSets(5, 5) })
      ]
    });
    expect(decision.maturity).toBe(APE_MATURITY.REPEATED);
    expect(decision.proposeRevision).toBe(true);
    expect(decision.targets).toHaveLength(2);
    expect(decision.maturity).not.toBe(APE_MATURITY.CONSOLIDATED);
  });

  it('R05 — alternance 5×5/4×5 → cible première occurrence seulement', () => {
    const decision = decideReactiveAdaptation({
      prescriptionSeries: '4×5',
      targets: targetsBoth(),
      candidateSignature: signatureFromRealization({
        sets: makeUniformSets(5, 5).map((reps) => ({ reps }))
      }),
      evidence: [
        makeEvidence({ date: '2026-10-06', slotDay: 'lundi', sets: makeUniformSets(5, 5) }),
        makeEvidence({ date: '2026-10-10', slotDay: 'vendredi', sets: makeUniformSets(4, 5) }),
        makeEvidence({ date: '2026-10-13', slotDay: 'lundi', sets: makeUniformSets(5, 5) }),
        makeEvidence({ date: '2026-10-17', slotDay: 'vendredi', sets: makeUniformSets(4, 5) })
      ]
    });
    expect(decision.proposeRevision).toBe(true);
    expect(decision.targets.map((t) => t.slotId)).toEqual([mon]);
  });

  it('R06 — quatre 5×5, deux par slot → consolidation commune', () => {
    const decision = decideReactiveAdaptation({
      prescriptionSeries: '4×5',
      targets: targetsBoth(),
      evidence: [
        makeEvidence({ date: '2026-10-06', slotDay: 'lundi', sets: makeUniformSets(5, 5) }),
        makeEvidence({ date: '2026-10-10', slotDay: 'vendredi', sets: makeUniformSets(5, 5) }),
        makeEvidence({ date: '2026-10-13', slotDay: 'lundi', sets: makeUniformSets(5, 5) }),
        makeEvidence({ date: '2026-10-17', slotDay: 'vendredi', sets: makeUniformSets(5, 5) })
      ]
    });
    expect(decision.maturity).toBe(APE_MATURITY.CONSOLIDATED);
    expect(decision.proposeRevision).toBe(true);
    expect(decision.targets).toHaveLength(2);
  });

  it('R07 — 25/15/20/18 → pas de hausse', () => {
    const decision = decideReactiveAdaptation({
      prescriptionSeries: '4×5',
      targets: targetsMon(),
      evidence: [
        makeEvidence({ date: '2026-10-01', slotDay: 'lundi', sets: makeUniformSets(5, 5) }),
        makeEvidence({ date: '2026-10-08', slotDay: 'lundi', totalReps: 15 }),
        makeEvidence({ date: '2026-10-15', slotDay: 'lundi', totalReps: 20 }),
        makeEvidence({ date: '2026-10-22', slotDay: 'lundi', totalReps: 18 })
      ]
    });
    // totaux seuls exclus → peu/pas de concordance structurelle
    expect(decision.proposeRevision).toBe(false);
  });

  it('R08 — absences → preuves limitées au slot pratiqué', () => {
    const decision = decideReactiveAdaptation({
      prescriptionSeries: '4×5',
      targets: targetsBoth(),
      evidence: [
        makeEvidence({ date: '2026-10-06', slotDay: 'lundi', sets: makeUniformSets(5, 5) }),
        makeEvidence({ date: '2026-10-13', slotDay: 'lundi', sets: makeUniformSets(5, 5) })
      ]
    });
    expect(decision.targets.every((t) => t.slotId === mon)).toBe(true);
  });

  it('R09 — dépassement isolé 30 → pas de proposition permanente', () => {
    const decision = decideReactiveAdaptation({
      prescriptionSeries: '4×5',
      targets: targetsMon(),
      evidence: [
        makeEvidence({ date: '2026-10-01', slotDay: 'lundi', sets: makeUniformSets(4, 5) }),
        makeEvidence({ date: '2026-10-08', slotDay: 'lundi', sets: makeUniformSets(4, 5) }),
        makeEvidence({ date: '2026-10-15', slotDay: 'lundi', sets: makeUniformSets(6, 5) }),
        makeEvidence({ date: '2026-10-22', slotDay: 'lundi', sets: makeUniformSets(4, 5) }),
        makeEvidence({ date: '2026-10-29', slotDay: 'lundi', sets: makeUniformSets(4, 5) })
      ]
    });
    expect(decision.proposeRevision).toBe(false);
  });

  it('R11 — 25 reps sans détail → pas de 5×5', () => {
    const decision = decideReactiveAdaptation({
      prescriptionSeries: '4×5',
      targets: targetsMon(),
      evidence: [
        makeEvidence({ date: '2026-11-03', slotDay: 'lundi', totalReps: 25 }),
        makeEvidence({ date: '2026-11-10', slotDay: 'lundi', totalReps: 25 })
      ]
    });
    expect(decision.proposeRevision).toBe(false);
    expect(decision.reasons.join(' ')).toMatch(/total_without_sets|unknown_set|insufficient/i);
  });
});

describe('APE anticipatif — matrice A', () => {
  it('A01 — une séance complète → pas d’anticipation', () => {
    const d = decideAnticipativeTrial({
      prescriptionSeries: '4×5',
      evidence: [makeEvidence({ date: '2026-11-01', slotDay: 'lundi', sets: makeUniformSets(4, 5) })]
    });
    expect(d.proposeTrial).toBe(false);
  });

  it('A02 — trois complètes + facilité explicite → petit essai', () => {
    const d = decideAnticipativeTrial({
      prescriptionSeries: '4×5',
      evidence: [1, 2, 3].map((i) =>
        makeEvidence({
          date: `2026-11-0${i}`,
          slotDay: 'lundi',
          sets: makeUniformSets(4, 5),
          feelFavorable: true
        })
      )
    });
    expect(d.proposeTrial).toBe(true);
    expect(d.trialSignature?.display).toBe('6+5+5+5');
  });

  it('A07 — réactif actif bloque anticipation', () => {
    const d = decideAnticipativeTrial({
      prescriptionSeries: '4×5',
      reactiveProposalActive: true,
      evidence: [1, 2, 3, 4, 5, 6].map((i) =>
        makeEvidence({
          date: `2026-10-${10 + i}`,
          slotDay: 'lundi',
          sets: makeUniformSets(4, 5),
          feelFavorable: true
        })
      )
    });
    expect(d.proposeTrial).toBe(false);
    expect(d.reasons).toContain('reactive_priority');
  });

  it('A08 — premier palier ≠ 5×5 (+25 %)', () => {
    const d = decideAnticipativeTrial({
      prescriptionSeries: '4×5',
      evidence: [1, 2, 3, 4].map((i) =>
        makeEvidence({
          date: `2026-11-0${i}`,
          slotDay: 'lundi',
          sets: makeUniformSets(4, 5),
          feelFavorable: i <= 2
        })
      )
    });
    expect(d.proposeTrial).toBe(true);
    expect(d.trialSignature?.display).toBe('6+5+5+5');
    expect(d.trialSignature?.sets).not.toBe(5);
  });
});

describe('APE patch programme (pur)', () => {
  it('mute uniquement le lundi sélectionné', () => {
    const program = {
      id: 'prog1',
      schedule: {
        lundi: {
          active: true,
          exercises: [{ id: occ, name: 'Tractions', series: '4×5', rest: 90 }]
        },
        vendredi: {
          active: true,
          exercises: [{ id: occ, name: 'Tractions', series: '4×5', rest: 90 }]
        }
      }
    };
    const candidate = signatureFromRealization({
      sets: makeUniformSets(5, 5).map((reps) => ({ reps }))
    });
    const result = applyPrescriptionPatchToProgram(
      program,
      [{ slotId: mon, exerciseOccurrenceId: occ }],
      candidate
    );
    expect(result.ok).toBe(true);
    expect(result.program.schedule.lundi.exercises[0].series).toBe('5×5');
    expect(result.program.schedule.vendredi.exercises[0].series).toBe('4×5');
    expect(program.schedule.lundi.exercises[0].series).toBe('4×5');
  });
});
