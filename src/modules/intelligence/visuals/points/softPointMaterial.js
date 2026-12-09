/**
 * Points WebGL = carrés par défaut.
 *
 * Cause MI-ART v3.1 : sizeAttenuation=true + size monde → grands carrés.
 *
 * Fix v3.1-vis :
 *  - sizeAttenuation=false (pixels bornés)
 *  - masque circulaire via gl_PointCoord (pas de map/alphaMap cumulés)
 *  - NormalBlending, opacités lisibles
 */

import * as THREE from 'three';

const PIXEL_MIN = 1.6;
const PIXEL_MAX = 6;

function clampPixel(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return 2.8;
  return Math.max(PIXEL_MIN, Math.min(PIXEL_MAX, v));
}

/**
 * @param {object} opts
 * @param {number} opts.pixelSize
 * @param {number} opts.opacity
 * @param {boolean} [opts.vertexColors]
 */
export function createSoftPointsMaterial({
  pixelSize = 2.8,
  opacity = 0.7,
  vertexColors = true,
} = {}) {
  const px = clampPixel(pixelSize);
  const m = new THREE.PointsMaterial({
    size: px,
    sizeAttenuation: false,
    transparent: true,
    opacity: Math.max(0.2, Math.min(0.95, opacity)),
    depthWrite: false,
    depthTest: true,
    vertexColors: Boolean(vertexColors),
    blending: THREE.NormalBlending,
    toneMapped: false,
  });

  m.onBeforeCompile = (shader) => {
    // Injecter tôt : avant le shading, après clipping
    if (shader.fragmentShader.includes('mi_soft_point_mask')) return;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>
      // mi_soft_point_mask
      {
        vec2 __p = gl_PointCoord - vec2(0.5);
        float __r = length(__p);
        float __mask = 1.0 - smoothstep(0.20, 0.50, __r);
        if (__mask <= 0.001) discard;
        diffuseColor.a *= __mask;
      }`,
    );
  };
  m.customProgramCacheKey = () => 'mi-soft-points-v3-glpointcoord';
  m.userData.softPoints = true;
  m.userData.pixelSize = px;
  m.userData.mask = 'gl_PointCoord';
  m.needsUpdate = true;
  return m;
}

export function getSoftCircleMap() {
  return null;
}

export function setSoftPointPixelSize(material, pixelSize) {
  if (!material) return;
  const px = clampPixel(pixelSize);
  material.size = px;
  material.userData.pixelSize = px;
  material.needsUpdate = true;
}

export function disposeSoftPointsMaterial(material) {
  if (!material) return;
  material.dispose();
}

export function disposeSoftCircleMap() {
  /* no shared texture in v3-glpointcoord */
}

export function describePointPolicy() {
  return {
    causeDemonstrated:
      'PointsMaterial size with sizeAttenuation=true treated as world units → huge translucent squares',
    fix: 'sizeAttenuation=false + gl_PointCoord circular discard (no map/alphaMap)',
    visibilityFixV3:
      'Dropped map+alphaMap path that zeroed alpha; pure gl_PointCoord mask; higher opacity/size',
    pixelSizeRange: [PIXEL_MIN, PIXEL_MAX],
    blending: 'NormalBlending',
    sizeAttenuation: false,
    alphaMapChannel: 'n/a',
    threeVersionExpected: '0.181.x',
  };
}
