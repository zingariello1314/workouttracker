import { beforeEach, describe, expect, it } from 'vitest';
import {
  assertHandoffIsNotAuthorization,
  consumeUnlockHandoff,
  writeUnlockHandoff
} from './unlockHandoff.js';

describe('unlockHandoff (UNLOCK-29)', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('écrit un contexte de navigation, pas une autorisation', () => {
    const p = writeUnlockHandoff({ reason: 'test' });
    expect(p.isAuthorization).toBe(false);
    expect(p.kind).toBe('navigation-context');
    expect(assertHandoffIsNotAuthorization(p)).toBe(true);
  });

  it('consomme une seule fois', () => {
    writeUnlockHandoff({ reason: 'once' });
    const a = consumeUnlockHandoff();
    expect(a.ok).toBe(true);
    const b = consumeUnlockHandoff();
    expect(b.ok).toBe(false);
    expect(b.reason).toBe('absent');
  });

  it('rejette un handoff incohérent / forgé comme autorisation', () => {
    sessionStorage.setItem(
      'momentum.atmosphere.unlockHandoff',
      JSON.stringify({ v: 1, kind: 'navigation-context', isAuthorization: true, at: Date.now() })
    );
    const r = consumeUnlockHandoff();
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('incoherent');
  });

  it('rejette un handoff expiré', () => {
    sessionStorage.setItem(
      'momentum.atmosphere.unlockHandoff',
      JSON.stringify({
        v: 1,
        kind: 'navigation-context',
        isAuthorization: false,
        at: Date.now() - 60_000
      })
    );
    const r = consumeUnlockHandoff();
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('expired');
  });
});
