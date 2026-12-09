/**
 * Complexité SoftParticleCloud théorique (sans GPU) — Flux/Spectre/Constellation.
 */
import { writeFileSync, mkdirSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  buildFluxGeometry,
  resetFluxRebuildStats,
  getFluxRebuildStats,
} from '../src/modules/intelligence/visuals/flux/buildGeometry.js';

const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../docs/momentum-assistant/ma3c-evidence');
mkdirSync(outDir, { recursive: true });

const SEGS_U = 8;
const SEGS_V = 6;
// SphereGeometry(1,8,6): vertices ≈ (u+1)*(v+1), triangles ≈ u*v*2
const vertsPerSphere = (SEGS_U + 1) * (SEGS_V + 1);
const trisPerSphere = SEGS_U * SEGS_V * 2;

function spectreCount(density = 0.7, quality = 'balanced') {
  const mult = quality === 'high' ? 1.35 : quality === 'eco' ? 0.75 : 1;
  return Math.round(560 * density * mult);
}

const params = {
  shape: 'vortex',
  seed: 1103,
  twist: 1.28,
  turbulence: 0.42,
  elongation: 1.18,
  asymmetry: 0.22,
  density: 0.72,
  material: 'obsidian',
};

resetFluxRebuildStats();
const t0 = performance.now();
const flux = buildFluxGeometry(params, 'balanced', 'obsidian');
const buildMs = performance.now() - t0;
const fluxParticles = flux.pointsGeo?.attributes?.position?.count || 0;

const rows = {
  flux: {
    instances: fluxParticles,
    sphere: { widthSegments: SEGS_U, heightSegments: SEGS_V, vertsPerSphere, trisPerSphere },
    totalVerticesApprox: fluxParticles * vertsPerSphere,
    totalTrianglesApprox: fluxParticles * trisPerSphere,
    drawCallsApprox: 1,
    buildMs,
    rebuildStats: getFluxRebuildStats(),
    filaments: flux.stats?.filaments,
    note: 'InstancedMesh partagé SphereGeometry — 1 draw call instances',
  },
  spectre: {
    instances: spectreCount(0.7, 'balanced'),
    sphere: { widthSegments: SEGS_U, heightSegments: SEGS_V, vertsPerSphere, trisPerSphere },
    totalVerticesApprox: spectreCount(0.7, 'balanced') * vertsPerSphere,
    totalTrianglesApprox: spectreCount(0.7, 'balanced') * trisPerSphere,
    drawCallsApprox: 1,
  },
  constellation: {
    note: 'ConstellationMesh utilise SoftParticleCloud + lignes ; compter instances nœuds selon densité Lab',
    sphere: { widthSegments: SEGS_U, heightSegments: SEGS_V, vertsPerSphere, trisPerSphere },
  },
  comparisonNote:
    'Ancien THREE.Points non comparable (gl_PointSize). Mesures GPU/VRAM navigateur à joindre séparément.',
};

const report = {
  kind: 'ma3c-softparticle-complexity',
  generatedAt: new Date().toISOString(),
  rows,
};

const out = path.join(outDir, 'softparticle-complexity.json');
writeFileSync(out, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
