import { describe, expect, it } from 'vitest';
import {
  createLoadingMetricsCollector,
  evaluateLoadingProgressFromLab,
  mapLayersToHistoricalSteps,
  mapSignalsToLoadingLayers
} from './loadingBootHost.js';

describe('loadingBootHost (LOAD-09)', () => {
  it('mappe les signaux réels sans faux prêt', () => {
    const layers = mapSignalsToLoadingLayers({
      authLoading: false,
      backgroundReady: true,
      clockReady: true,
      unlockReady: true,
      bridgeStatus: 'error',
      sportMode: 'auth_identity_missing'
    });
    expect(layers.immediate).toBe('ready');
    expect(layers.interactive).toBe('ready');
    expect(layers.media).toBe('skipped');
    expect(layers.sport).toBe('skipped');
    const { progress } = evaluateLoadingProgressFromLab({
      authLoading: false,
      backgroundReady: true,
      clockReady: true,
      unlockReady: true,
      bridgeStatus: 'error',
      sportMode: 'auth_identity_missing'
    });
    expect(progress.ready).toBe(true);
  });

  it('L07 réutilise les étapes historiques sans les marquer prêtes trop tôt', () => {
    const steps = mapLayersToHistoricalSteps({
      immediate: 'ready',
      interactive: 'pending',
      media: 'pending',
      sport: 'skipped'
    });
    expect(steps.background).toBe('done');
    expect(steps.session).toBe('loading');
    expect(steps.robot).toBe('loading');
    expect(steps.today).toBe('done');
    expect(JSON.stringify(steps)).not.toMatch(/ratio/);
  });

  it('collecte des métriques relatives', () => {
    const m = createLoadingMetricsCollector();
    expect(m.mark('firstUseful')).toBeGreaterThanOrEqual(0);
    expect(m.snapshot().firstUseful).toBeDefined();
  });
});
