import { describe, expect, it } from 'vitest';
import {
  buildIsoWeekStrip,
  formatIsoWeekRangeLabel,
  formatWeekNavLabel,
  startOfIsoWeek,
  endOfIsoWeek
} from '../todayWeekNav';
import { getDateStr } from '../../dateUtils';

describe('todayWeekNav — calendrier ISO local', () => {
  it('jeudi 10 déc. 2026 → semaine lun 7 – dim 13 (pas 8–14)', () => {
    const thu = new Date(2026, 11, 10, 12, 0, 0, 0);
    const mon = startOfIsoWeek(thu);
    const sun = endOfIsoWeek(thu);
    expect(getDateStr(mon)).toBe('2026-12-07');
    expect(getDateStr(sun)).toBe('2026-12-13');
    expect(formatIsoWeekRangeLabel(mon, sun, { referenceYear: 2026 })).toBe('7–13 déc.');
  });

  it('S50 2025 (8–14 déc.) affiche l’année si ancre 2026', () => {
    const mon2025 = startOfIsoWeek(new Date(2025, 11, 10, 12, 0, 0, 0));
    expect(getDateStr(mon2025)).toBe('2025-12-08');
    const label = formatIsoWeekRangeLabel(mon2025, endOfIsoWeek(mon2025), {
      referenceYear: 2026
    });
    expect(label).toMatch(/8–14 déc\. 2025/);
  });

  it('bandeau : semaines passées à gauche, courante, futures à droite', () => {
    const anchor = new Date(2026, 11, 10, 12, 0, 0, 0);
    const strip = buildIsoWeekStrip({
      anchorMonday: anchor,
      weeksBack: 2,
      weeksForward: 3,
      referenceYear: 2026
    });
    expect(strip).toHaveLength(6); // 2 back + current + 3 forward
    const live = strip.find((w) => w.isLive);
    expect(live.key).toBe('2026-12-07');
    expect(live.range).toBe('7–13 déc.');
    expect(strip.filter((w) => w.key < live.key)).toHaveLength(2);
    expect(strip.filter((w) => w.isFuture)).toHaveLength(3);
    const liveIdx = strip.findIndex((w) => w.isLive);
    expect(liveIdx).toBe(2);
  });

  it('formatWeekNavLabel aligné sur le lundi ISO', () => {
    const meta = formatWeekNavLabel(new Date(2026, 11, 10, 15, 30, 0, 0));
    expect(meta.mondayYmd).toBe('2026-12-07');
    expect(meta.sundayYmd).toBe('2026-12-13');
    expect(meta.label).toMatch(/S50/);
    expect(meta.label).toMatch(/7–13 déc/);
  });

  it('semaine 53 de 2026 : lun 28 déc. 2026 – dim 3 janv. 2027', () => {
    const mon = startOfIsoWeek(new Date(2026, 11, 28, 12, 0, 0, 0));
    const sun = endOfIsoWeek(mon);
    expect(getDateStr(mon)).toBe('2026-12-28');
    expect(getDateStr(sun)).toBe('2027-01-03');
    const label = formatIsoWeekRangeLabel(mon, sun, { referenceYear: 2026 });
    expect(label).toMatch(/28/);
    expect(label).toMatch(/2027|janv/);
  });

  it('cause isolée 8–14 : S50 2025 ≠ S50 2026 (pas un off-by-one local)', () => {
    const mon2025 = startOfIsoWeek(new Date(2025, 11, 10, 12, 0, 0, 0));
    const mon2026 = startOfIsoWeek(new Date(2026, 11, 10, 12, 0, 0, 0));
    expect(getDateStr(mon2025)).toBe('2025-12-08');
    expect(getDateStr(mon2026)).toBe('2026-12-07');
    expect(getDateStr(mon2025)).not.toBe(getDateStr(mon2026));
  });
});
