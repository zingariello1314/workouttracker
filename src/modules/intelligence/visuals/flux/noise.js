/**
 * Bruit déterministe (hash + value noise 3D) — seedable, sans dépendance.
 * Suffisant pour curl noise / champs de flux artistiques.
 */

export function hash3(x, y, z, seed = 0) {
  let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647);
  n = Math.imul(n ^ (seed | 0), 1274126177);
  n = (n ^ (n >>> 13)) >>> 0;
  return (n % 10000) / 10000;
}

function fade(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Value noise 3D ∈ [0,1] */
export function valueNoise3(x, y, z, seed = 0) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const z0 = Math.floor(z);
  const fx = fade(x - x0);
  const fy = fade(y - y0);
  const fz = fade(z - z0);

  const n000 = hash3(x0, y0, z0, seed);
  const n100 = hash3(x0 + 1, y0, z0, seed);
  const n010 = hash3(x0, y0 + 1, z0, seed);
  const n110 = hash3(x0 + 1, y0 + 1, z0, seed);
  const n001 = hash3(x0, y0, z0 + 1, seed);
  const n101 = hash3(x0 + 1, y0, z0 + 1, seed);
  const n011 = hash3(x0, y0 + 1, z0 + 1, seed);
  const n111 = hash3(x0 + 1, y0 + 1, z0 + 1, seed);

  const x00 = lerp(n000, n100, fx);
  const x10 = lerp(n010, n110, fx);
  const x01 = lerp(n001, n101, fx);
  const x11 = lerp(n011, n111, fx);
  const y0v = lerp(x00, x10, fy);
  const y1v = lerp(x01, x11, fy);
  return lerp(y0v, y1v, fz);
}

/** Gradient approx via différences finies → curl-like field */
export function curlNoise3(x, y, z, scale = 1, seed = 0) {
  const e = 0.08;
  const sx = x * scale;
  const sy = y * scale;
  const sz = z * scale;

  const n1 = valueNoise3(sx, sy + e, sz, seed);
  const n2 = valueNoise3(sx, sy - e, sz, seed);
  const n3 = valueNoise3(sx, sy, sz + e, seed + 17);
  const n4 = valueNoise3(sx, sy, sz - e, seed + 17);
  const n5 = valueNoise3(sx + e, sy, sz, seed + 31);
  const n6 = valueNoise3(sx - e, sy, sz, seed + 31);

  // curl of a scalar potential stack
  const cx = (n1 - n2) - (n3 - n4);
  const cy = (n3 - n4) - (n5 - n6);
  const cz = (n5 - n6) - (n1 - n2);
  const len = Math.hypot(cx, cy, cz) || 1;
  return { x: cx / len, y: cy / len, z: cz / len };
}
