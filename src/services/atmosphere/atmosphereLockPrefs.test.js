import { beforeEach, describe, expect, it } from 'vitest';
import {
  isAtmosphereLockScreenSelected,
  readLockScreenChoice,
  saveLockScreenChoice
} from './atmosphereLockPrefs.js';

describe('atmosphereLockPrefs', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('défaut historique et isolation par compte', () => {
    expect(readLockScreenChoice('user-a')).toBe('historical');
    saveLockScreenChoice('user-a', 'atmosphere');
    expect(isAtmosphereLockScreenSelected('user-a')).toBe(true);
    expect(readLockScreenChoice('user-b')).toBe('historical');
  });

  it('réversible sans toucher l’autre compte', () => {
    saveLockScreenChoice('user-a', 'atmosphere');
    saveLockScreenChoice('user-a', 'historical');
    expect(readLockScreenChoice('user-a')).toBe('historical');
  });
});
