import { describe, expect, it } from 'vitest';
import { resolveLyricsFitPolicy } from './textFit';

describe('LYR-TYPO resolveLyricsFitPolicy stable scale', () => {
  const box = { boxW: 420, boxH: 180, minPx: 14, maxPx: 52, fixedPx: 28 };

  it('short phrase does not inflate above base', () => {
    const short = resolveLyricsFitPolicy({
      ...box,
      activeText: 'Oi',
      secondaryTexts: ['prev', 'next'],
      mode: 'auto'
    });
    expect(short.basePx).toBe(28);
    expect(short.activePx).toBeLessThanOrEqual(short.basePx);
    expect(short.activePx).toBe(short.basePx);
  });

  it('long phrase shrinks at most ~15% and stays near base', () => {
    const long = resolveLyricsFitPolicy({
      ...box,
      activeText:
        'Une très longue phrase qui devrait wrapping naturellement sans devenir microscopique ni osciller',
      secondaryTexts: ['a', 'b'],
      mode: 'auto'
    });
    expect(long.basePx).toBe(28);
    expect(long.activePx).toBeGreaterThanOrEqual(Math.round(28 * 0.85) - 1);
    expect(long.activePx).toBeLessThanOrEqual(28);
  });

  it('short and long share same base — hierarchy stable', () => {
    const a = resolveLyricsFitPolicy({ ...box, activeText: 'Hey', mode: 'auto' });
    const b = resolveLyricsFitPolicy({
      ...box,
      activeText: 'Phrase moyenne pour comparer la stabilité typographique',
      mode: 'auto'
    });
    expect(a.basePx).toBe(b.basePx);
    expect(Math.abs(a.secondaryPx - b.secondaryPx)).toBe(0);
  });

  it('fixed mode ignores phrase length', () => {
    const a = resolveLyricsFitPolicy({ ...box, activeText: 'A', mode: 'fixed', fixedPx: 22 });
    const b = resolveLyricsFitPolicy({
      ...box,
      activeText: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
      mode: 'fixed',
      fixedPx: 22
    });
    expect(a.activePx).toBe(22);
    expect(b.activePx).toBe(22);
  });
});
