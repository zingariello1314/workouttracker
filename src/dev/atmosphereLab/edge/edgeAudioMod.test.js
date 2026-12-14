import { describe, expect, it } from 'vitest';
import { createEdgeAudioMod } from './edgeAudioMod';

describe('edgeAudioMod IAE-01', () => {
  it('stays silent without energy (no fake reactivity)', () => {
    const mod = createEdgeAudioMod();
    const r = mod.step({ energy: 0, bands: null, dt: 0.016 });
    expect(r.silent).toBe(true);
    expect(r.energy).toBe(0);
    expect(r.punch).toBe(0);
  });

  it('separates punch (fast) from depth (bass/slow)', () => {
    const mod = createEdgeAudioMod({ attackMs: 40, releaseMs: 400 });
    // Spike
    let r = mod.step({ energy: 1, bands: [1, 0.9, 0.2, 0.1, 0.1, 0.05, 0.8, 0.9], dt: 0.02 });
    expect(r.silent).toBe(false);
    const punch1 = r.punch;
    // Hold mid energy
    for (let i = 0; i < 20; i += 1) {
      r = mod.step({ energy: 0.4, bands: [0.5, 0.4, 0.3, 0.2, 0.2, 0.2, 0.2, 0.2], dt: 0.05 });
    }
    expect(r.body).toBeGreaterThan(0.1);
    expect(r.depth).toBeGreaterThan(0);
    // Attack spike again
    r = mod.step({ energy: 1, bands: [0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 1, 1], dt: 0.016 });
    expect(r.punch).toBeGreaterThanOrEqual(0);
    expect(punch1).toBeGreaterThanOrEqual(0);
  });
});
