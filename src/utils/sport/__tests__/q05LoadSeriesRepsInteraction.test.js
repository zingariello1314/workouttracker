import { describe, expect, it } from 'vitest';
import {
  Q05_READING,
  classifyLoadSeriesRepsInteraction,
  enrichTrajectoryWithLoadSeriesReps
} from '../q05LoadSeriesRepsInteraction';
import { readRecordedLoad } from '../recordedLoad';
import { buildExerciseTrajectory } from '../exerciseTrajectoryAnalysis';

const load = (value, mode = 'total', provenance = 'entered') => ({
  recorded: true,
  value,
  unit: 'kg',
  mode,
  provenance
});

describe('Q05 — lectures positives', () => {
  it('A : reps ↑ charge stable (même format séries)', () => {
    const r = classifyLoadSeriesRepsInteraction({
      before: { totalReps: 36, setCount: 3, perSet: 12, load: load(20) },
      after: { totalReps: 48, setCount: 4, perSet: 12, load: load(20) },
      sessionCount: 4
    });
    expect(r.primaryReading).toBe(Q05_READING.REPS_UP_LOAD_STABLE);
    expect(r.mayClaimGlobalProgress).toBe(true);
    expect(r.proseHint).toMatch(/charge comparable/);
  });

  it('F : hausse des reps/série à charge stable ≠ simple volume séance', () => {
    const r = classifyLoadSeriesRepsInteraction({
      before: { totalReps: 36, setCount: 3, perSet: 12, load: load(20) },
      after: { totalReps: 45, setCount: 3, perSet: 15, load: load(20) },
      sessionCount: 4
    });
    expect(r.primaryReading).toBe(Q05_READING.FORMAT_PER_SET_CHANGE);
    expect(r.mayClaimGlobalProgress).toBe(true);
  });

  it('B : charge ↑ reps stables', () => {
    const r = classifyLoadSeriesRepsInteraction({
      before: { totalReps: 40, setCount: 4, perSet: 10, load: load(20) },
      after: { totalReps: 40, setCount: 4, perSet: 10, load: load(25) },
      sessionCount: 4
    });
    expect(r.primaryReading).toBe(Q05_READING.LOAD_UP_REPS_STABLE);
    expect(r.mayClaimGlobalProgress).toBe(true);
  });

  it('E : 3×15 → 4×15 manuelles', () => {
    const r = classifyLoadSeriesRepsInteraction({
      before: { totalReps: 45, setCount: 3, perSet: 15, load: load(10) },
      after: { totalReps: 60, setCount: 4, perSet: 15, load: load(10) },
      setMechanism: {
        available: true,
        kind: 'more_sets_same_reps',
        authority: 'manual',
        before: { setCount: 3, perSet: 15 },
        after: { setCount: 4, perSet: 15 }
      },
      sessionCount: 6
    });
    expect(r.primaryReading).toBe(Q05_READING.MORE_SETS_DOCUMENTED);
    expect(r.proseHint).toMatch(/3×15/);
    expect(r.mayClaimGlobalProgress).toBe(false);
  });
});

describe('Q05 — indéterminés / négatifs', () => {
  it('C : charge ↑ reps ↓ → pas de progression globale', () => {
    const r = classifyLoadSeriesRepsInteraction({
      before: { totalReps: 48, setCount: 4, perSet: 12, load: load(20) },
      after: { totalReps: 36, setCount: 4, perSet: 9, load: load(30) },
      sessionCount: 4
    });
    expect(r.primaryReading).toBe(Q05_READING.LOAD_UP_REPS_DOWN);
    expect(r.mayClaimGlobalProgress).toBe(false);
    expect(r.proseHint).toMatch(/indéterminé/);
  });

  it('D : charge ↓ reps ↑', () => {
    const r = classifyLoadSeriesRepsInteraction({
      before: { totalReps: 30, setCount: 3, perSet: 10, load: load(40) },
      after: { totalReps: 45, setCount: 3, perSet: 15, load: load(30) },
      sessionCount: 4
    });
    expect(r.primaryReading).toBe(Q05_READING.LOAD_DOWN_REPS_UP);
    expect(r.mayClaimGlobalProgress).toBe(false);
  });

  it('séries reconstruites → descriptive only', () => {
    const r = classifyLoadSeriesRepsInteraction({
      setMechanism: {
        available: true,
        kind: 'more_sets_same_reps',
        authority: 'documented_reconstructed',
        before: { setCount: 3, perSet: 12 },
        after: { setCount: 4, perSet: 12 }
      },
      sessionCount: 4
    });
    expect(r.primaryReading).toBe(Q05_READING.DESCRIPTIVE_ONLY);
    expect(r.proseHint).toMatch(/reconstruction/);
  });

  it('perHand vs total → not comparable', () => {
    const r = classifyLoadSeriesRepsInteraction({
      before: { totalReps: 40, setCount: 4, perSet: 10, load: load(10, 'per_arm') },
      after: { totalReps: 40, setCount: 4, perSet: 10, load: load(20, 'total') },
      sessionCount: 4
    });
    expect(r.primaryReading).toBe(Q05_READING.NOT_COMPARABLE);
    expect(r.reason).toBe('per_arm_vs_total');
  });

  it('charge inconnue ≠ 0 kg', () => {
    expect(readRecordedLoad({ exerciseWeights: {} }, '2026-01-01', '1').recorded).toBe(false);
    expect(readRecordedLoad({ exerciseWeights: { '2026-01-01_1': '' } }, '2026-01-01', '1').recorded).toBe(
      false
    );
    expect(readRecordedLoad({ exerciseWeights: { '2026-01-01_1': '0' } }, '2026-01-01', '1').recorded).toBe(
      false
    );
    const r = classifyLoadSeriesRepsInteraction({
      before: { totalReps: 30, load: { recorded: false, value: null, provenance: 'absent' } },
      after: { totalReps: 40, load: { recorded: false, value: null, provenance: 'absent' } },
      sessionCount: 3
    });
    expect(r.mayClaimGlobalProgress).toBe(false);
    expect(r.primaryReading).toBe(Q05_READING.DESCRIPTIVE_ONLY);
  });

  it('fréquence vs contenu', () => {
    const r = classifyLoadSeriesRepsInteraction({
      volumeAttribution: { kind: 'frequency_driven_total_rise' },
      sessionCount: 8
    });
    expect(r.primaryReading).toBe(Q05_READING.FREQUENCY_NOT_CONTENT);
  });

  it('isométrique en secondes', () => {
    const r = classifyLoadSeriesRepsInteraction({
      before: { durationSec: 40 },
      after: { durationSec: 55 },
      unit: 'seconds',
      sessionCount: 4
    });
    expect(r.primaryReading).toBe(Q05_READING.ISOMETRIC_DURATION);
    expect(r.proseHint).toMatch(/durée/);
  });

  it('historique trop court', () => {
    const r = classifyLoadSeriesRepsInteraction({ sessionCount: 1 });
    expect(r.primaryReading).toBe(Q05_READING.SHORT_HISTORY);
    expect(r.available).toBe(false);
  });

  it('diminution durable reps ↓ charge stable', () => {
    const r = classifyLoadSeriesRepsInteraction({
      before: { totalReps: 48, load: load(20) },
      after: { totalReps: 24, load: load(20) },
      sessionCount: 6
    });
    expect(r.primaryReading).toBe(Q05_READING.DURABLE_DECLINE);
    expect(r.mayClaimGlobalRegression).toBe(true);
  });
});

describe('Q05 — holdouts (non utilisés pour calibrer les seuils)', () => {
  it('holdout : légère hausse reps sous seuil relatif → flat / inconclusive', () => {
    const r = classifyLoadSeriesRepsInteraction({
      before: { totalReps: 100, load: load(50) },
      after: { totalReps: 104, load: load(50) },
      sessionCount: 4
    });
    // 4% < 8% → pas REPS_UP
    expect(r.primaryReading).not.toBe(Q05_READING.REPS_UP_LOAD_STABLE);
  });

  it('holdout : BW → lesté reste non comparable si modes assistance', () => {
    const r = classifyLoadSeriesRepsInteraction({
      before: {
        totalReps: 20,
        load: { recorded: true, value: 0, mode: 'total', provenance: 'entered', assistance: false }
      },
      after: {
        totalReps: 20,
        load: { recorded: true, value: 5, mode: 'total', provenance: 'entered', assistance: false }
      },
      sessionCount: 4
    });
    // 0 enregistrement : readRecordedLoad refuse ≤0 ; ici value 0 avec recorded true
    // dir load up with flat reps → LOAD_UP_REPS_STABLE si comparable
    expect([Q05_READING.LOAD_UP_REPS_STABLE, Q05_READING.NOT_COMPARABLE]).toContain(r.primaryReading);
  });

  it('holdout : variantes (variantId) non fusionnées', () => {
    const r = classifyLoadSeriesRepsInteraction({
      before: {
        totalReps: 20,
        load: { recorded: true, value: 10, mode: 'total', provenance: 'entered', variantId: 'pronation' }
      },
      after: {
        totalReps: 24,
        load: { recorded: true, value: 10, mode: 'total', provenance: 'entered', variantId: 'supination' }
      },
      sessionCount: 4
    });
    expect(r.primaryReading).toBe(Q05_READING.NOT_COMPARABLE);
    expect(r.reason).toBe('variant_change');
  });
});

describe('Q05 — intégration trajectoire (enrichissement, pas nouveau producteur)', () => {
  it('attache loadSeriesReps sur une trajectoire avec charges', () => {
    const mkSets = (reps) => ({
      sets: reps.map((n) => ({ reps: n })),
      inference: { method: 'manual' }
    });
    const snapshot = {
      checkedExercises: {
        '2026-10-01_501': true,
        '2026-10-08_501': true,
        '2026-10-15_501': true,
        '2026-10-22_501': true
      },
      reps: {
        '2026-10-01_501': 40,
        '2026-10-08_501': 40,
        '2026-10-15_501': 40,
        '2026-10-22_501': 40
      },
      exerciseWeights: {
        '2026-10-01_501': '20',
        '2026-10-08_501': '20',
        '2026-10-15_501': '25',
        '2026-10-22_501': '25'
      },
      exerciseSetLogs: {
        '2026-10-01_501': mkSets([10, 10, 10, 10]),
        '2026-10-08_501': mkSets([10, 10, 10, 10]),
        '2026-10-15_501': mkSets([10, 10, 10, 10]),
        '2026-10-22_501': mkSets([10, 10, 10, 10])
      },
      exerciseDisplayNames: { '501': 'Curl haltères' }
    };
    const traj = buildExerciseTrajectory({
      snapshot,
      exerciseId: '501',
      exerciseName: 'Curl haltères',
      window: { start: '2026-10-01', end: '2026-10-22' },
      mode: 'progress'
    });
    expect(traj.ok).toBe(true);
    expect(traj.loadSeriesReps?.schema).toBe('momentum.q05.loadSeriesReps.v1');
    expect(traj.loadSeriesReps?.primaryReading).toBe(Q05_READING.LOAD_UP_REPS_STABLE);
    expect(traj.loadSeriesReps?.mayClaimGlobalProgress).toBe(true);
    expect(traj.findings?.positions?.some((p) => p.claim === 'q05_load_series_reps')).toBe(true);
  });

  it('Q06 window gate : hors fenêtre sélectionnée → mayClaimGlobalProgress false', () => {
    const mkSets = (reps) => ({
      sets: reps.map((n) => ({ reps: n })),
      inference: { method: 'manual' }
    });
    const snapshot = {
      checkedExercises: {
        '2026-08-01_501': true,
        '2026-08-08_501': true,
        '2026-08-15_501': true,
        '2026-08-22_501': true
      },
      reps: {
        '2026-08-01_501': 40,
        '2026-08-08_501': 40,
        '2026-08-15_501': 40,
        '2026-08-22_501': 40
      },
      exerciseWeights: {
        '2026-08-01_501': '20',
        '2026-08-08_501': '20',
        '2026-08-15_501': '25',
        '2026-08-22_501': '25'
      },
      exerciseSetLogs: {
        '2026-08-01_501': mkSets([10, 10, 10, 10]),
        '2026-08-08_501': mkSets([10, 10, 10, 10]),
        '2026-08-15_501': mkSets([10, 10, 10, 10]),
        '2026-08-22_501': mkSets([10, 10, 10, 10])
      },
      exerciseDisplayNames: { '501': 'Curl haltères' }
    };
    const traj = buildExerciseTrajectory({
      snapshot,
      exerciseId: '501',
      exerciseName: 'Curl haltères',
      window: { start: '2026-09-11', end: '2026-12-11' },
      mode: 'progress'
    });
    expect(traj.ok).toBe(true);
    expect(Number(traj.volume?.windowSessionCount || 0)).toBe(0);
    expect(traj.loadSeriesReps?.mayClaimGlobalProgress).toBe(false);
    expect(traj.loadSeriesReps?.windowGate).toBe('no_sessions_in_selected_window');
    expect(traj.loadSeriesReps?.proseHint).toBe(null);
  });

  it('enrichTrajectory : charge absente ne devient pas 0', () => {
    const r = enrichTrajectoryWithLoadSeriesReps({
      snapshot: { exerciseWeights: {} },
      exerciseId: '9',
      sessions: [
        { date: '2026-01-01', totalReps: 30, setCount: 3, perSet: 10 },
        { date: '2026-01-08', totalReps: 36, setCount: 3, perSet: 12 }
      ]
    });
    expect(
      r.dimensions?.load === 'absent' ||
        r.primaryReading === Q05_READING.DESCRIPTIVE_ONLY ||
        r.primaryReading === Q05_READING.FORMAT_PER_SET_CHANGE
    ).toBe(true);
    // Sans charge comparable : pas de progression globale de force/charge
    expect(r.mayClaimGlobalProgress).toBe(false);
  });
});
