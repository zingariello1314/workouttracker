/**
 * MA3-C.0 — compare rebuilds: N density ticks vs single commit.
 * Node only (path integration + bake). Pas GPU.
 */
import { writeFileSync, mkdirSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  buildFluxGeometry,
  getFluxRebuildStats,
  resetFluxRebuildStats,
} from '../src/modules/intelligence/visuals/flux/buildGeometry.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../docs/momentum-assistant/ma3c-evidence');
mkdirSync(outDir, { recursive: true });

const base = {
  shape: 'vortex',
  seed: 1103,
  twist: 1.28,
  turbulence: 0.42,
  elongation: 1.18,
  asymmetry: 0.22,
  density: 0.5,
  material: 'obsidian',
};

function runTicks(n) {
  resetFluxRebuildStats();
  const t0 = performance.now();
  for (let i = 0; i < n; i++) {
    const density = 0.5 + i * 0.05;
    buildFluxGeometry({ ...base, density: Math.min(1, density) }, 'balanced', 'obsidian');
  }
  const ms = performance.now() - t0;
  return { ms, stats: getFluxRebuildStats() };
}

function runCommitOnce() {
  resetFluxRebuildStats();
  const t0 = performance.now();
  buildFluxGeometry({ ...base, density: 0.95 }, 'balanced', 'obsidian');
  const ms = performance.now() - t0;
  return { ms, stats: getFluxRebuildStats() };
}

const ticks = runTicks(10);
const commit = runCommitOnce();

const report = {
  kind: 'ma3c-c0-rebuild-debounce-bench',
  generatedAt: new Date().toISOString(),
  note: 'Simule 10 ticks densité vs 1 commit final (stratégie Lab GeometryRange).',
  ticks10: ticks,
  commitOnce: commit,
  pathIntegrationsSavedEstimate: Math.max(
    0,
    (ticks.stats.pathIntegrations || 0) - (commit.stats.pathIntegrations || 0),
  ),
};

const out = path.join(outDir, 'c0-rebuild-debounce-bench.json');
writeFileSync(out, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
console.log('wrote', out);
