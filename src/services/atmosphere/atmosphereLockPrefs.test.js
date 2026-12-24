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

  it('Atmosphere sans code seulement si choisi', async () => {
    const { canEngageAtmosphereLockWithoutCode } = await import('./atmosphereLockPrefs.js');
    expect(canEngageAtmosphereLockWithoutCode('user-a')).toBe(false);
    saveLockScreenChoice('user-a', 'atmosphere');
    expect(canEngageAtmosphereLockWithoutCode('user-a')).toBe(true);
  });

  it('surfaces et scènes indépendantes, défaut historique', async () => {
    const { readSurfacePrefs, saveSurfacePrefs, resolveSurfaceSceneId } = await import(
      './atmosphereLockPrefs.js'
    );
    expect(readSurfacePrefs('user-a')).toMatchObject({
      screen: 'historical',
      loading: 'historical',
      welcome: 'historical',
      scenePolicy: 'shared'
    });
    saveLockScreenChoice('user-a', 'atmosphere');
    const saved = saveSurfacePrefs('user-a', {
      loading: 'atmosphere',
      welcome: 'atmosphere',
      scenePolicy: 'distinct',
      scenes: { lock: 'scene-a', loading: 'scene-b' }
    });
    expect(saved.screen).toBe('atmosphere');
    expect(saved.loading).toBe('atmosphere');
    expect(readSurfacePrefs('user-b').loading).toBe('historical');
    const pack = { activeSceneId: 'scene-a', scenes: [{ id: 'scene-a' }, { id: 'scene-b' }] };
    expect(resolveSurfaceSceneId(saved, 'loading', pack)).toBe('scene-b');
    expect(resolveSurfaceSceneId({ ...saved, scenePolicy: 'shared' }, 'loading', pack)).toBe('scene-a');
  });
});
