/**
 * Comparaison contrôlée C.0 — reconstructions à froid vs commit unique à froid.
 * Réinitialise les caches entre scénarios.
 */
import { writeFileSync, mkdirSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  buildFluxGeometry,
  getFluxRebuildStats,
  resetFluxRebuildStats,
} from '../src/modules/intelligence/visuals/flux/buildGeometry.js';

const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../docs/momentum-assistant/ma3c-evidence');
mkdirSync(outDir, { recursive: true });

const base = {
  shape: 'vortex',
  seed: 1103,
  twist: 1.28,
  turbulence: 0.42,
  elongation: 1.18,
  asymmetry: 0.22,
  material: 'obsidian',
};

function run(label, densities) {
  resetFluxRebuildStats();
  const t0 = performance.now();
  let last = null;
  for (const density of densities) {
    last = buildFluxGeometry({ ...base, density }, 'balanced', 'obsidian');
  }
  return {
    label,
    densities,
    ms: performance.now() - t0,
    stats: getFluxRebuildStats(),
    filaments: last?.stats?.filaments,
    particles: last?.stats?.particles,
  };
}

const everyTick10 = run(
  '10_density_ticks_coldish',
  Array.from({ length: 10 }, (_, i) => 0.5 + i * 0.05),
);

// Nouveau scénario : vider conceptuellement en changeant seed pour forcer froid
const singleCold = run('single_commit_cold_new_seed', [0.95]);
// Forcer froid réel : seed différent
resetFluxRebuildStats();
const t0 = performance.now();
const coldFresh = buildFluxGeometry(
  { ...base, density: 0.95, seed: 999001 },
  'balanced',
  'obsidian',
);
const singleTrulyCold = {
  label: 'single_commit_truly_cold_seed999001',
  ms: performance.now() - t0,
  stats: getFluxRebuildStats(),
  filaments: coldFresh.stats?.filaments,
  particles: coldFresh.stats?.particles,
};

const report = {
  kind: 'ma3c-c0-rebuild-cold-compare',
  generatedAt: new Date().toISOString(),
  environment: 'Node (path+bake only, no GPU)',
  quality: 'balanced',
  shape: 'vortex',
  vsMiArtBench: {
    miArt20DensityTicksMs: 991.3,
    miArtNote: 'Banc MI-ART : 20 changements densité — conditions historiques distinctes',
    ma3c10TicksMs: everyTick10.ms,
    notDirectlyComparable: true,
    differences: [
      'nombre de ticks (10 vs 20)',
      'plage de densités',
      'état cache / ordre d’exécution',
      'charge machine concurrente',
      'horodatage et révision code',
    ],
  },
  rows: { everyTick10, singleCold, singleTrulyCold },
  geometryRangeEffect:
    'UI Lab commit-on-release → un rebuild final au lieu de N rebuilds pendant le drag',
};

writeFileSync(path.join(outDir, 'c0-rebuild-cold-compare.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
