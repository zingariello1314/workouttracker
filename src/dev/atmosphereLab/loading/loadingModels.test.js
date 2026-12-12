import { describe, expect, it } from 'vitest';
import { computeHonestLoadingProgress, resolveLoadingAppearance } from './loadingModels.js';

describe('loadingModels (LOAD-02/06)', () => {
  it('résout un modèle L0x', () => {
    expect(resolveLoadingAppearance({ modelId: 'L03' }).modelId).toBe('L03');
  });

  it('progression indéterminée sans couches', () => {
    const p = computeHonestLoadingProgress({});
    expect(p.kind).toBe('indeterminate');
    expect(p.ratio).toBeNull();
    expect(p.ready).toBe(false);
  });

  it('progression déterminée honnête', () => {
    const p = computeHonestLoadingProgress({
      layers: {
        immediate: 'ready',
        interactive: 'ready',
        media: 'pending',
        sport: 'pending'
      }
    });
    expect(p.kind).toBe('determined');
    expect(p.ratio).toBe(0.5);
    expect(p.ready).toBe(false);
  });

  it('prêt uniquement quand toutes les couches sont ready/skipped', () => {
    const p = computeHonestLoadingProgress({
      layers: {
        immediate: 'ready',
        interactive: 'ready',
        media: 'skipped',
        sport: 'ready'
      }
    });
    expect(p.ready).toBe(true);
  });
});
