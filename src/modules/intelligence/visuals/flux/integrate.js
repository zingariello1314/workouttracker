/**
 * Intégration de streamlines (RK2) + seeds contrôlés.
 */

import { sampleField } from './field.js';
import { hash3 } from './noise.js';

function mulberry32(a) {
  return function next() {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Distribue des seeds dans l'enveloppe selon la forme.
 */
export function makeSeeds(params, count) {
  const rnd = mulberry32((params.seed ?? 42) >>> 0);
  const seeds = [];
  const shape = params.shape || 'vortex';

  for (let i = 0; i < count; i++) {
    let x;
    let y;
    let z;
    if (shape === 'vortex') {
      // 3 faisceaux asymétriques — pas un anneau uniforme
      const bundle = i % 3;
      const ang0 = bundle * 2.15 + rnd() * 1.4;
      const r =
        bundle === 0
          ? 0.28 + Math.pow(rnd(), 0.65) * 0.62
          : bundle === 1
            ? 0.4 + Math.pow(rnd(), 0.8) * 0.48
            : 0.22 + Math.pow(rnd(), 0.55) * 0.7;
      const h = (rnd() - 0.5) * 1.65 * (params.elongation ?? 1.15);
      const sx = bundle === 1 ? 1.18 : bundle === 2 ? 0.82 : 1.0;
      const sz = bundle === 1 ? 0.72 : bundle === 2 ? 1.15 : 0.92;
      x = Math.cos(ang0) * r * sx;
      z = Math.sin(ang0) * r * sz;
      y = h + (bundle === 2 ? 0.12 * Math.sin(ang0 * 2) : 0);
      x += 0.14 * Math.sin(h * 1.6 + bundle) + (params.asymmetry ?? 0.2) * 0.2;
    } else if (shape === 'organisme') {
      const node = i % 4;
      const bases = [
        [-0.42, 0.28, 0.18],
        [0.38, -0.15, -0.28],
        [0.08, 0.48, -0.05],
        [-0.15, -0.42, 0.22],
      ];
      const b = bases[node];
      const spread = 0.18 + rnd() * 0.35;
      x = b[0] + (rnd() - 0.5) * spread;
      y = b[1] + (rnd() - 0.5) * spread;
      z = b[2] + (rnd() - 0.5) * spread;
    } else {
      // entrelacs — deux faisceaux
      const bundle = i % 2;
      if (bundle === 0) {
        x = (rnd() - 0.5) * 1.6;
        y = (rnd() - 0.5) * 0.55 + 0.1;
        z = (rnd() - 0.5) * 0.7;
      } else {
        x = (rnd() - 0.5) * 0.65;
        y = (rnd() - 0.5) * 1.5;
        z = (rnd() - 0.5) * 1.2;
      }
      x += 0.12 * (hash3(i, 2, 3, params.seed) - 0.5);
    }
    seeds.push({ x, y, z, family: i % 3 });
  }
  return seeds;
}

function inBounds(p, params) {
  const sx = params.envelopeX || 1.3;
  const sy = params.envelopeY || 1.6;
  const sz = params.envelopeZ || 1.2;
  const nx = p.x / sx;
  const ny = p.y / sy;
  const nz = p.z / sz;
  return nx * nx + ny * ny + nz * nz < 1.35;
}

/**
 * RK2 (Heun) — retourne Float32Array de positions [x,y,z,...] et progress [0..1]
 */
export function integrateStreamline(seed, params, stepSize, maxSteps) {
  const positions = new Float32Array(maxSteps * 3);
  const progress = new Float32Array(maxSteps);
  let x = seed.x;
  let y = seed.y;
  let z = seed.z;
  let n = 0;

  for (let i = 0; i < maxSteps; i++) {
    const p = { x, y, z };
    if (!inBounds(p, params)) break;

    positions[n * 3] = x;
    positions[n * 3 + 1] = y;
    positions[n * 3 + 2] = z;
    progress[n] = n / Math.max(1, maxSteps - 1);
    n += 1;

    const k1 = sampleField(p, params);
    const mid = {
      x: x + k1.x * stepSize * 0.5,
      y: y + k1.y * stepSize * 0.5,
      z: z + k1.z * stepSize * 0.5,
    };
    const k2 = sampleField(mid, params);
    x += k2.x * stepSize;
    y += k2.y * stepSize;
    z += k2.z * stepSize;
  }

  return {
    positions: positions.subarray(0, n * 3),
    progress: progress.subarray(0, n),
    count: n,
    family: seed.family ?? 0,
  };
}
