import { describe, expect, it } from 'vitest';
import {
  estimateScorebookU,
  resolveAtmosphereSportCell,
  scorebookLevelFromU,
  SCOREBOOK_RAMP_SWATCHES
} from './atmosphereCalendarCells';

describe('atmosphereCalendarCells A3.3', () => {
  it('expose une rampe 1–7 scorebook', () => {
    expect(SCOREBOOK_RAMP_SWATCHES).toHaveLength(7);
    expect(SCOREBOOK_RAMP_SWATCHES[0].n).toBe(1);
    expect(SCOREBOOK_RAMP_SWATCHES[6].n).toBe(7);
  });

  it('mappe u vers niveaux 1–7', () => {
    expect(scorebookLevelFromU(0)).toBe(0);
    expect(scorebookLevelFromU(1 / 7)).toBe(1);
    expect(scorebookLevelFromU(1)).toBe(7);
  });

  it('produit une case intensity pour level>0', () => {
    const cell = resolveAtmosphereSportCell({ level: 3, reps: 120 });
    expect(cell.kind).toBe('intensity');
    expect(cell.rampLevel).toBeGreaterThanOrEqual(1);
    expect(cell.style?.backgroundColor).toBeTruthy();
  });

  it('produit empty pour journée sans signal', () => {
    const cell = resolveAtmosphereSportCell({ level: 0, reps: 0 });
    expect(cell.kind).toBe('empty');
  });

  it('estime u depuis level 0–4', () => {
    expect(estimateScorebookU({ level: 4 })).toBeGreaterThan(estimateScorebookU({ level: 1 }));
  });

  it('conserve les kinds stripe même si la case reste intensity', () => {
    const cell = resolveAtmosphereSportCell({
      level: 3,
      reps: 40,
      stripes: [
        { kind: 'workout' },
        { kind: 'gtg' }
      ]
    });
    expect(cell.kind).toBe('intensity');
    expect(cell.activityKinds).toEqual(['workout', 'gtg']);
  });
});
