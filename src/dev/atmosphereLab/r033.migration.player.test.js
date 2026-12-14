import { describe, expect, it } from 'vitest';
import {
  migrateIae01Defaults,
  migrateIae02Defaults,
  migrateIae03Defaults,
  migrateIaeFinalDefaults,
  SCENE_SCHEMA_VERSION
} from './sceneSchema.js';
import { planPlayerComposition, resolvePlayerAspect } from './player/playerComposition.js';

describe('R033 migrateIaeFinalDefaults', () => {
  it('runs on already-v6 scenes without FINAL flag', () => {
    const scene = {
      id: 'hist-v6',
      schemaVersion: SCENE_SCHEMA_VERSION,
      _iae01Migrated: true,
      _iae02Migrated: true,
      _iae03Migrated: true,
      items: [
        {
          id: 'e1',
          type: 'edge',
          x: 0.1,
          y: 0.1,
          w: 0.8,
          h: 0.8,
          props: { intensity: Number('bad'), depth: NaN, width: 48 }
        }
      ]
    };
    const next = migrateIaeFinalDefaults(scene);
    expect(next._iaeFinalMigrated).toBe(true);
    expect(Number.isFinite(next.items[0].props.intensity)).toBe(true);
    expect(Number.isFinite(next.items[0].props.depth)).toBe(true);
    expect(next.items[0].props.geometryMode).toBe('scene-perimeter');
    expect(next.items[0].props.layerPlacement).toBe('behind');
  });

  it('is idempotent and preserves explicit zeros', () => {
    const scene = {
      id: 'z',
      items: [
        {
          id: 'e1',
          type: 'edge',
          x: 0,
          y: 0,
          w: 1,
          h: 1,
          props: { intensity: 0, depth: 0, geometryMode: 'local-frame', layerPlacement: 'front' }
        }
      ]
    };
    const a = migrateIaeFinalDefaults(scene);
    const b = migrateIaeFinalDefaults(a);
    expect(a.items[0].props.intensity).toBe(0);
    expect(a.items[0].props.depth).toBe(0);
    expect(a.items[0].props.geometryMode).toBe('local-frame');
    expect(b).toEqual(a);
  });

  it('chains through prior migrations without wiping scenes', () => {
    const legacy = {
      id: 'legacy',
      items: [{ id: 'p1', type: 'player', x: 0.2, y: 0.2, w: 0.4, h: 0.2, props: {} }]
    };
    const next = migrateIaeFinalDefaults(
      migrateIae03Defaults(migrateIae02Defaults(migrateIae01Defaults(legacy)))
    );
    expect(next.items).toHaveLength(1);
    expect(next.items[0].props.layout).toBe('floating');
    expect(next.items[0].props.material).toBeTruthy();
    expect(next._iaeFinalMigrated).toBe(true);
  });
});

describe('R033 playerComposition aspects', () => {
  const layouts = ['floating', 'vinyl', 'hifi', 'editorial', 'showcase', 'cover', 'liquid-glass', 'vertical', 'minimal'];
  const boxes = [
    { w: 480, h: 120, name: 'horizontal' },
    { w: 220, h: 360, name: 'vertical' },
    { w: 280, h: 280, name: 'square' },
    { w: 160, h: 60, name: 'compact' },
    { w: 640, h: 200, name: 'xl' }
  ];

  for (const layout of layouts) {
    for (const box of boxes) {
      it(`${layout} @ ${box.name} returns finite plan`, () => {
        const plan = planPlayerComposition(layout, box.w, box.h);
        expect(plan.aspect).toBe(resolvePlayerAspect(box.w, box.h));
        expect(Number.isFinite(plan.artWeight)).toBe(true);
        expect(Number.isFinite(plan.metaWeight)).toBe(true);
        expect(['row', 'stack', 'split', 'overlay', 'capsule']).toContain(plan.grid);
        expect(['compact', 'standard', 'wide']).toContain(plan.density);
      });
    }
  }
});

describe('R033 SliderRow NaN contract (doc)', () => {
  it('Number empty string is 0 — NaN came from invalid non-empty / Math.round(undefined)', () => {
    expect(Number('')).toBe(0);
    expect(Number.isNaN(Number(undefined))).toBe(true);
    expect(Number.isNaN(Math.round(undefined))).toBe(true);
    expect(Number.isNaN(Math.round(Number('nope')))).toBe(true);
  });
});
