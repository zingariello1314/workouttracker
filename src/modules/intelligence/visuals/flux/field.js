/**
 * Champs vectoriels 3D pour les trois géométries Flux.
 * Chaque concept combine swirl / curl / attracteurs / enveloppe.
 */

import { curlNoise3, valueNoise3 } from './noise.js';

function add(a, b, w = 1) {
  a.x += b.x * w;
  a.y += b.y * w;
  a.z += b.z * w;
}

function normalize(v) {
  const l = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}

/** Enveloppe ellipsoïdale déformée — force de rappel vers l'intérieur */
function boundaryForce(p, params) {
  const sx = params.envelopeX || 1.15;
  const sy = params.envelopeY || 1.45;
  const sz = params.envelopeZ || 0.95;
  const nx = p.x / sx;
  const ny = p.y / sy;
  const nz = p.z / sz;
  const r2 = nx * nx + ny * ny + nz * nz;
  if (r2 < 0.55) return { x: 0, y: 0, z: 0 };
  const excess = Math.max(0, r2 - 0.55);
  const k = -excess * (params.boundaryStrength ?? 1.4);
  return { x: nx * k, y: ny * k, z: nz * k };
}

function attractorPull(p, attractors, strength) {
  const out = { x: 0, y: 0, z: 0 };
  for (const a of attractors) {
    const dx = a.x - p.x;
    const dy = a.y - p.y;
    const dz = a.z - p.z;
    const d2 = dx * dx + dy * dy + dz * dz + 0.04;
    const w = (a.w || 1) / d2;
    out.x += dx * w;
    out.y += dy * w;
    out.z += dz * w;
  }
  return normalize(out);
}

/** Concept 1 — Entrelacs : faisceaux croisés dans un volume asymétrique */
export function fieldEntrelacs(p, params) {
  const out = { x: 0, y: 0, z: 0 };
  const twist = params.twist ?? 1.1;
  const turb = params.turbulence ?? 0.55;

  // deux courants principaux (X→Y et Z→X)
  add(out, { x: -p.y * 0.35, y: p.x * 0.55 + p.z * 0.15, z: -p.x * 0.2 }, 0.9);
  add(out, { x: p.z * 0.4, y: -p.z * 0.15, z: -p.x * 0.35 }, 0.75);

  // torsion asymétrique
  const ang = Math.atan2(p.z, p.x) + p.y * twist * 0.85;
  add(out, { x: Math.cos(ang) * 0.3, y: 0.08, z: Math.sin(ang) * 0.3 }, 0.6);

  const curl = curlNoise3(p.x, p.y, p.z, 1.35 + twist * 0.2, params.seed);
  add(out, curl, turb);

  const attractors = [
    { x: -0.35, y: 0.15, z: 0.25, w: 1.2 },
    { x: 0.4, y: -0.2, z: -0.15, w: 1.0 },
    { x: 0.05, y: 0.55, z: -0.3, w: 0.75 },
  ];
  add(out, attractorPull(p, attractors, 1), 0.45);
  add(out, boundaryForce(p, params), 1);

  return normalize(out);
}

/** Concept 2 — Vortex sculptural : torsion autour d'un vide central */
export function fieldVortex(p, params) {
  const out = { x: 0, y: 0, z: 0 };
  const twist = params.twist ?? 1.35;
  const elong = params.elongation ?? 1.2;
  const turb = params.turbulence ?? 0.4;
  const asym = params.asymmetry ?? 0.22;

  // Enveloppe elliptique asymétrique — évite le cylindre / ressort
  const rx = p.x * (1.12 + asym * 0.35) + p.z * (0.22 + asym * 0.2);
  const rz = p.z * (0.78 - asym * 0.15) - p.x * 0.14;
  const r = Math.hypot(rx, rz) + 1e-4;
  const ang = Math.atan2(rz, rx);

  // Torsion variable selon la hauteur (faisceaux qui se resserrent / s'ouvrent)
  const heightGate = 0.55 + 0.45 * Math.cos(p.y * 1.7);
  const spiral = ((0.42 + twist * 0.55) * heightGate) / (0.38 + r * 0.9);
  add(out, { x: -rz * spiral, y: (0.12 + 0.1 * Math.sin(ang * 2 + p.y * 1.4)) * elong, z: rx * spiral }, 1.05);

  // Rayon cible variable (lobes) — pas un tube constant
  const lobe = 0.38 + 0.22 * Math.sin(ang * 2.0 + p.y * 0.9) + 0.12 * Math.sin(ang * 3.0);
  const radial = (lobe - r) * 0.42;
  add(out, { x: (rx / r) * radial, y: 0.04 * Math.sin(ang * 2), z: (rz / r) * radial }, 1);

  // Second faisceau croisé (tension visuelle)
  const cross = 0.22 + 0.18 * Math.sin(p.y * 2.4);
  add(out, { x: rz * cross * 0.35, y: rx * 0.08, z: -rx * cross * 0.28 }, 0.55);

  // Asymétrie directionnelle
  add(out, { x: 0.09 * p.y * (1 + asym), y: -0.04 * rx, z: 0.11 * p.y - 0.05 * asym }, 0.5);

  const curl = curlNoise3(p.x * 0.7, p.y * 0.5, p.z * 0.7, 1.05, params.seed + 3);
  add(out, curl, turb * 0.78);

  // Vide central lisible sans bloquer les traversées
  const core = Math.max(0, 0.16 - r);
  add(out, { x: rx / r, y: 0.03, z: rz / r }, core * 1.6);

  add(out, boundaryForce(p, {
    ...params,
    envelopeX: 0.95 + asym * 0.2,
    envelopeY: 1.55 * elong,
    envelopeZ: 0.72 + asym * 0.15,
    boundaryStrength: 1.55,
  }), 1);

  return normalize(out);
}

/** Concept 3 — Organisme spectral : plusieurs densités reliées */
export function fieldOrganisme(p, params) {
  const out = { x: 0, y: 0, z: 0 };
  const turb = params.turbulence ?? 0.65;
  const twist = params.twist ?? 0.85;

  const nodes = [
    { x: -0.42, y: 0.28, z: 0.18, w: 1.4 },
    { x: 0.38, y: -0.15, z: -0.28, w: 1.25 },
    { x: 0.08, y: 0.48, z: -0.05, w: 0.95 },
    { x: -0.15, y: -0.42, z: 0.22, w: 0.85 },
  ];

  add(out, attractorPull(p, nodes, 1), 0.85);

  // filaments de liaison (courbure entre nœuds)
  const bridge = curlNoise3(p.x + 0.2, p.y, p.z - 0.1, 0.95 + twist * 0.15, params.seed + 11);
  add(out, bridge, turb);

  const swirl = {
    x: -p.z * 0.25 + p.y * 0.1,
    y: p.x * 0.12 - p.z * 0.08,
    z: p.x * 0.28,
  };
  add(out, swirl, 0.55);

  // micro-modulation densités
  const dens = valueNoise3(p.x * 2.2, p.y * 2.2, p.z * 2.2, params.seed + 7);
  add(out, { x: dens - 0.5, y: (1 - dens) * 0.15, z: 0.5 - dens }, 0.2);

  add(out, boundaryForce(p, {
    ...params,
    envelopeX: 1.25,
    envelopeY: 1.35,
    envelopeZ: 1.15,
    boundaryStrength: 1.2,
  }), 1);

  return normalize(out);
}

const FIELDS = {
  entrelacs: fieldEntrelacs,
  vortex: fieldVortex,
  organisme: fieldOrganisme,
};

export function sampleField(position, params) {
  const fn = FIELDS[params.shape] || fieldVortex;
  return fn(position, params);
}

export function listFluxShapes() {
  return [
    { id: 'entrelacs', label: 'Entrelacs', hint: 'Faisceaux croisés, densités variables' },
    { id: 'vortex', label: 'Vortex', hint: 'Torsion sculpturale autour d\'un vide' },
    { id: 'organisme', label: 'Organisme', hint: 'Noyaux reliés par filaments' },
  ];
}
