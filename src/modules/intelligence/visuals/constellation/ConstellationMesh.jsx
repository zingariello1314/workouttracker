import React, { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { hash3 } from '../flux/noise.js';
import SoftParticleCloud, {
  describeSoftParticleCloudPolicy,
} from '../points/SoftParticleCloud.jsx';

/** Structure ouverte — nœuds (InstancedMesh) + connexions */
export default function ConstellationMesh({
  density = 0.7,
  connections = 0.55,
  brightness = 0.9,
  seed = 91,
}) {
  const { invalidate } = useThree();
  const nodeCount = Math.round(28 + density * 36);

  const { positions, colors, linesGeo } = useMemo(() => {
    const nodes = [];
    for (let i = 0; i < nodeCount; i++) {
      const u = hash3(i, 1, 9, seed);
      const v = hash3(i, 2, 8, seed);
      const w = hash3(i, 3, 7, seed);
      nodes.push({
        x: (u - 0.5) * 2.2,
        y: (v - 0.5) * 2.0,
        z: (w - 0.5) * 1.8,
      });
    }

    const pPos = new Float32Array(nodeCount * 3);
    const pCol = new Float32Array(nodeCount * 3);
    for (let i = 0; i < nodeCount; i++) {
      pPos[i * 3] = nodes[i].x;
      pPos[i * 3 + 1] = nodes[i].y;
      pPos[i * 3 + 2] = nodes[i].z;
      pCol[i * 3] = 0.9;
      pCol[i * 3 + 1] = 0.82;
      pCol[i * 3 + 2] = 0.98;
    }

    const maxDist = 0.55 + connections * 0.85;
    const pairs = [];
    for (let i = 0; i < nodeCount; i++) {
      for (let j = i + 1; j < nodeCount; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const dz = nodes[i].z - nodes[j].z;
        const d = Math.hypot(dx, dy, dz);
        if (d < maxDist && hash3(i, j, 4, seed) < 0.55 + connections * 0.35) {
          pairs.push([i, j]);
        }
      }
    }

    const lPos = new Float32Array(pairs.length * 6);
    const lCol = new Float32Array(pairs.length * 6);
    for (let k = 0; k < pairs.length; k++) {
      const [a, b] = pairs[k];
      lPos[k * 6] = nodes[a].x;
      lPos[k * 6 + 1] = nodes[a].y;
      lPos[k * 6 + 2] = nodes[a].z;
      lPos[k * 6 + 3] = nodes[b].x;
      lPos[k * 6 + 4] = nodes[b].y;
      lPos[k * 6 + 5] = nodes[b].z;
      for (let c = 0; c < 6; c += 3) {
        lCol[k * 6 + c] = 0.45;
        lCol[k * 6 + c + 1] = 0.5;
        lCol[k * 6 + c + 2] = 0.72;
      }
    }
    const linesGeo = new THREE.BufferGeometry();
    linesGeo.setAttribute('position', new THREE.BufferAttribute(lPos, 3));
    linesGeo.setAttribute('color', new THREE.BufferAttribute(lCol, 3));

    return { positions: pPos, colors: pCol, linesGeo };
  }, [nodeCount, connections, seed]);

  const lineMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.45 * brightness,
        depthWrite: false,
      }),
    [brightness],
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.__MI_CONSTELLATION_LAST_BUILD__ = {
        representation: 'constellation',
        nodes: nodeCount,
        pointPolicy: describeSoftParticleCloudPolicy(),
      };
      window.__MI_ACTIVE_REP_DIAG__ = 'constellation';
    }
    invalidate();
    const t = requestAnimationFrame(() => invalidate());
    return () => {
      cancelAnimationFrame(t);
      linesGeo.dispose();
      lineMat.dispose();
    };
  }, [linesGeo, lineMat, invalidate, nodeCount]);

  return (
    <group rotation={[0.15, 0.55, 0]}>
      <SoftParticleCloud
        positions={positions}
        colors={colors}
        count={nodeCount}
        pixelSize={4.2}
        opacity={0.88 * brightness}
      />
      <lineSegments geometry={linesGeo} material={lineMat} />
    </group>
  );
}
