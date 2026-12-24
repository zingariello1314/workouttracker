import { describe, expect, it } from 'vitest';
import { resolveAtmosphereRuntime } from './atmosphereRuntimeMode.js';

describe('atmosphereRuntimeMode', () => {
  it('distingue immersif sans code et App Lock sécurisé', () => {
    const prefs = { screen: 'atmosphere', loading: 'atmosphere', welcome: 'historical' };
    expect(
      resolveAtmosphereRuntime({ prefs, lockReady: false, isLocked: true, surface: 'lock' }).mode
    ).toBe('immersive-unsecured');
    expect(
      resolveAtmosphereRuntime({ prefs, lockReady: true, isLocked: true, surface: 'lock' }).mode
    ).toBe('secure-lock');
    expect(
      resolveAtmosphereRuntime({ prefs, lockReady: false, isLocked: false, surface: 'loading' }).mode
    ).toBe('loading');
    expect(
      resolveAtmosphereRuntime({
        prefs: { ...prefs, welcome: 'atmosphere' },
        lockReady: true,
        isLocked: false,
        surface: 'welcome'
      }).pinRequired
    ).toBe(false);
    expect(
      resolveAtmosphereRuntime({ prefs, lockReady: true, isLocked: true, surface: 'lock' })
        .canBypassActiveLock
    ).toBe(false);
  });
});
