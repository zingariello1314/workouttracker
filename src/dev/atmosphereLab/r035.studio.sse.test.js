import { describe, expect, it } from 'vitest';
import {
  createDefaultScene,
  detectCollisions,
  migrateImportedScene,
  SCENE_SCHEMA_VERSION
} from './sceneSchema.js';
import { importSceneJson } from './sceneStore.js';
import { snapMoveToGuides } from './smartGuides.js';
import {
  catalogItemsForStudio,
  LEGACY_WELCOME_ALIASES,
  resolveWallpaperEntry
} from './wallpaperCatalog.js';
import { resolveBackgroundAppearance } from './scene/LabBackground.jsx';
import {
  buildImmersiveComposition,
  listImmersiveCompositions
} from './scene/immersiveCompositions.js';

const PRESETS = ['ambient', 'music', 'lyrics-focus', 'cover-focus', 'training', 'analytics', 'custom'];

describe('R035 presets reconstructed without accidental collisions', () => {
  it.each(PRESETS)('%s has no accidental overlap among visible widgets', (preset) => {
    const scene = createDefaultScene(preset);
    const hits = detectCollisions(scene.items);
    expect(hits, JSON.stringify(hits)).toEqual([]);
  });

  it.each(listImmersiveCompositions().map((c) => c.id))(
    'composition %s has no accidental overlap',
    (id) => {
      const scene = buildImmersiveComposition(id);
      const hits = detectCollisions(scene.items);
      expect(hits, JSON.stringify(hits)).toEqual([]);
      expect(scene.background.mediaIds?.length).toBeGreaterThan(0);
    }
  );
});

describe('R035 smart guides respect anchors', () => {
  it('snaps a left-anchored clock by its visual center, not its left edge', () => {
    const moving = {
      id: 'clock',
      x: 0.04,
      y: 0.08,
      w: 0.34,
      h: 0.22,
      anchor: { x: 'left', y: 'top' }
    };
    const r = snapMoveToGuides({
      moving,
      nextX: 0.335,
      nextY: 0.08,
      others: [],
      threshold: 0.02
    });
    const cx = r.x + moving.w / 2;
    expect(cx).toBeCloseTo(0.5, 5);
    expect(r.guides.some((g) => g.type === 'scene-center-x')).toBe(true);
  });
});

describe('R035 import migration', () => {
  it('migrates a v1-like scene, preserves zero offset, and does not drop items', () => {
    const historical = {
      id: 'old-scene',
      name: 'Ancienne',
      schemaVersion: 3,
      items: [
        { id: 'clock', type: 'clock', x: 0.1, y: 0.1, w: 0.3, h: 0.2, props: { showDate: true } },
        {
          id: 'lyrics',
          type: 'lyrics',
          x: 0.5,
          y: 0.5,
          w: 0.5,
          h: 0.2,
          props: { userOffsetMs: 0, model: 'flow' }
        }
      ]
    };
    const migrated = migrateImportedScene(historical);
    expect(migrated.schemaVersion).toBe(SCENE_SCHEMA_VERSION);
    expect(migrated.items.some((i) => i.type === 'date')).toBe(true);
    expect(migrated.items.find((i) => i.id === 'lyrics').props.userOffsetMs).toBe(0);
    expect(migrated.items.find((i) => i.id === 'clock')).toBeTruthy();
    expect(migrated.background.mediaIds.length).toBeGreaterThan(0);
  });

  it('rejects invalid payloads without throwing a generic success', () => {
    expect(() => migrateImportedScene({ name: 'nope' })).toThrow(/items/);
    expect(() => migrateImportedScene(null)).toThrow(/items/);
  });

  it('importSceneJson adds a new scene and keeps existing ids', () => {
    const pack = {
      schemaVersion: SCENE_SCHEMA_VERSION,
      activeSceneId: 'keep',
      scenes: [{ id: 'keep', name: 'Perso', items: [{ id: 'clock', type: 'clock', x: 0.2, y: 0.2, w: 0.2, h: 0.2, props: {} }] }]
    };
    const next = importSceneJson(pack, {
      name: 'Hist',
      items: [{ id: 'clock', type: 'clock', x: 0.4, y: 0.4, w: 0.2, h: 0.2, props: { showDate: false } }]
    });
    expect(next.scenes.some((s) => s.id === 'keep')).toBe(true);
    expect(next.scenes.find((s) => s.id === 'keep').name).toBe('Perso');
    expect(next.scenes.length).toBe(2);
    expect(next.activeSceneId).not.toBe('keep');
  });
});

describe('R035 background appearance keeps zeros', () => {
  it('treats missing values as historical defaults and keeps explicit zeros', () => {
    expect(resolveBackgroundAppearance({})).toEqual({
      zoom: 1,
      blur: 0,
      dim: 0,
      fit: 'cover',
      opacity: 1
    });
    expect(resolveBackgroundAppearance({ zoom: 0, blur: 0, dim: 0, opacity: 0 })).toEqual({
      zoom: 0,
      blur: 0,
      dim: 0,
      fit: 'cover',
      opacity: 0
    });
    expect(resolveBackgroundAppearance(null).zoom).toBe(1);
  });
});

describe('R035 wallpaper aliases', () => {
  it('resolves historical welcome-ghibli to the real ghibli file, not epic', () => {
    const catalog = {
      items: [
        ...LEGACY_WELCOME_ALIASES,
        { id: 'w201', type: 'image', src: '/wallpaper-bank/full/w201.png' }
      ]
    };
    const ghibli = resolveWallpaperEntry('welcome-ghibli', catalog);
    expect(ghibli.src).toContain('ghibli');
    expect(ghibli.src).not.toContain('epic.mp4');
  });

  it('hides aliases in Studio when canonical welcome ids exist', () => {
    const items = catalogItemsForStudio([
      { id: 'v003', source: 'welcome', type: 'video', src: '/welcome-videos/epic.mp4' },
      { id: 'welcome-epic', source: 'welcome-alias', type: 'video', src: '/welcome-videos/epic.mp4' }
    ]);
    expect(items.map((i) => i.id)).toEqual(['v003']);
  });
});
