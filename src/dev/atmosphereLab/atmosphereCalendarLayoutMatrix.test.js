import { describe, expect, it } from 'vitest';
import {
  CAL_MIN_READABLE_CELL,
  compositionIntrinsicSize,
  resolveCalendarComposition,
  resolveCalendarLayout
} from './calendarLayoutEngine.js';

describe('calendar layout matrix R020', () => {
  const cases = [
    { name: '1 mois compact', monthCount: 1, width: 280, height: 160 },
    { name: '1 mois détaillé', monthCount: 1, width: 400, height: 480 },
    { name: '2 mois horizontal', monthCount: 2, width: 560, height: 320 },
    { name: '2 mois vertical', monthCount: 2, width: 300, height: 520 },
    { name: '3 mois horizontal', monthCount: 3, width: 640, height: 300 },
    { name: '3 mois intermédiaire', monthCount: 3, width: 400, height: 360 },
    { name: '3 mois vertical', monthCount: 3, width: 280, height: 700 },
    { name: 'preuve R016', monthCount: 3, width: 562, height: 356 },
    { name: 'contre-exemple R018 immersive', monthCount: 3, width: 424, height: 390 }
  ];

  for (const c of cases) {
    it(`${c.name} → cell ≥ ${CAL_MIN_READABLE_CELL}, pistes intrinsèques`, () => {
      const r = resolveCalendarComposition({
        ...c,
        weekRowsByMonth: c.monthCount === 3 ? [6, 5, 6] : undefined
      });
      expect(r.cellPx).toBeGreaterThanOrEqual(CAL_MIN_READABLE_CELL);
      expect(r.cellPx).toBeLessThanOrEqual(40);
      expect(r.monthCount).toBe(c.monthCount);
      expect(r.layout).toBeTruthy();
      expect(r.gridTemplateRows).toBeTruthy();
      expect(r.hasUnintendedOverlapRisk).toBe(false);
      expect(r.markerMode).not.toBe('none');
      expect(r.candidates.length).toBeGreaterThan(0);
    });
  }

  it('R018 424×390 : composition intrinsèque ≥ cellules, scroll si besoin', () => {
    const r = resolveCalendarComposition({
      monthCount: 3,
      width: 424,
      height: 390,
      weekRowsByMonth: [6, 5, 6],
      preferLayout: 'two-plus-one',
      layoutMode: 'manual'
    });
    expect(r.cellPx).toBeGreaterThanOrEqual(CAL_MIN_READABLE_CELL);
    expect(r.manualLayoutHonored).toBe(true);
    expect(r.layout).toBe('two-plus-one');
    expect(r.contentH).toBeGreaterThan(0);
    // Pistes = hauteurs mois, pas fractions écrasées
    expect(r.gridTemplateRows).toMatch(/minmax\(\d+px/);
    // CAL-24 : readable alias ≠ preuve visuelle
    expect(r.meetsDeclaredCellMinimum).toBe(true);
    if (!r.fitsWithoutScroll) {
      expect(r.requiresVerticalScroll || r.requiresHorizontalScroll).toBe(true);
      expect(r.studioHint).toBeTruthy();
      expect(r.warning).toBeNull();
    }
  });

  it('CAL-22 : contentH respecte cellPx forcé + weeks', () => {
    const intrinsic = compositionIntrinsicSize({
      layoutId: 'two-plus-one',
      monthCount: 3,
      cellPx: 22,
      weekRowsByMonth: [6, 6, 6],
      density: 'standard',
      headerMode: 'standard'
    });
    // 36 + 6*22 + 5*2 = 178 par mois ; row1 + gap + row2 ≈ 178+10+178
    expect(intrinsic.contentH).toBeGreaterThanOrEqual(178 + 10 + 178 - 20);
    expect(intrinsic.gridTemplateRows).toMatch(/minmax\(1\d\dpx/);
  });

  it('espace trop petit → scroll + studioHint (pas warning immersif)', () => {
    const r = resolveCalendarComposition({ monthCount: 3, width: 200, height: 180 });
    expect(r.cellPx).toBeGreaterThanOrEqual(CAL_MIN_READABLE_CELL);
    expect(r.needsScroll).toBe(true);
    expect(r.studioHint).toBeTruthy();
    expect(r.warning).toBeNull();
  });

  it('CAL-26 : préférence manuelle honorée même si score auto différent', () => {
    const auto = resolveCalendarComposition({
      monthCount: 3,
      width: 640,
      height: 300,
      layoutMode: 'auto'
    });
    const manual = resolveCalendarComposition({
      monthCount: 3,
      width: 640,
      height: 300,
      layoutMode: 'manual',
      preferLayout: 'stack'
    });
    expect(manual.layout).toBe('stack');
    expect(manual.manualLayoutHonored).toBe(true);
    expect(auto.layout).toBeTruthy();
  });

  it('compat resolveCalendarLayout', () => {
    const r = resolveCalendarLayout({ monthCount: 3, width: 424, height: 390 });
    expect(r.cellPx).toBeGreaterThanOrEqual(CAL_MIN_READABLE_CELL);
    expect(r.gridTemplateRows).toBeTruthy();
  });

  it('CAL-29 : 4/6/8 mois — pas de suppression silencieuse', () => {
    for (const n of [4, 6, 8]) {
      const r = resolveCalendarComposition({
        monthCount: n,
        width: 720,
        height: 520,
        weekRowsByMonth: Array.from({ length: n }, () => 5)
      });
      expect(r.monthCount).toBe(n);
      expect(r.cellPx).toBeGreaterThanOrEqual(CAL_MIN_READABLE_CELL);
      expect(r.markerMode).not.toBe('none');
      expect(r.gridTemplateRows).toMatch(/minmax/);
      expect(r.hasUnintendedOverlapRisk).toBe(false);
    }
  });
});
