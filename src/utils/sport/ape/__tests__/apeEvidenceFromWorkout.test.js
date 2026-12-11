import { describe, expect, it } from 'vitest';
import { applyExerciseSetLog } from '../../../exerciseSetLogUtils.js';
import { convertToStableNumericId } from '../../../workoutExerciseIdResolve.js';
import {
  APE_MATURITY,
  collectEvidenceForOccurrence,
  evaluateApeForOccurrence,
  findProgramTargetsForOccurrence,
  makeUniformSets
} from '../index.js';

const OCC = 'ex_pullups_ape';

function programLundiVendredi() {
  return {
    id: 'prog_ape_1',
    schedule: {
      lundi: {
        active: true,
        exercises: [{ id: OCC, name: 'Tractions pronation', series: '4×5' }]
      },
      vendredi: {
        active: true,
        exercises: [{ id: OCC, name: 'Tractions pronation', series: '4×5' }]
      }
    }
  };
}

function checkedSetLog(data, dateStr, sets) {
  const numericId = convertToStableNumericId(OCC);
  const key = `${dateStr}_${numericId}`;
  let next = {
    ...data,
    checkedExercises: { ...(data.checkedExercises || {}), [key]: true }
  };
  next = applyExerciseSetLog(
    next,
    key,
    sets.map((reps) => ({ reps, weight: null })),
    { inferenceMeta: { method: 'manual', confidence: 1, setCount: sets.length } }
  );
  return next;
}

describe('APE evidence from workoutData', () => {
  it('trouve les cibles lundi + vendredi', () => {
    const targets = findProgramTargetsForOccurrence(programLundiVendredi(), OCC);
    expect(targets).toHaveLength(2);
    expect(targets.map((t) => t.dayKey).sort()).toEqual(['lundi', 'vendredi']);
  });

  it('collecte des preuves structurées cochées uniquement', () => {
    let data = { checkedExercises: {}, reps: {}, exerciseSetLogs: {} };
    data = checkedSetLog(data, '2026-11-02', makeUniformSets(5, 5)); // lundi
    data = checkedSetLog(data, '2026-11-09', makeUniformSets(5, 5)); // lundi

    const rows = collectEvidenceForOccurrence({
      workoutData: data,
      exerciseOccurrenceId: OCC,
      bodyweightKnown: true
    });
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.signature.kind === 'uniform_reps')).toBe(true);
    expect(rows.every((r) => r.confirmed)).toBe(true);
  });

  it('parcours 4×5 → 5×5 consolidé sur deux slots (données synthétiques)', () => {
    let data = { checkedExercises: {}, reps: {}, exerciseSetLogs: {} };
    // lundi/vendredi réels en calendrier local
    data = checkedSetLog(data, '2026-10-05', makeUniformSets(5, 5)); // lun
    data = checkedSetLog(data, '2026-10-09', makeUniformSets(5, 5)); // ven
    data = checkedSetLog(data, '2026-10-12', makeUniformSets(5, 5)); // lun
    data = checkedSetLog(data, '2026-10-16', makeUniformSets(5, 5)); // ven

    const result = evaluateApeForOccurrence({
      program: programLundiVendredi(),
      workoutData: data,
      exerciseOccurrenceId: OCC,
      bodyweightKnown: true
    });

    expect(result.ok).toBe(true);
    expect(result.groups).toHaveLength(1);
    const reactive = result.groups[0].reactive;
    expect(reactive.maturity).toBe(APE_MATURITY.CONSOLIDATED);
    expect(reactive.proposeRevision).toBe(true);
    expect(reactive.targets).toHaveLength(2);
    expect(reactive.candidateSignature.display).toBe('5×5');
  });

  it('une seule preuve → pas de révision', () => {
    let data = { checkedExercises: {}, reps: {}, exerciseSetLogs: {} };
    data = checkedSetLog(data, '2026-11-02', makeUniformSets(5, 5));

    const result = evaluateApeForOccurrence({
      program: programLundiVendredi(),
      workoutData: data,
      exerciseOccurrenceId: OCC
    });
    expect(result.groups[0].reactive.proposeRevision).toBe(false);
  });
});
