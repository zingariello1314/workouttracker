import { beforeEach, describe, expect, it } from 'vitest';
import {
  PACK_KEY,
  loadScenePack,
  peekRecoverableGlobalPack,
  recoverGlobalPackForUser,
  saveScenePack,
  scenePackUserKey
} from './sceneStore.js';
import { createDefaultScene } from './sceneSchema.js';

describe('sceneStore user scope R034-ACT', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('réclame le pack global pour le premier compte sans l’effacer', () => {
    const scene = { ...createDefaultScene('music'), name: 'Perso', _userEdited: true };
    const pack = {
      schemaVersion: 6,
      activeSceneId: scene.id,
      launchSceneId: scene.id,
      scenes: [scene],
      labFlags: {}
    };
    localStorage.setItem(PACK_KEY, JSON.stringify(pack));
    const loaded = loadScenePack({ userId: 'u1' });
    expect(loaded.scenes[0].name).toBe('Perso');
    expect(localStorage.getItem(PACK_KEY)).toBeTruthy();
    expect(localStorage.getItem(scenePackUserKey('u1'))).toBeTruthy();
  });

  it('isole un second compte', () => {
    const a = loadScenePack({ userId: 'u1' });
    saveScenePack(
      {
        ...a,
        scenes: a.scenes.map((s, i) => (i === 0 ? { ...s, name: 'Compte A', _userEdited: true } : s))
      },
      { userId: 'u1' }
    );
    const b = loadScenePack({ userId: 'u2' });
    expect(b.scenes[0].name).not.toBe('Compte A');
    const a2 = loadScenePack({ userId: 'u1' });
    expect(a2.scenes[0].name).toBe('Compte A');
  });

  it('refuse un pack invalide à l’enregistrement', () => {
    expect(() => saveScenePack({ scenes: [] }, { userId: 'u1' })).toThrow();
  });

  it('propose la récupération si le pack compte est encore un défaut et le global est personnalisé', () => {
    const personal = { ...createDefaultScene('music'), name: 'Perso', _userEdited: true };
    localStorage.setItem(
      PACK_KEY,
      JSON.stringify({
        schemaVersion: 6,
        activeSceneId: personal.id,
        launchSceneId: personal.id,
        scenes: [personal],
        labFlags: {}
      })
    );
    loadScenePack({ userId: 'u1' });
    const defaults = loadScenePack({ userId: 'u2' });
    expect(defaults.scenes[0].name).not.toBe('Perso');
    localStorage.setItem(scenePackUserKey('u1'), JSON.stringify({
      schemaVersion: 6,
      activeSceneId: defaults.scenes[0].id,
      scenes: defaults.scenes.map((s) => ({ ...s, _userEdited: false, createdAt: s.createdAt, updatedAt: s.createdAt })),
      labFlags: {}
    }));
    expect(peekRecoverableGlobalPack('u1')?.scenes[0].name).toBe('Perso');
    const restored = recoverGlobalPackForUser('u1');
    expect(restored.scenes[0].name).toBe('Perso');
    expect(localStorage.getItem(PACK_KEY)).toBeTruthy();
  });
});
