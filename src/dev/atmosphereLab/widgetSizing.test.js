import { describe, expect, it } from 'vitest';
import { clockTypoFromBox, dateTypoFromBox, getSizingContract, WIDGET_SIZING } from './widgetSizing';
import { migrateClockDateSplit, defaultItem } from './sceneSchema';

describe('widgetSizing A3', () => {
  it('exposes contracts for clock/date/lyrics/player', () => {
    expect(getSizingContract('clock').resizePolicy).toBe('typo-fill');
    expect(getSizingContract('date').contentFillsBox).toBe(true);
    expect(WIDGET_SIZING.lyrics.resizePolicy).toBe('text-fit');
    expect(WIDGET_SIZING.player.resizePolicy).toBe('responsive-layout');
  });

  it('grows clock typo with box height', () => {
    const small = clockTypoFromBox(200, 80, { model: 'monumental' });
    const tall = clockTypoFromBox(200, 240, { model: 'monumental' });
    expect(tall.fontPx).toBeGreaterThan(small.fontPx);
  });

  it('vertical model uses stacked height', () => {
    const v = clockTypoFromBox(120, 280, { model: 'vertical' });
    expect(v.fontPx).toBeGreaterThan(40);
    expect(v.scaleY).toBeGreaterThan(0.5);
  });

  it('date typo scales with box', () => {
    expect(dateTypoFromBox(400, 60).fontPx).toBeGreaterThan(dateTypoFromBox(120, 24).fontPx);
  });
});

describe('migrateClockDateSplit', () => {
  it('splits embedded date idempotently', () => {
    const scene = {
      id: 's1',
      items: [
        defaultItem('clock', {
          id: 'clock',
          props: { model: 'monumental', fontPx: 100 }
        })
      ]
    };
    const once = migrateClockDateSplit(scene);
    expect(once.items.some((i) => i.type === 'date')).toBe(true);
    expect(once.items.find((i) => i.type === 'clock').props.showDate).toBe(false);
    const twice = migrateClockDateSplit(once);
    expect(twice.items.filter((i) => i.type === 'date')).toHaveLength(1);
  });

  it('does not duplicate when date already present', () => {
    const scene = {
      id: 's2',
      items: [
        defaultItem('clock', { id: 'clock', props: { showDate: false } }),
        defaultItem('date', { id: 'date' })
      ]
    };
    const next = migrateClockDateSplit(scene);
    expect(next.items.filter((i) => i.type === 'date')).toHaveLength(1);
  });
});
