import { describe, expect, it } from 'vitest';
import {
  buildFluxGeometry,
  clearFluxGeometryCache,
  getFluxRebuildStats,
  resetFluxRebuildStats,
  FLUX_PARAM_CLASSES,
} from '../visuals/flux/buildGeometry.js';
import { listFluxShapes } from '../visuals/flux/field.js';

describe('flux geometry', () => {
  it('expose trois formes distinctes', () => {
    const shapes = listFluxShapes().map((s) => s.id);
    expect(shapes).toEqual(['entrelacs', 'vortex', 'organisme']);
  });

  it('construit des géométries déterministes pour chaque concept', () => {
    clearFluxGeometryCache();
    for (const shape of ['entrelacs', 'vortex', 'organisme']) {
      const a = buildFluxGeometry(
        { shape, seed: 42, twist: 1.2, turbulence: 0.45, density: 0.5, elongation: 1.1 },
        'eco',
        'obsidian',
      );
      const b = buildFluxGeometry(
        { shape, seed: 42, twist: 1.2, turbulence: 0.45, density: 0.5, elongation: 1.1 },
        'eco',
        'obsidian',
      );
      expect(a.stats.filaments).toBeGreaterThan(50);
      expect(a.stats.segments).toBeGreaterThan(100);
      expect(a.stats.filaments).toBe(b.stats.filaments);
      expect(a.lineGeo.attributes.position.count).toBe(b.lineGeo.attributes.position.count);
    }
  });

  it('change de matière sans nouvelle intégration de trajectoires', () => {
    clearFluxGeometryCache();
    resetFluxRebuildStats();
    const base = {
      shape: 'vortex',
      seed: 1103,
      twist: 1.28,
      turbulence: 0.42,
      density: 0.7,
      elongation: 1.18,
    };
    buildFluxGeometry(base, 'eco', 'obsidian');
    const afterGeo = getFluxRebuildStats();
    expect(afterGeo.pathIntegrations).toBe(1);

    buildFluxGeometry(base, 'eco', 'spectral');
    const afterMat = getFluxRebuildStats();
    expect(afterMat.pathIntegrations).toBe(1);
    expect(afterMat.bufferBakes).toBe(2);
    expect(FLUX_PARAM_CLASSES.materialBake).toContain('material');
  });
});
