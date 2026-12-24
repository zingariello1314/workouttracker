import { describe, expect, it } from 'vitest';
import {
  beginCanonicalUnlock,
  classifyUnlockSituation
} from './unlockCanonicalFlow.js';

describe('unlockCanonicalFlow (UNLOCK-18/19)', () => {
  it('aperçu : secours ne navigue pas et ne bypasse pas', async () => {
    const d = await beginCanonicalUnlock({
      mode: 'preview',
      previewOnly: true,
      intent: 'emergency',
      isAuthenticated: true,
      appLock: { lockReady: true, record: { mode: 'pin4', codeHash: 'x', salt: 'y' }, isLocked: true }
    });
    expect(d.action).toBe('preview-ok');
  });

  it('expérimental + code configuré : show-pin même pour emergency', async () => {
    const d = await beginCanonicalUnlock({
      mode: 'experimental',
      intent: 'emergency',
      isAuthenticated: true,
      appLock: {
        lockReady: true,
        record: { mode: 'pin4', codeHash: 'x', salt: 'y' },
        isLocked: true
      },
      treatAsLockScreen: true
    });
    expect(d.action).toBe('show-pin');
    expect(d.reason).toBe('code-configured');
  });

  it('sans auth : require-auth', async () => {
    const d = await beginCanonicalUnlock({
      mode: 'experimental',
      isAuthenticated: false,
      intent: 'unlock'
    });
    expect(d.action).toBe('require-auth');
  });

  it('sans code en expérimental : navigate-home', async () => {
    const d = await beginCanonicalUnlock({
      mode: 'experimental',
      isAuthenticated: true,
      appLock: { lockReady: false, record: { mode: 'disabled' }, isLocked: false },
      treatAsLockScreen: true
    });
    expect(d.action).toBe('navigate-home');
  });

  it('production sans code : navigate-home', async () => {
    const d = await beginCanonicalUnlock({
      mode: 'production',
      intent: 'unlock',
      isAuthenticated: true,
      appLock: { lockReady: false, record: { mode: 'disabled' }, isLocked: true },
      treatAsLockScreen: true
    });
    expect(d.action).toBe('navigate-home');
    expect(d.reason).toBe('no-code-configured');
  });

  it('production + code configuré : show-pin', async () => {
    const d = await beginCanonicalUnlock({
      mode: 'production',
      intent: 'unlock',
      isAuthenticated: true,
      appLock: {
        lockReady: true,
        record: { mode: 'pin4', codeHash: 'x', salt: 'y' },
        isLocked: true
      },
      treatAsLockScreen: true
    });
    expect(d.action).toBe('show-pin');
  });

  it('classify distingue preview et experimental', () => {
    const a = classifyUnlockSituation({ mode: 'preview', isAuthenticated: true });
    expect(a.mode).toBe('preview');
    const b = classifyUnlockSituation({
      mode: 'experimental',
      isAuthenticated: true,
      appLock: { lockReady: true, record: { mode: 'pin6', codeHash: 'a', salt: 'b' }, isLocked: true }
    });
    expect(b.requiresCode).toBe(true);
  });
});
