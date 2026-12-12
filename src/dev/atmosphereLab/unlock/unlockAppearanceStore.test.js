import { beforeEach, describe, expect, it } from 'vitest';
import {
  exportUnlockAppearanceSafe,
  loadUnlockAppearance,
  saveUnlockAppearance
} from './unlockAppearanceStore.js';
import { summarizeUnlockAudit } from './unlockSecurityBridge.js';
import { navigateToMomentumHome, UNLOCK_HOME_PATH } from './unlockNavigation.js';

describe('unlockAppearanceStore', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('scrubbe les clés sensibles', () => {
    const saved = saveUnlockAppearance({
      modelId: 'U03',
      code: '1234',
      codeHash: 'abc',
      salt: 'xyz',
      pin: '9999',
      customLabel: 'Entrer'
    });
    expect(saved.modelId).toBe('U03');
    expect(saved.code).toBeUndefined();
    expect(saved.codeHash).toBeUndefined();
    expect(saved.salt).toBeUndefined();
    const exp = exportUnlockAppearanceSafe(saved);
    expect(exp.code).toBeUndefined();
    expect(JSON.stringify(exp)).not.toMatch(/1234|abc|xyz|9999/);
  });

  it('charge des defaults sûrs', () => {
    const a = loadUnlockAppearance();
    expect(a.modelId).toBeTruthy();
    expect(a.transition).toBeTruthy();
  });
});

describe('unlockSecurityBridge', () => {
  it('expose la cartographie audit', () => {
    const s = summarizeUnlockAudit();
    expect(s.rows.length).toBeGreaterThan(8);
    expect(s.principles.some((p) => /codes/i.test(p))).toBe(true);
  });
});

describe('unlockNavigation', () => {
  it('cible l’accueil Momentum', () => {
    expect(UNLOCK_HOME_PATH).toBe('/');
    // Ne navigue pas réellement en test — vérifier l’API
    expect(typeof navigateToMomentumHome).toBe('function');
  });
});
