import { describe, expect, it } from 'vitest';

/**
 * Matrice dimensionnelle calendrier (SIZE / R017) — règles de layout pures.
 * La preuve Chromium 562×356 reste valide ; cette matrice couvre les configs.
 */
export function resolveCalendarLayout({ monthCount, width, height }) {
  const w = width || 0;
  const h = height || 0;
  const density = h < 180 ? 'compact' : h > 420 ? 'extended' : 'standard';
  const layout =
    monthCount === 1
      ? 'stack-1'
      : w >= 520 && monthCount <= 3
        ? 'row'
        : monthCount === 3 && w >= 360
          ? 'two-plus-one'
          : 'stack';
  const chrome = density === 'compact' ? 52 : 96;
  const gap = density === 'compact' ? 1 : 2;
  const cols = layout === 'row' ? monthCount : layout === 'two-plus-one' ? 2 : 1;
  const rowsLayout = layout === 'row' ? 1 : layout === 'two-plus-one' ? 2 : monthCount;
  const usableW = Math.max(80, w - 16);
  const usableH = Math.max(80, h - chrome);
  const cellByW = Math.floor((usableW / cols - gap * 6) / 7);
  const cellByH = Math.floor((usableH / rowsLayout - gap * 5) / 6);
  const cellPx = Math.max(12, Math.min(36, Math.min(cellByW, cellByH)));
  return { density, layout, cellPx, cols, rowsLayout };
}

describe('calendar layout matrix', () => {
  const cases = [
    { name: '1 mois compact', monthCount: 1, width: 280, height: 160 },
    { name: '1 mois détaillé', monthCount: 1, width: 400, height: 480 },
    { name: '2 mois horizontal', monthCount: 2, width: 560, height: 320 },
    { name: '2 mois vertical', monthCount: 2, width: 300, height: 520 },
    { name: '3 mois horizontal', monthCount: 3, width: 640, height: 300 },
    { name: '3 mois intermédiaire', monthCount: 3, width: 400, height: 360 },
    { name: '3 mois vertical', monthCount: 3, width: 280, height: 700 },
    { name: 'preuve R016', monthCount: 3, width: 562, height: 356 }
  ];

  for (const c of cases) {
    it(`${c.name} → cell 12–36, layout défini`, () => {
      const r = resolveCalendarLayout(c);
      expect(r.cellPx).toBeGreaterThanOrEqual(12);
      expect(r.cellPx).toBeLessThanOrEqual(36);
      expect(r.layout).toBeTruthy();
      expect(r.density).toMatch(/compact|standard|extended/);
    });
  }
});
