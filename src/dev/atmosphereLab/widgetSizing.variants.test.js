import { describe, expect, it } from 'vitest';
import { getSizingContract, resolveAdaptiveLayout, VARIANT_SIZING } from './widgetSizing.js';

describe('widgetSizing variants (§20)', () => {
  it('expose des contrats par variante clés', () => {
    expect(VARIANT_SIZING['player:cover']).toBeTruthy();
    expect(VARIANT_SIZING['lyrics:monumental']).toBeTruthy();
    expect(VARIANT_SIZING['clock:vertical']).toBeTruthy();
    expect(VARIANT_SIZING['sessionToday:extended']).toBeTruthy();
    expect(VARIANT_SIZING['unlockButton:U10'].minHeightPx).toBe(44);
  });

  it('fusionne type + variante', () => {
    const c = getSizingContract('player', 'cover');
    expect(c.resizePolicy).toBeTruthy();
    expect(c.essentialContent).toContain('controls');
  });

  it('résout densités sans scale-whole-widget', () => {
    const compact = resolveAdaptiveLayout('sessionToday', 'compact', { w: 160, h: 120 });
    expect(compact.density).toBe('compact');
    expect(compact.forbidden).toContain('scale-whole-widget');
    const legacy = resolveAdaptiveLayout('unlockButton', 'U10', { w: 220, h: 56 });
    expect(legacy.layout).toBe('legacy-intrinsic');
  });
});
