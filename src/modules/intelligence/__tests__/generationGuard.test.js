import { describe, expect, it } from 'vitest';
import { createGenerationGuard } from '../runtime/generationGuard';

describe('generationGuard MA3-A', () => {
  it('accepte les deltas de la génération active', () => {
    const g = createGenerationGuard();
    g.begin('gen-a');
    const r = g.applyDelta('gen-a', 'Bon');
    expect(r.accepted).toBe(true);
    expect(r.text).toBe('Bon');
  });

  it('bloque les fragments après annulation', () => {
    const g = createGenerationGuard();
    g.begin('gen-a');
    g.applyDelta('gen-a', 'Partiel');
    const c = g.cancel('gen-a');
    expect(c.displayStopped).toBe(true);
    expect(c.inferenceAbortProven).toBe(false);
    const late = g.applyDelta('gen-a', ' TARDIF');
    expect(late.accepted).toBe(false);
    expect(late.reason).toBe('cancelled_generation');
    expect(g.getBuffer('gen-a').text).toBe('Partiel');
  });

  it('isole une nouvelle génération des fragments d’une ancienne', () => {
    const g = createGenerationGuard();
    g.begin('old');
    g.cancel('old');
    g.begin('new');
    const stale = g.applyDelta('old', 'leak');
    expect(stale.accepted).toBe(false);
    const ok = g.applyDelta('new', 'OK');
    expect(ok.accepted).toBe(true);
    expect(ok.text).toBe('OK');
  });
});
