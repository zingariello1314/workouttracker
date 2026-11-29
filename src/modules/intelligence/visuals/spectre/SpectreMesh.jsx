import React, { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { hash3 } from '../flux/noise.js';
import { resolveQuality } from '../quality.js';
import { createSoftPointsMaterial } from '../points/softPointMaterial.js';

/** Volume de microparticules circulaires — distinct du Flux. */
export default function SpectreMesh({
  density = 0.7,
  brightness = 0.9,
  quality = 'balanced',
  seed = 77,
  particleScale = 1,
}) {
  const { invalidate } = useThree();
  const q = resolveQuality(quality);
  const count = Math.round(320 * density * (q.id === 'high' ? 1.35 : q.id === 'eco' ? 0.75 : 1));

  const geo = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = hash3(i, 1, 2, seed);
      const v = hash3(i, 3, 4, seed);
      const w = hash3(i, 5, 6, seed);
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = Math.pow(w, 0.55) * (0.55 + 0.55 * hash3(i, 7, 8, seed));
      const sx = 1.05 + 0.2 * Math.sin(theta * 3);
      const sy = 1.25 + 0.15 * Math.cos(phi * 2);
      const sz = 0.9 + 0.25 * Math.sin(phi * 4);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta) * sx;
      pos[i * 3 + 1] = r * Math.cos(phi) * sy;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) * sz;
      const cool = 0.45 + 0.4 * u;
      col[i * 3] = 0.42 * cool + 0.18;
      col[i * 3 + 1] = 0.38 * cool + 0.16;
      col[i * 3 + 2] = 0.72 * cool + 0.22;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }, [count, seed]);

  const mat = useMemo(
    () =>
      createSoftPointsMaterial({
        pixelSize: 1.85 * Math.max(0.4, Math.min(1.6, particleScale)),
        opacity: 0.42 * brightness,
        vertexColors: true,
      }),
    [brightness, particleScale],
  );

  useEffect(() => {
    invalidate();
    return () => {
      geo.dispose();
      mat.dispose();
    };
  }, [geo, mat, invalidate]);

  return <points geometry={geo} material={mat} rotation={[0.2, -0.4, 0.05]} />;
}
