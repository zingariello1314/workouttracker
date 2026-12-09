import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Microparticules via InstancedMesh (sphères).
 * Remplace THREE.Points : ALIASED_POINT_SIZE_RANGE≈1 sur ANGLE/Windows
 * rendait les Points quasi invisibles.
 *
 * Sphères (pas billboards) → pas de lookAt fragile dans un groupe tourné/scalé.
 */

const _obj = new THREE.Object3D();
const _color = new THREE.Color();

function pixelToWorldRadius(pixelSize, camera, canvasHeight) {
  const px = Math.max(1.6, Math.min(10, pixelSize || 3.2));
  const h = Math.max(120, Math.min(900, canvasHeight || 480));
  const dist = Math.max(1.5, camera?.position?.length?.() || 2.75);
  const fov = ((camera?.fov || 34) * Math.PI) / 180;
  const worldH = 2 * Math.tan(fov * 0.5) * dist;
  // Secondaire mais lisible ; plancher anti-invisibilité
  return Math.max(0.014, (px / h) * worldH * 1.15);
}

export default function SoftParticleCloud({
  positions,
  colors,
  count,
  pixelSize = 3.2,
  opacity = 0.8,
  renderOrder = 2,
}) {
  const mesh = useRef();
  const { camera, size, invalidate } = useThree();
  const n = Math.max(0, count | 0);

  const geometry = useMemo(() => new THREE.SphereGeometry(1, 8, 6), []);
  // vertexColors:false — SphereGeometry n'a pas d'attribut color ;
  // avec vertexColors:true le shader lit color=(0,0,0) → sphères noires
  // même si setColorAt est correct. instanceColor active USE_INSTANCING_COLOR seul.
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: Math.max(0.62, Math.min(0.95, opacity)),
        depthWrite: false,
        depthTest: true,
        blending: THREE.NormalBlending,
        toneMapped: false,
        vertexColors: false,
      }),
    [opacity],
  );

  useLayoutEffect(() => {
    const inst = mesh.current;
    if (!inst || n <= 0 || !positions) return;

    const radius = pixelToWorldRadius(pixelSize, camera, size.height);
    if (typeof window !== 'undefined') {
      window.__MI_SOFT_PARTICLE_DEBUG__ = {
        n,
        radius,
        canvasH: size.height,
        pixelSize,
        vertexColors: false,
        instanceColor: true,
      };
    }
    for (let i = 0; i < n; i++) {
      _obj.position.set(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);
      _obj.scale.setScalar(radius);
      _obj.rotation.set(0, 0, 0);
      _obj.updateMatrix();
      inst.setMatrixAt(i, _obj.matrix);
      // Toujours setColorAt (buffer instanceColor sinon rempli de 0 → noir)
      if (colors) {
        _color.setRGB(
          Math.min(1, Math.max(0.55, colors[i * 3] + 0.28)),
          Math.min(1, Math.max(0.52, colors[i * 3 + 1] + 0.26)),
          Math.min(1, Math.max(0.68, colors[i * 3 + 2] + 0.3)),
        );
      } else {
        _color.setRGB(0.92, 0.88, 0.98);
      }
      inst.setColorAt(i, _color);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.count = n;
    invalidate();
    // 2e frame : shader recompilé après allocation de instanceColor
    requestAnimationFrame(() => invalidate());
  }, [positions, colors, n, pixelSize, camera, size.height, invalidate]);

  useEffect(() => {
    invalidate();
    const t = requestAnimationFrame(() => invalidate());
    return () => {
      cancelAnimationFrame(t);
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material, invalidate]);

  if (n <= 0) return null;

  return (
    <instancedMesh
      key={`soft-cloud-${n}`}
      ref={mesh}
      args={[geometry, material, Math.max(n, 1)]}
      frustumCulled={false}
      renderOrder={renderOrder}
    />
  );
}

export function describeSoftParticleCloudPolicy() {
  return {
    causeDemonstrated:
      'PointsMaterial sizeAttenuation=true → huge squares; after pixel sizing, ALIASED_POINT_SIZE_RANGE≈1 made Points nearly invisible on Windows/ANGLE; MeshBasicMaterial vertexColors=true without geometry color attr → black spheres',
    fix: 'InstancedMesh SphereGeometry sized from CSS pixels via FOV/distance; instanceColor via setColorAt with vertexColors=false',
    replaces: 'THREE.Points / gl_PointSize',
  };
}
