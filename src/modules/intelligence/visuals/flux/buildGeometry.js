/**
 * Construit BufferGeometry (LineSegments + Points) à partir des streamlines.
 * Cache borné, déterministe.
 * Intégration des trajectoires séparée du bake matière (évite rebuild RK2 au seul changement de palette).
 */

import * as THREE from 'three';
import { makeSeeds, integrateStreamline } from './integrate.js';
import { QUALITY_PRESETS } from '../quality.js';

const pathCache = new Map();
const bufferCache = new Map();
const CACHE_MAX = 24;

const rebuildStats = {
  pathIntegrations: 0,
  bufferBakes: 0,
  pathCacheHits: 0,
  bufferCacheHits: 0,
  lastPathMs: null,
  lastBakeMs: null,
  lastClassify: null,
};

export function getFluxRebuildStats() {
  return { ...rebuildStats };
}

export function resetFluxRebuildStats() {
  rebuildStats.pathIntegrations = 0;
  rebuildStats.bufferBakes = 0;
  rebuildStats.pathCacheHits = 0;
  rebuildStats.bufferCacheHits = 0;
  rebuildStats.lastPathMs = null;
  rebuildStats.lastBakeMs = null;
  rebuildStats.lastClassify = null;
}

/** Classification pour MA3-C.0 — quels réglages forcent quelle catégorie de travail. */
export const FLUX_PARAM_CLASSES = {
  geometry: ['shape', 'seed', 'twist', 'turbulence', 'elongation', 'asymmetry', 'density', 'quality'],
  materialBake: ['material'],
  uniformsOnly: ['brightness', 'particlePixelSize', 'showParticles', 'fluxDebugLayer', 'fluxRenderMode'],
  cameraOnly: ['labSize', 'orbit', 'zoom'],
};

function pathCacheKey(params, quality) {
  const q = QUALITY_PRESETS[quality] || QUALITY_PRESETS.balanced;
  return [
    params.shape,
    params.seed ?? 42,
    params.twist ?? 1,
    params.turbulence ?? 0.5,
    params.elongation ?? 1,
    params.asymmetry ?? 0.2,
    Math.round((params.density ?? 0.7) * 100),
    quality,
    q.filaments,
    q.steps,
  ].join('|');
}

function trimMaps() {
  while (pathCache.size > CACHE_MAX) {
    pathCache.delete(pathCache.keys().next().value);
  }
  while (bufferCache.size > CACHE_MAX) {
    const first = bufferCache.keys().next().value;
    const entry = bufferCache.get(first);
    entry?.lineGeo?.dispose();
    entry?.pointsGeo?.dispose();
    bufferCache.delete(first);
  }
}

/** Palette matière → RGB (zones minérales majoritaires + accents expressifs) */
export function materialColors(materialId) {
  const mats = {
    silver: {
      core: [0.68, 0.71, 0.77],
      mid: [0.42, 0.38, 0.45],
      tip: [0.9, 0.88, 0.95],
      glow: [1.0, 0.7, 0.42],
    },
    iridescent: {
      core: [0.55, 0.44, 1.0],
      mid: [0.22, 0.14, 0.44],
      tip: [0.9, 0.88, 0.95],
      glow: [1.0, 0.9, 0.78],
    },
    incandescent: {
      core: [0.21, 0.19, 0.22],
      mid: [0.79, 0.47, 0.27],
      tip: [1.0, 0.94, 0.85],
      glow: [1.0, 0.53, 0.32],
    },
    spectral: {
      core: [0.32, 0.27, 0.65],
      mid: [0.33, 0.5, 1.0],
      tip: [0.78, 0.7, 1.0],
      glow: [0.52, 0.88, 0.94],
    },
    obsidian: {
      core: [0.32, 0.28, 0.4],
      mid: [0.55, 0.44, 0.95],
      tip: [0.9, 0.88, 0.95],
      glow: [1.0, 0.7, 0.42],
    },
  };
  return mats[materialId] || mats.obsidian;
}

function colorAt(progress, family, depth, cols) {
  const t = progress;
  const a = family === 0 ? cols.core : family === 1 ? cols.mid : cols.glow;
  const b = t < 0.5 ? cols.mid : cols.tip;
  const mix = t < 0.5 ? t * 2 : (t - 0.5) * 2;
  const tipFade = 0.28 + 0.55 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
  const depthFade = 0.55 + 0.35 * (1 - Math.min(1, Math.abs(depth) * 0.6));
  const inten = Math.min(0.95, tipFade * depthFade);
  return [
    Math.min(0.98, (a[0] + (b[0] - a[0]) * mix) * inten),
    Math.min(0.98, (a[1] + (b[1] - a[1]) * mix) * inten),
    Math.min(0.98, (a[2] + (b[2] - a[2]) * mix) * inten),
  ];
}

function integratePaths(params, quality) {
  const key = pathCacheKey(params, quality);
  if (pathCache.has(key)) {
    rebuildStats.pathCacheHits += 1;
    rebuildStats.lastClassify = 'path-cache-hit';
    return pathCache.get(key);
  }

  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  const q = QUALITY_PRESETS[quality] || QUALITY_PRESETS.balanced;
  const density = Math.max(0.15, Math.min(1, params.density ?? 0.72));
  const filamentCount = Math.round(q.filaments * density);
  const seeds = makeSeeds(params, filamentCount);
  const paths = [];
  for (const seed of seeds) {
    const path = integrateStreamline(seed, params, q.stepSize, q.steps);
    if (path.count >= 3) paths.push(path);
  }
  const t1 = typeof performance !== 'undefined' ? performance.now() : t0;
  const entry = {
    key,
    paths,
    density,
    quality,
    pathMs: Math.round((t1 - t0) * 10) / 10,
  };
  pathCache.set(key, entry);
  rebuildStats.pathIntegrations += 1;
  rebuildStats.lastPathMs = entry.pathMs;
  rebuildStats.lastClassify = 'path-integration';
  trimMaps();
  return entry;
}

function bakeBuffers(pathEntry, materialId) {
  const bufKey = `${pathEntry.key}|${materialId}`;
  if (bufferCache.has(bufKey)) {
    rebuildStats.bufferCacheHits += 1;
    return bufferCache.get(bufKey);
  }

  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  const q = QUALITY_PRESETS[pathEntry.quality] || QUALITY_PRESETS.balanced;
  const cols = materialColors(materialId);
  const { paths, density } = pathEntry;

  let segVerts = 0;
  for (const p of paths) segVerts += Math.max(0, p.count - 1) * 2;

  const positions = new Float32Array(segVerts * 3);
  const colors = new Float32Array(segVerts * 3);
  let wi = 0;

  for (const path of paths) {
    for (let i = 0; i < path.count - 1; i++) {
      for (let k = 0; k < 2; k++) {
        const idx = i + k;
        positions[wi * 3] = path.positions[idx * 3];
        positions[wi * 3 + 1] = path.positions[idx * 3 + 1];
        positions[wi * 3 + 2] = path.positions[idx * 3 + 2];
        const c = colorAt(path.progress[idx], path.family, path.positions[idx * 3 + 2], cols);
        colors[wi * 3] = c[0];
        colors[wi * 3 + 1] = c[1];
        colors[wi * 3 + 2] = c[2];
        wi += 1;
      }
    }
  }

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  lineGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const pointTarget = Math.round(q.particles * density);
  const pPos = new Float32Array(pointTarget * 3);
  const pCol = new Float32Array(pointTarget * 3);
  let pi = 0;
  for (const path of paths) {
    if (pi >= pointTarget) break;
    const stride = Math.max(2, Math.floor(path.count / 6));
    for (let i = 1; i < path.count - 1; i += stride) {
      if (pi >= pointTarget) break;
      pPos[pi * 3] = path.positions[i * 3];
      pPos[pi * 3 + 1] = path.positions[i * 3 + 1];
      pPos[pi * 3 + 2] = path.positions[i * 3 + 2];
      const c = colorAt(path.progress[i], path.family, path.positions[i * 3 + 2], cols);
      // Accent légèrement plus clair que les filaments (lisibilité particule)
      pCol[pi * 3] = Math.min(1, c[0] * 1.08 + 0.06);
      pCol[pi * 3 + 1] = Math.min(1, c[1] * 1.05 + 0.05);
      pCol[pi * 3 + 2] = Math.min(1, c[2] * 1.1 + 0.08);
      pi += 1;
    }
  }

  const pointsGeo = new THREE.BufferGeometry();
  pointsGeo.setAttribute('position', new THREE.BufferAttribute(pPos.subarray(0, pi * 3), 3));
  pointsGeo.setAttribute('color', new THREE.BufferAttribute(pCol.subarray(0, pi * 3), 3));

  const t1 = typeof performance !== 'undefined' ? performance.now() : t0;
  const bakeMs = Math.round((t1 - t0) * 10) / 10;
  rebuildStats.bufferBakes += 1;
  rebuildStats.lastBakeMs = bakeMs;
  if (rebuildStats.lastClassify !== 'path-integration') {
    rebuildStats.lastClassify = 'material-bake-only';
  }

  const stats = {
    filaments: paths.length,
    segments: segVerts / 2,
    vertices: segVerts,
    particles: pi,
    quality: pathEntry.quality,
    materialId,
    shape: pathEntry.key.split('|')[0],
    pathMs: pathEntry.pathMs,
    bakeMs,
    rebuildClass: rebuildStats.lastClassify,
  };

  const entry = { lineGeo, pointsGeo, stats };
  bufferCache.set(bufKey, entry);
  trimMaps();
  return entry;
}

/**
 * @returns {{ lineGeo: THREE.BufferGeometry, pointsGeo: THREE.BufferGeometry, stats: object }}
 */
export function buildFluxGeometry(params, quality = 'balanced', materialId = 'obsidian') {
  const paths = integratePaths(params, quality);
  return bakeBuffers(paths, materialId || 'obsidian');
}

export function clearFluxGeometryCache() {
  for (const entry of bufferCache.values()) {
    entry.lineGeo?.dispose();
    entry.pointsGeo?.dispose();
  }
  bufferCache.clear();
  pathCache.clear();
}
