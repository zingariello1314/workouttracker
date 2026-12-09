import React, { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { hash3 } from '../flux/noise.js';
import { resolveQuality } from '../quality.js';
import SoftParticleCloud, {
  describeSoftParticleCloudPolicy,
} from '../points/SoftParticleCloud.jsx';

/** Volume de particules — InstancedMesh (pas gl.POINTS). */
export default function SpectreMesh({
  density = 0.7,
  brightness = 0.9,
  quality = 'balanced',
  seed = 77,
  particlePixelSize,
}) {
  const { invalidate } = useThree();
  const q = resolveQuality(quality);
  const count = Math.round(
    560 * density * (q.id === 'high' ? 1.35 : q.id === 'eco' ? 0.75 : 1),
  );
  const px = particlePixelSize ?? Math.max(3.2, q.pointSizePx ?? 3);

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = hash3(i, 1, 2, seed);
      const v = hash3(i, 3, 4, seed);
      const w = hash3(i, 5, 6, seed);
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = Math.pow(w, 0.42) * (0.12 + 0.98 * hash3(i, 7, 8, seed));
      const sx = 1.05 + 0.2 * Math.sin(theta * 3);
      const sy = 1.25 + 0.15 * Math.cos(phi * 2);
      const sz = 0.9 + 0.25 * Math.sin(phi * 4);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta) * sx;
      pos[i * 3 + 1] = r * Math.cos(phi) * sy;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) * sz;
      const cool = 0.55 + 0.45 * u;
      col[i * 3] = 0.58 * cool + 0.32;
      col[i * 3 + 1] = 0.5 * cool + 0.3;
      col[i * 3 + 2] = 0.82 * cool + 0.4;
    }
    return { positions: pos, colors: col };
  }, [count, seed]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.__MI_SPECTRE_LAST_BUILD__ = {
        representation: 'spectre',
        particles: count,
        pointPolicy: describeSoftParticleCloudPolicy(),
        pixelSize: px,
        opacity: Math.min(0.92, 0.8 * brightness),
      };
      window.__MI_ACTIVE_REP_DIAG__ = 'spectre';
    }
    invalidate();
    const t = requestAnimationFrame(() => invalidate());
    return () => cancelAnimationFrame(t);
  }, [count, px, brightness, invalidate, positions]);

  return (
    <group rotation={[0.2, -0.4, 0.05]} scale={1.15}>
      <SoftParticleCloud
        positions={positions}
        colors={colors}
        count={count}
        pixelSize={px}
        opacity={Math.min(0.92, 0.8 * brightness)}
      />
    </group>
  );
}
