import { describe, expect, it } from 'vitest';
import { convertToStableNumericId } from '../../../workoutExerciseIdResolve.js';
import {
  APE_COMPARISON,
  APE_INTERVENTION,
  APE_LOAD_MODE,
  APE_MATURITY,
  APE_PROOF,
  addedLoad,
  arbitrateApeDecision,
  buildSlotId,
  calculateApeImpact,
  collectEvidenceForOccurrence,
  compareExecutionContexts,
  decideAnticipativeTrial,
  decideReactiveAdaptation,
  evaluateApeForOccurrence,
  findProgramTargetsForOccurrence,
  hardExcludeEvidence,
  makeEvidence,
  makeUniformSets,
  normalizeLoadContext,
  signatureFromPrescriptionSeries,
  signatureFromRealization
} from '../index.js';

const OCC = 'ape_spec_occ';
const ALPHA = buildSlotId('alpha', 'main');
const BETA = buildSlotId('beta', 'main');
const TARGET_ALPHA = [{ programId: 'p', slotId: ALPHA, exerciseOccurrenceId: OCC }];

function uniform(sets, reps) {
  return signatureFromRealization({
    sets: makeUniformSets(sets, reps).map((count) => ({ reps: count }))
  });
}

function evidence(date, sets, reps, extra = {}) {
  return makeEvidence({ date, slotDay: extra.slotDay || 'alpha', sets: makeUniformSets(sets, reps), ...extra });
}

function reactive(rows, extra = {}) {
  return decideReactiveAdaptation({
    prescriptionSeries: '4×5',
    targets: TARGET_ALPHA,
    evidence: rows,
    ...extra
  });
}

function workoutRows(occurrenceId, rows) {
  const numericId = convertToStableNumericId(occurrenceId);
  const data = { checkedExercises: {}, reps: {}, exerciseSetLogs: {} };
  for (const row of rows) {
    const key = `${row.date}_${numericId}${row.variant ? `_${row.variant}` : ''}`;
    data.checkedExercises[key] = true;
    data.exerciseSetLogs[key] = {
      sets: row.sets.map((reps) => ({ reps, weight: null })),
      slotId: row.slotId,
      variant: row.variant || 'main',
      inference: { method: 'manual', confidence: 1 }
    };
  }
  return data;
}

describe('APE réactif — compléments SPEC R10 et R15–R36', () => {
  it('R10 — la déviation structurée la plus récente devient candidate', () => {
    const d = reactive([
      evidence('2026-10-01', 6, 4),
      evidence('2026-10-08', 5, 5),
      evidence('2026-10-15', 5, 5)
    ]);
    expect(d.candidateSignature.display).toBe('5×5');
    expect(d.proposeRevision).toBe(true);
  });

  it('R15 — charge inconnue requise limite la comparaison', () => {
    const signature = uniform(4, 5);
    const cmp = compareExecutionContexts(
      { signature, load: normalizeLoadContext({}) },
      { signature, load: addedLoad(10) },
      { requireLoad: true }
    );
    expect(cmp.result).toBe(APE_COMPARISON.LIMITED);
    expect(cmp.unknowns).toContain('load');
  });

  it('R16 — les modes par bras et total ne sont pas interchangeables', () => {
    const signature = uniform(4, 5);
    const cmp = compareExecutionContexts(
      { signature, load: normalizeLoadContext({ weight: 10, weightMode: 'per_arm' }) },
      { signature, load: normalizeLoadContext({ weight: 20, weightMode: 'total' }) },
      { requireLoad: true }
    );
    expect(cmp.result).toBe(APE_COMPARISON.INCOMPATIBLE);
  });

  it('R17 — zéro explicite est une charge ajoutée connue', () => {
    const load = normalizeLoadContext({ explicitZero: true });
    expect(load.mode).toBe(APE_LOAD_MODE.ADDED);
    expect(load.weight).toBe(0);
  });

  it('R18 — identité ambiguë exclue', () => {
    expect(
      hardExcludeEvidence(evidence('2026-10-01', 5, 5, { identityAmbiguous: true })).reason
    ).toBe('identity_ambiguous');
  });

  it('R19 — plan non reconstructible exclu', () => {
    expect(
      hardExcludeEvidence(evidence('2026-10-01', 5, 5, { planProof: 'non_reconstructible' })).reason
    ).toBe('plan_unproven');
  });

  it('R20 — source non confirmée exclue', () => {
    expect(hardExcludeEvidence(evidence('2026-10-01', 5, 5, { confirmed: false })).excluded).toBe(true);
  });

  it('R21 — travail max/GTG/complément ne consolide pas', () => {
    for (const workType of ['max', 'gtg', 'complement']) {
      const d = reactive([
        evidence('2026-10-01', 5, 5, { workType }),
        evidence('2026-10-08', 5, 5, { workType })
      ]);
      expect(d.proposeRevision).toBe(false);
    }
  });

  it('R22 — verrou dur abstient', () => {
    const d = reactive([evidence('2026-10-01', 5, 5), evidence('2026-10-08', 5, 5)], {
      locked: true
    });
    expect(d.maturity).toBe(APE_MATURITY.ABSTAIN);
    expect(d.reasons).toContain('locked');
  });

  it('R23 — prescription en plage reste observation', () => {
    const d = decideReactiveAdaptation({
      prescriptionSeries: '4×5-8',
      targets: TARGET_ALPHA,
      evidence: [evidence('2026-10-01', 4, 8), evidence('2026-10-08', 4, 8)]
    });
    expect(d.reasons).toContain('unsupported_prescription');
  });

  it('R24 — baisse répétée déclenche une revue, pas une hausse', () => {
    const d = reactive([
      evidence('2026-10-01', 3, 5),
      evidence('2026-10-08', 3, 5),
      evidence('2026-10-15', 3, 5)
    ]);
    expect(d.maturity).toBe(APE_MATURITY.BELOW);
    expect(d.proposeReview).toBe(true);
    expect(d.proposeRevision).toBe(false);
  });

  it('R25 — signatures variables sans dominance restent observées', () => {
    const d = reactive(
      [
        evidence('2026-10-01', 5, 5),
        evidence('2026-10-08', 6, 4),
        evidence('2026-10-15', 4, 6)
      ],
      { candidateSignature: uniform(5, 5) }
    );
    expect(d.maturity).toBe(APE_MATURITY.VARIABLE);
    expect(d.proposeRevision).toBe(false);
  });

  it('R26 — deux grands sauts ne suffisent pas', () => {
    const d = reactive([evidence('2026-10-01', 8, 5), evidence('2026-10-08', 8, 5)]);
    expect(d.maturity).toBe(APE_MATURITY.EMERGING);
    expect(d.proposeRevision).toBe(false);
    expect(d.intervention).toBe(APE_INTERVENTION.TRIAL_OPTIONAL);
  });

  it('R27 — trois grands sauts concordants consolident', () => {
    const d = reactive([
      evidence('2026-10-01', 8, 5),
      evidence('2026-10-08', 8, 5),
      evidence('2026-10-15', 8, 5)
    ]);
    expect(d.maturity).toBe(APE_MATURITY.CONSOLIDATED);
    expect(d.proposeRevision).toBe(true);
  });

  it('R28 — seules les quatre dernières preuves entrent dans la fenêtre', () => {
    const d = reactive(
      [
        evidence('2026-09-01', 5, 5),
        evidence('2026-10-01', 4, 5),
        evidence('2026-10-08', 4, 5),
        evidence('2026-10-15', 4, 5),
        evidence('2026-10-22', 4, 5)
      ],
      { candidateSignature: uniform(5, 5) }
    );
    expect(d.coverage.concordant).toBe(0);
  });

  it('R29 — l’ordre d’entrée ne change pas la décision', () => {
    const rows = [evidence('2026-10-08', 5, 5), evidence('2026-10-01', 5, 5)];
    expect(reactive(rows).proposeRevision).toBe(true);
  });

  it('R30 — retour explicite au plan suspend la révision', () => {
    const d = reactive([
      evidence('2026-10-01', 5, 5),
      evidence('2026-10-08', 4, 5, { relation: 'returns_to_plan' })
    ]);
    expect(d.reasons).toContain('return_to_plan');
    expect(d.proposeRevision).toBe(false);
  });

  it('R31 — un changement de charge ne confirme pas le même candidat', () => {
    const d = reactive(
      [
        evidence('2026-10-01', 5, 5, { load: { weight: 10, weightMode: 'added' } }),
        evidence('2026-10-08', 5, 5, { load: { weight: 20, weightMode: 'added' } })
      ],
      { candidateSignature: uniform(5, 5), candidateLoad: addedLoad(10) }
    );
    expect(d.coverage.concordant).toBe(1);
    expect(d.proposeRevision).toBe(false);
  });

  it('R32 — même total avec structure différente ne concorde pas', () => {
    const d = reactive(
      [evidence('2026-10-01', 5, 4), evidence('2026-10-08', 4, 5)],
      { candidateSignature: uniform(5, 4) }
    );
    expect(d.coverage.concordant).toBe(1);
  });

  it('R33 — un vecteur hétérogène exact peut être répété sans moyenne inventée', () => {
    const vector = [7, 6, 6, 6];
    const d = reactive([
      makeEvidence({ date: '2026-10-01', slotDay: 'alpha', sets: vector }),
      makeEvidence({ date: '2026-10-08', slotDay: 'alpha', sets: vector })
    ]);
    expect(d.candidateSignature.display).toBe('7+6+6+6');
    expect(d.proposeRevision).toBe(true);
  });

  it('R34 — la couverture multi-slot ne sélectionne que les slots étayés', () => {
    const d = decideReactiveAdaptation({
      prescriptionSeries: '4×5',
      targets: [
        ...TARGET_ALPHA,
        { programId: 'p', slotId: BETA, exerciseOccurrenceId: OCC }
      ],
      evidence: [evidence('2026-10-01', 5, 5), evidence('2026-10-08', 5, 5)]
    });
    expect(d.targets.map((target) => target.slotId)).toEqual([ALPHA]);
  });

  it('R35 — un slot spécialisé peut être différencié malgré une divergence récente', () => {
    const d = decideReactiveAdaptation({
      prescriptionSeries: '4×5',
      targets: [
        ...TARGET_ALPHA,
        { programId: 'p', slotId: BETA, exerciseOccurrenceId: OCC }
      ],
      candidateSignature: uniform(5, 5),
      evidence: [
        evidence('2026-10-01', 5, 5),
        evidence('2026-10-08', 5, 5),
        evidence('2026-10-15', 4, 5, { slotDay: 'beta' })
      ]
    });
    expect(d.maturity).toBe(APE_MATURITY.DIFFERENTIATED);
    expect(d.targets.map((target) => target.slotId)).toEqual([ALPHA]);
  });

  it('R36 — aucune cible sélectionnable interdit une révision contradictoire', () => {
    const d = decideReactiveAdaptation({
      prescriptionSeries: '4×5',
      targets: [],
      evidence: [evidence('2026-10-01', 5, 5), evidence('2026-10-08', 5, 5)]
    });
    expect(d.proposeRevision).toBe(false);
    expect(d.targets).toEqual([]);
  });
});

describe('APE anticipatif — compléments SPEC A03–A06 et A09–A14', () => {
  const completed = (count, feel) =>
    Array.from({ length: count }, (_, index) =>
      evidence(`2026-11-${String(index + 1).padStart(2, '0')}`, 4, 5, {
        feelFavorable: typeof feel === 'function' ? feel(index) : feel
      })
    );

  it('A03 — trois complètes toutes faciles activent le raccourci', () => {
    expect(decideAnticipativeTrial({ prescriptionSeries: '4×5', evidence: completed(3, true) }).proposeTrial).toBe(true);
  });

  it('A04 — quatre complètes avec deux ressentis favorables suffisent', () => {
    const d = decideAnticipativeTrial({
      prescriptionSeries: '4×5',
      evidence: completed(4, (index) => index % 2 === 0)
    });
    expect(d.proposeTrial).toBe(true);
  });

  it('A05 — six complètes sans ressenti ouvrent un essai prudent', () => {
    expect(decideAnticipativeTrial({ prescriptionSeries: '4×5', evidence: completed(6) }).proposeTrial).toBe(true);
  });

  it('A06 — une dernière séance incomplète casse la consécutivité', () => {
    const d = decideAnticipativeTrial({
      prescriptionSeries: '4×5',
      evidence: [...completed(3, true), evidence('2026-11-04', 4, 4)]
    });
    expect(d.proposeTrial).toBe(false);
  });

  it('A09 — verrou bloque', () => {
    expect(decideAnticipativeTrial({ prescriptionSeries: '4×5', evidence: completed(6), locked: true }).proposeTrial).toBe(false);
  });

  it('A10 — objectif de maintien bloque', () => {
    expect(decideAnticipativeTrial({ prescriptionSeries: '4×5', evidence: completed(6), maintenanceGoal: true }).proposeTrial).toBe(false);
  });

  for (const [id, flag] of [['A11', 'difficultyHigh'], ['A12', 'painDeclared'], ['A13', 'maxEffort']]) {
    it(`${id} — difficulté, douleur ou effort maximal bloque`, () => {
      const rows = completed(3, true);
      rows[2] = { ...rows[2], [flag]: true };
      expect(decideAnticipativeTrial({ prescriptionSeries: '4×5', evidence: rows }).proposeTrial).toBe(false);
    });
  }

  it('A14 — un essai anticipatif ne devient jamais une révision durable', () => {
    const d = decideAnticipativeTrial({ prescriptionSeries: '4×5', evidence: completed(6) });
    expect(d.proposeTrial).toBe(true);
    expect(d.proposeRevision).toBe(false);
  });
});

describe('Structures de programme sans logique de nom de jour', () => {
  it('couvre ABC, ABABAB et PPL avec des clés arbitraires', () => {
    const abc = {
      id: 'abc',
      schedule: {
        bloc_un: { dayOfWeek: 1, exercises: [{ id: OCC, series: '4×5' }] },
        bloc_deux: { dayOfWeek: 3, exercises: [{ id: 'other', series: '3×8' }] },
        bloc_trois: { dayOfWeek: 5, exercises: [{ id: OCC, series: '4×5' }] }
      }
    };
    expect(findProgramTargetsForOccurrence(abc, OCC).map((target) => target.dayKey)).toEqual([
      'bloc_un',
      'bloc_trois'
    ]);

    const abab = {
      id: 'ababab',
      schedule: Object.fromEntries(
        Array.from({ length: 6 }, (_, index) => [
          `slot_${index + 1}`,
          { dayOfWeek: (index + 1) % 7, exercises: [{ id: index % 2 === 0 ? OCC : 'other', series: '4×5' }] }
        ])
      )
    };
    expect(findProgramTargetsForOccurrence(abab, OCC)).toHaveLength(3);

    const ppl = {
      id: 'ppl',
      schedule: {
        poussee: { dayOfWeek: 1, exercises: [{ id: 'push', series: '4×8' }] },
        tirage: { dayOfWeek: 2, exercises: [{ id: OCC, series: '4×5' }] },
        jambes: { dayOfWeek: 3, exercises: [{ id: 'legs', series: '5×5' }] }
      }
    };
    expect(findProgramTargetsForOccurrence(ppl, OCC)[0].dayKey).toBe('tirage');
  });

  it('distingue les variantes A/B', () => {
    const program = {
      id: 'variants',
      schedule: {
        rotation: {
          dayOfWeek: 1,
          salleVariants: {
            semaineA: { exercises: [{ id: OCC, series: '4×5' }] },
            semaineB: { exercises: [{ id: OCC, series: '5×5' }] }
          }
        }
      }
    };
    expect(findProgramTargetsForOccurrence(program, OCC).map((target) => target.variant)).toEqual([
      'semaineA',
      'semaineB'
    ]);
  });

  it('ne confond pas deux occurrences du même mouvement dans un slot', () => {
    const program = {
      id: 'duplicates',
      schedule: {
        libre: {
          exercises: [
            { id: 'pullup_primary', movementId: 'pullup', series: '4×5' },
            { id: 'pullup_backoff', movementId: 'pullup', series: '3×8' }
          ]
        }
      }
    };
    expect(findProgramTargetsForOccurrence(program, 'pullup_primary')).toHaveLength(1);
    expect(findProgramTargetsForOccurrence(program, 'pullup_backoff')[0].prescriptionSeries).toBe('3×8');
  });

  it('évalue deux slots arbitraires via dayOfWeek explicite', () => {
    const program = {
      id: 'arbitrary',
      schedule: {
        alpha: { dayOfWeek: 1, exercises: [{ id: OCC, series: '4×5' }] },
        omega: { dayOfWeek: 5, exercises: [{ id: OCC, series: '4×5' }] }
      }
    };
    const data = workoutRows(OCC, [
      { date: '2026-10-05', sets: makeUniformSets(5, 5), slotId: buildSlotId('alpha', 'main') },
      { date: '2026-10-09', sets: makeUniformSets(5, 5), slotId: buildSlotId('omega', 'main') },
      { date: '2026-10-12', sets: makeUniformSets(5, 5), slotId: buildSlotId('alpha', 'main') },
      { date: '2026-10-16', sets: makeUniformSets(5, 5), slotId: buildSlotId('omega', 'main') }
    ]);
    expect(collectEvidenceForOccurrence({ workoutData: data, exerciseOccurrenceId: OCC })).toHaveLength(4);
    const result = evaluateApeForOccurrence({ program, workoutData: data, exerciseOccurrenceId: OCC });
    expect(result.groups[0].reactive.maturity).toBe(APE_MATURITY.CONSOLIDATED);
    expect(result.groups[0].reactive.targets).toHaveLength(2);
  });
});

describe('Arbitrage commun et impact cumulatif', () => {
  const reactiveDecision = {
    kind: 'reactive',
    intervention: APE_INTERVENTION.REVISION_PRUDENT,
    proposeRevision: true,
    proposeReview: false
  };
  const anticipativeDecision = {
    kind: 'anticipative',
    intervention: APE_INTERVENTION.TRIAL_OPTIONAL,
    proposeTrial: true,
    proposeRevision: false
  };

  it('applique strictement verrou → réactif → essai en cours → anticipatif → observer', () => {
    expect(arbitrateApeDecision({ locked: true, reactive: reactiveDecision }).action).toBe('locked');
    expect(arbitrateApeDecision({ reactive: reactiveDecision, anticipative: anticipativeDecision }).action).toBe('reactive_revision');
    expect(arbitrateApeDecision({ trialInProgress: { status: 'active' }, anticipative: anticipativeDecision }).action).toBe('trial_in_progress');
    expect(arbitrateApeDecision({ anticipative: anticipativeDecision }).action).toBe('anticipative_trial');
    expect(arbitrateApeDecision({}).action).toBe('observe');
  });

  it('ne publie jamais deux actions contradictoires', () => {
    const decision = arbitrateApeDecision({
      reactive: reactiveDecision,
      trialInProgress: true,
      anticipative: anticipativeDecision
    });
    expect([decision.proposeRevision, decision.proposeReview, decision.proposeTrial].filter(Boolean)).toHaveLength(1);
  });

  it('cumule reps/séries/durée séparément par exercice, séance et cycle', () => {
    const impact = calculateApeImpact([
      {
        exerciseOccurrenceId: 'pull',
        slotId: 's1',
        beforeSignature: signatureFromPrescriptionSeries('4×5'),
        afterSignature: signatureFromPrescriptionSeries('5×5')
      },
      {
        exerciseOccurrenceId: 'hold',
        slotId: 's1',
        sessionsPerCycle: 2,
        beforeSignature: { volumeMode: 'duration', sets: 3, durationSeconds: 90 },
        afterSignature: { volumeMode: 'duration', sets: 3, durationSeconds: 120 }
      }
    ]);
    expect(impact.dimensions.reps.delta).toBe(5);
    expect(impact.dimensions.sets.delta).toBe(1);
    expect(impact.dimensions.durationSeconds.delta).toBe(60);
    expect(impact.byExercise.pull.reps.delta).toBe(5);
    expect(impact.bySession.s1.durationSeconds.delta).toBe(60);
    expect(impact.physiologyClaimed).toBe(false);
  });
});
