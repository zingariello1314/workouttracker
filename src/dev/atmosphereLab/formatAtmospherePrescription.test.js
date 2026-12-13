import { describe, expect, it } from 'vitest';
import {
  formatAtmospherePrescriptionLine,
  parseSeriesToTypedSets
} from './formatAtmospherePrescription.js';

describe('formatAtmospherePrescription SPORT-LAYOUT-05', () => {
  it('Wall sit 4×1 min → 4 × 1 min (pas 4 × 1)', () => {
    const sets = parseSeriesToTypedSets('4×1 min');
    expect(sets).toHaveLength(4);
    expect(sets[0]).toMatchObject({ reps: 1, unit: 'min' });
    expect(
      formatAtmospherePrescriptionLine({
        name: 'Wall sit',
        variant: '4×1 min',
        sets
      })
    ).toMatch(/4\s*×\s*1\s*min/i);
  });

  it('isométrie secondes', () => {
    const sets = parseSeriesToTypedSets('4×30 sec');
    expect(sets[0]).toMatchObject({ reps: 30, unit: 'sec' });
    expect(
      formatAtmospherePrescriptionLine({
        name: 'Planche',
        variant: '4×30 sec',
        sets
      })
    ).toMatch(/30/);
  });

  it('reps classiques', () => {
    const sets = parseSeriesToTypedSets('4×12');
    expect(sets).toHaveLength(4);
    expect(sets[0].reps).toBe(12);
    expect(sets[0].unit).toBe('');
    expect(
      formatAtmospherePrescriptionLine({
        name: 'Développé',
        variant: '4×12',
        sets
      })
    ).toMatch(/4\s*×\s*12/);
  });
});
