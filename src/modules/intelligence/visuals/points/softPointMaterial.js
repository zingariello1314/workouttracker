/**
 * Points WebGL = carrés par défaut.
 * Cause MI-ART v3.1 : PointsMaterial size≈1.5 + sizeAttenuation=true
 * → taille en UNITÉS MONDE → carrés géants translucides.
 *
 * Correction : taille en pixels (sizeAttenuation=false) + masque circulaire soft.
 */

import * as THREE from 'three';

let cachedMap = null;

/** Texture alpha circulaire douce (réutilisable). */
export function getSoftCircleMap() {
  if (cachedMap) return cachedMap;
  if (typeof document === 'undefined') return null;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.25)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  cachedMap = tex;
  return tex;
}

/**
 * @param {object} opts
 * @param {number} opts.pixelSize — taille apparente ~1–3 px CSS
 * @param {number} opts.opacity
 * @param {boolean} [opts.vertexColors]
 */
export function createSoftPointsMaterial({
  pixelSize = 2,
  opacity = 0.45,
  vertexColors = true,
} = {}) {
  const map = getSoftCircleMap();
  const m = new THREE.PointsMaterial({
    size: Math.max(0.8, Math.min(4.5, pixelSize)),
    sizeAttenuation: false, // pixels, pas unités monde
    map: map || undefined,
    alphaMap: map || undefined,
    transparent: true,
    opacity,
    depthWrite: false,
    depthTest: true,
    vertexColors,
    blending: THREE.NormalBlending,
    alphaTest: 0.02,
  });
  if (map) m.map = map;
  return m;
}

/** Expose diagnostic pour le rapport. */
export function describePointPolicy() {
  return {
    causeFixed: 'PointsMaterial size with sizeAttenuation=true treated as world units → huge squares',
    fix: 'sizeAttenuation=false (CSS pixels) + soft circular alpha map + alphaTest',
    pixelSizeRange: [0.8, 4.5],
    blending: 'NormalBlending',
  };
}
