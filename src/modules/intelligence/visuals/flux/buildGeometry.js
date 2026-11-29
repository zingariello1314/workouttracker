/**
 * Construit BufferGeometry (LineSegments + Points) à partir des streamlines.
 * Cache borné, déterministe.
 */

import * as THREE from 'three';
import { makeSeeds, integrateStreamline } from './integrate.js';
import { QUALITY_PRESETS } from '../quality.js';

const cache = new Map();
const CACHE_MAX = 24;

function cacheKey(params, quality) {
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

function trimCache() {
  while (cache.size > CACHE_MAX) {
    const first = cache.keys().next().value;
    const entry = cache.get(first);
    entry?.lineGeo?.dispose();
    entry?.pointsGeo?.dispose();
    cache.delete(first);
  }
}

/** Palette matière → RGB linéaires pour vertex colors */
export function materialColors(materialId) {
  const mats = {
    silver: {
      core: [0.82, 0.86, 0.92],
      mid: [0.55, 0.58, 0.64],
      tip: [0.95, 0.96, 0.98],
      glow: [0.9, 0.72, 0.45],
    },
    iridescent: {
      core: [0.55, 0.72, 0.95],
      mid: [0.72, 0.55, 0.9],
      tip: [0.85, 0.9, 0.98],
      glow: [0.9, 0.65, 0.85],
    },
    incandescent: {
      core: [0.72, 0.74, 0.78],
      mid: [0.95, 0.55, 0.28],
      tip: [0.98, 0.92, 0.85],
      glow: [1.0, 0.55, 0.22],
    },
    spectral: {
      core: [0.58, 0.48, 0.95],
      mid: [0.45, 0.55, 0.9],
      tip: [0.92, 0.9, 0.98],
      glow: [0.75, 0.55, 1.0],
    },
    obsidian: {
      core: [0.45, 0.4, 0.55],
      mid: [0.7, 0.55, 0.95],
      tip: [0.95, 0.9, 0.85],
      glow: [1.0, 0.67, 0.38],
    },
  };
  return mats[materialId] || mats.obsidian;
}

function colorAt(progress, family, depth, cols) {
  const t = progress;
  const a = family === 0 ? cols.core : family === 1 ? cols.mid : cols.glow;
  const b = t < 0.5 ? cols.mid : cols.tip;
  const mix = t < 0.5 ? t * 2 : (t - 0.5) * 2;
  // atténuation extrémités + profondeur
  const tipFade = 0.28 + 0.55 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
  const depthFade = 0.55 + 0.4 * (1 - Math.min(1, Math.abs(depth) * 0.55));
  // Éviter surexposition : plafond < 1
  const inten = Math.min(0.92, tipFade * depthFade);
  return [
    Math.min(0.95, (a[0] + (b[0] - a[0]) * mix) * inten),
    Math.min(0.95, (a[1] + (b[1] - a[1]) * mix) * inten),
    Math.min(0.95, (a[2] + (b[2] - a[2]) * mix) * inten),
  ];
}

/**
 * @returns {{ lineGeo: THREE.BufferGeometry, pointsGeo: THREE.BufferGeometry, stats: object }}
 */
export function buildFluxGeometry(params, quality = 'balanced', materialId = 'obsidian') {
  const key = `${cacheKey(params, quality)}|${materialId}`;
  if (cache.has(key)) return cache.get(key);

  const q = QUALITY_PRESETS[quality] || QUALITY_PRESETS.balanced;
  const density = Math.max(0.15, Math.min(1, params.density ?? 0.72));
  const filamentCount = Math.round(q.filaments * density);
  const steps = q.steps;
  const stepSize = q.stepSize;
  const cols = materialColors(materialId);

  const seeds = makeSeeds(params, filamentCount);
  const paths = [];
  let totalPts = 0;
  for (const seed of seeds) {
    const path = integrateStreamline(seed, params, stepSize, steps);
    if (path.count >= 3) {
      paths.push(path);
      totalPts += path.count;
    }
  }

  // LineSegments: (n-1)*2 vertices per path
  let segVerts = 0;
  for (const p of paths) segVerts += Math.max(0, p.count - 1) * 2;

  const positions = new Float32Array(segVerts * 3);
  const colors = new Float32Array(segVerts * 3);
  let wi = 0;

  for (const path of paths) {
    for (let i = 0; i < path.count - 1; i++) {
      for (let k = 0; k < 2; k++) {
        const idx = i + k;
        const px = path.positions[idx * 3];
        const py = path.positions[idx * 3 + 1];
        const pz = path.positions[idx * 3 + 2];
        positions[wi * 3] = px;
        positions[wi * 3 + 1] = py;
        positions[wi * 3 + 2] = pz;
        const c = colorAt(path.progress[idx], path.family, pz, cols);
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

  // particules secondaires (sous-échantillon des trajectoires)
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
      pCol[pi * 3] = Math.min(1, c[0] * 1.15);
      pCol[pi * 3 + 1] = Math.min(1, c[1] * 1.1);
      pCol[pi * 3 + 2] = Math.min(1, c[2] * 1.05);
      pi += 1;
    }
  }

  const pointsGeo = new THREE.BufferGeometry();
  pointsGeo.setAttribute('position', new THREE.BufferAttribute(pPos.subarray(0, pi * 3), 3));
  pointsGeo.setAttribute('color', new THREE.BufferAttribute(pCol.subarray(0, pi * 3), 3));

  const stats = {
    filaments: paths.length,
    segments: segVerts / 2,
    vertices: segVerts,
    particles: pi,
    quality,
    materialId,
    shape: params.shape,
  };

  const entry = { lineGeo, pointsGeo, stats };
  cache.set(key, entry);
  trimCache();
  return entry;
}

export function clearFluxGeometryCache() {
  for (const entry of cache.values()) {
    entry.lineGeo?.dispose();
    entry.pointsGeo?.dispose();
  }
  cache.clear();
}
