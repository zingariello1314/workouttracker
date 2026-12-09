/**
 * Banc de mesure CPU sync — constructions Flux (sans WebGL).
 * Usage: node scripts/mi-art-v31-bench.mjs
 */
import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import {
  buildFluxGeometry,
  clearFluxGeometryCache,
  resetFluxRebuildStats,
  getFluxRebuildStats,
  FLUX_PARAM_CLASSES,
} from '../src/modules/intelligence/visuals/flux/buildGeometry.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'docs', 'mi-art-v31');
mkdirSync(outDir, { recursive: true });

const base = {
  shape: 'vortex',
  seed: 1103,
  twist: 1.28,
  turbulence: 0.42,
  density: 0.72,
  elongation: 1.18,
  asymmetry: 0.22,
};

function time(label, fn) {
  const t0 = performance.now();
  const result = fn();
  const ms = Math.round((performance.now() - t0) * 10) / 10;
  return { label, ms, stats: result?.stats || null };
}

clearFluxGeometryCache();
resetFluxRebuildStats();

const rows = [];
for (const q of ['eco', 'balanced', 'high']) {
  clearFluxGeometryCache();
  resetFluxRebuildStats();
  rows.push(
    time(`cold-path-${q}`, () => buildFluxGeometry(base, q, 'obsidian')),
  );
  rows.push(
    time(`cache-hit-${q}`, () => buildFluxGeometry(base, q, 'obsidian')),
  );
  rows.push(
    time(`material-only-${q}`, () => buildFluxGeometry(base, q, 'spectral')),
  );
}

// Simulation curseur densité (N changements géométriques)
clearFluxGeometryCache();
resetFluxRebuildStats();
const sliderN = 20;
const tSlider0 = performance.now();
for (let i = 0; i < sliderN; i++) {
  buildFluxGeometry({ ...base, density: 0.3 + (i / (sliderN - 1)) * 0.6 }, 'balanced', 'obsidian');
}
const sliderMs = Math.round((performance.now() - tSlider0) * 10) / 10;
const sliderStats = getFluxRebuildStats();

const report = {
  kind: 'mi-art-v31-bench',
  generatedAt: new Date().toISOString(),
  note: 'Mesures Node (intégration + bake buffers). Pas GPU/VRAM. Hybride/tubes exclus (TubeGeometry navigateur).',
  paramClasses: FLUX_PARAM_CLASSES,
  rows,
  sliderContinuous: {
    samples: sliderN,
    totalMs: sliderMs,
    avgMs: Math.round((sliderMs / sliderN) * 10) / 10,
    rebuildStats: sliderStats,
    risk: 'Chaque tick de densité force une path-integration sync sur le thread principal',
  },
  transferToMa3c0: [
    'Debounce / preview eco pendant drag curseur',
    'Reconstruction définitive au pointerup',
    'Web Worker si long tasks > 50ms persistantes en interaction réelle',
    'Streaming LLM ne doit jamais appeler buildFluxGeometry',
  ],
};

writeFileSync(join(outDir, 'MI-ART-v31-bench.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
