import { describe, expect, it } from 'vitest';
import {
  PLAN_PROVENANCE,
  DAY_STATUS,
  SESSION_STATUS
} from '../plannedVsPerformedAssessment.js';
import {
  Q03_SITUATION,
  Q03_CERTAINTY,
  classifyPrescribedRealizedDay,
  evaluateDayPrescribedRealized
} from '../q03PrescribedRealizedContract.js';
import {
  resolvePrimaryWindowSessionPopulation,
  validateSumMeanSampleConsistency
} from '../recapMetricContract.js';

describe('Q03 prescrit × réalisé — situations A–H', () => {
  it('A — séance conforme (plan historique)', () => {
    const out = evaluateDayPrescribedRealized({
      date: '2026-11-04',
      planProvenance: PLAN_PROVENANCE.HISTORICAL,
      dayStatus: DAY_STATUS.CLOSED,
      sessionStatus: SESSION_STATUS.FINISHED,
      planned: [{ id: '101', series: '3x12', plannedReps: 36 }],
      performed: [{ id: '101', reps: 36, setsRecorded: true, setCount: 3 }]
    });
    expect(out.classification.situation).toBe(Q03_SITUATION.A_CONFORMING);
    expect(out.classification.mayAssertCompliance).toBe(true);
  });

  it('B — séance partielle', () => {
    const out = evaluateDayPrescribedRealized({
      date: '2026-11-04',
      planProvenance: PLAN_PROVENANCE.HISTORICAL,
      dayStatus: DAY_STATUS.CLOSED,
      sessionStatus: SESSION_STATUS.FINISHED,
      planned: [
        { id: '101', series: '3x12', plannedReps: 36 },
        { id: '201', series: '3x10', plannedReps: 30 }
      ],
      performed: [{ id: '101', reps: 36, setsRecorded: true, setCount: 3 }]
    });
    expect(out.classification.situation).toBe(Q03_SITUATION.B_PARTIAL);
    expect(out.classification.mayAssertCompliance).toBe(false);
  });

  it('C — prévue non enregistrée (jour ouvert)', () => {
    const out = classifyPrescribedRealizedDay({
      planProvenance: PLAN_PROVENANCE.HISTORICAL,
      dayStatus: DAY_STATUS.OPEN,
      sessionStatus: SESSION_STATUS.PLANNED,
      performedTotal: 0
    });
    expect(out.situation).toBe(Q03_SITUATION.C_PENDING_UNRECORDED);
  });

  it('D — repos programmé', () => {
    const out = classifyPrescribedRealizedDay({
      planProvenance: PLAN_PROVENANCE.HISTORICAL,
      plannedRest: true,
      hasActivity: false
    });
    expect(out.situation).toBe(Q03_SITUATION.D_PROGRAMMED_REST);
    expect(out.mayAssertCompliance).toBe(true);
  });

  it('E — réalisation supérieure / différente (pas auto-progression)', () => {
    const out = evaluateDayPrescribedRealized({
      date: '2026-11-04',
      planProvenance: PLAN_PROVENANCE.HISTORICAL,
      dayStatus: DAY_STATUS.CLOSED,
      sessionStatus: SESSION_STATUS.FINISHED,
      planned: [{ id: '101', series: '3x12', plannedReps: 36 }],
      performed: [
        { id: '101', reps: 48, setsRecorded: true, setCount: 4 },
        { id: '999', reps: 20 }
      ]
    });
    expect(out.classification.situation).toBe(Q03_SITUATION.E_OVERSHOOT_OR_DIFFERENT);
    expect(out.classification.reason).toMatch(/not_auto_progress|differs/);
  });

  it('F — changement de programme', () => {
    const out = classifyPrescribedRealizedDay({
      planProvenance: PLAN_PROVENANCE.HISTORICAL,
      programChanged: true,
      revisionId: 'rev-2'
    });
    expect(out.situation).toBe(Q03_SITUATION.F_PROGRAM_CHANGED);
    expect(out.mayAssertCompliance).toBe(false);
  });

  it('G — prescription historique inconnue / current_only → abstention', () => {
    const unknown = classifyPrescribedRealizedDay({
      planProvenance: PLAN_PROVENANCE.UNKNOWN
    });
    const current = classifyPrescribedRealizedDay({
      planProvenance: PLAN_PROVENANCE.CURRENT_ONLY,
      reason: 'current_program_not_applied_backward'
    });
    expect(unknown.situation).toBe(Q03_SITUATION.G_UNKNOWN_HISTORICAL_PLAN);
    expect(unknown.certainty).toBe(Q03_CERTAINTY.ABSTAIN);
    expect(current.situation).toBe(Q03_SITUATION.G_UNKNOWN_HISTORICAL_PLAN);
    expect(current.mayAssertCompliance).toBe(false);
  });

  it('H — séries ambiguës / reconstruites', () => {
    const out = classifyPrescribedRealizedDay({
      planProvenance: PLAN_PROVENANCE.HISTORICAL,
      matches: [{ status: 'matched', setsTrusted: false, setsAuthority: 'reconstructed' }]
    });
    expect(out.situation).toBe(Q03_SITUATION.H_AMBIGUOUS_SERIES);
    expect(out.evidence.keepTotalAuthority).toBe(true);
  });

  it('homonymes / deux occurrences : conformité par storage id, pas par nom', () => {
    const out = evaluateDayPrescribedRealized({
      date: '2026-11-04',
      planProvenance: PLAN_PROVENANCE.HISTORICAL,
      dayStatus: DAY_STATUS.CLOSED,
      sessionStatus: SESSION_STATUS.FINISHED,
      planned: [{ id: '503', name: 'Dips', series: '4x12', plannedReps: 48 }],
      performed: [
        { id: '103', name: 'Dips', reps: 48 },
        { id: '503', name: 'Dips', reps: 48, setsRecorded: true, setCount: 4 }
      ]
    });
    // 103 est additionnel (autre créneau) ; 503 matche → E (différent/ajout) pas fusion par nom
    expect(out.classification.situation).toBe(Q03_SITUATION.E_OVERSHOOT_OR_DIFFERENT);
    expect(out.assessment.added?.some((a) => a.id === '103')).toBe(true);
  });
});

describe('Q03 réserve Q02 — population fenêtre vs arc (975)', () => {
  it('n’utilise pas 8 dates d’arc comme effectif quand sessionCount=21 et total=975', () => {
    const pop = resolvePrimaryWindowSessionPopulation({
      sessionCount: 21,
      windowTotalReps: 975,
      windowMeanPerSession: 46.4,
      observedValues: [
        { id: 'sessionCount', value: 21 },
        { id: 'windowTotalReps', value: 975 }
      ],
      sessions: [
        '2026-10-02',
        '2026-10-16',
        '2026-10-30',
        '2026-11-06',
        '2026-11-13',
        '2026-11-20',
        '2026-11-27',
        '2026-12-04'
      ].map((date) => ({ date, reps: 48, inSelectedWindow: true }))
    });
    expect(pop.sessionCount).toBe(21);
    expect(pop.truncatedDateList).toBe(true);
    const cons = validateSumMeanSampleConsistency({
      total: 975,
      mean: 46.4,
      sampleSize: pop.sessionCount,
      comparable: pop.comparableForSumMean
    });
    expect(cons.ok).toBe(true);
  });

  it('documente que 975 (6m / ex:503) ≠ 612 (fenêtre obs. parallèle) sans invalider l’un', () => {
    // Preuve brute LIVE_INPUTS : 21 séances → 975 ; obs parallèle 13 → 612 ; arc 8 → 384
    expect(Math.round(975 / 21)).toBe(46);
    expect(Math.round((975 / 21) * 10) / 10).toBe(46.4);
    expect(Math.round(612 / 13 * 10) / 10).toBe(47.1);
    expect(8 * 48).toBe(384);
    expect(975).not.toBe(612);
  });
});
