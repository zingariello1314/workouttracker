import React, { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { makeSeeds, integrateStreamline } from './integrate.js';
import { materialColors } from './buildGeometry.js';
import { resolveQuality } from '../quality.js';

/**
 * Prototype B/C — sous-ensemble de fibres tubulaires regroupées.
 * Renforce la matérialité sans remplacer tous les filaments.
 */
export default function FluxHybridAccent({
  params,
  quality = 'balanced',
  tubeCount = 12,
  radius = 0.012,
  visible = true,
}) {
  const { invalidate } = useThree();
  const q = resolveQuality(quality);

  const { meshGeo, material } = useMemo(() => {
    const density = Math.max(0.2, Math.min(1, params.density ?? 0.72));
    const seedCount = Math.max(tubeCount, Math.round(tubeCount * density));
    const seeds = makeSeeds(params, Math.min(seedCount, 28));
    const cols = materialColors(params.material || 'obsidian');
    const geos = [];

    for (let i = 0; i < Math.min(tubeCount, seeds.length); i++) {
      const path = integrateStreamline(seeds[i], params, q.stepSize, Math.min(q.steps, 56));
      if (path.count < 4) continue;
      const pts = [];
      const stride = Math.max(1, Math.floor(path.count / 28));
      for (let j = 0; j < path.count; j += stride) {
        pts.push(
          new THREE.Vector3(
            path.positions[j * 3],
            path.positions[j * 3 + 1],
            path.positions[j * 3 + 2],
          ),
        );
      }
      if (pts.length < 3) continue;
      const curve = new THREE.CatmullRomCurve3(pts);
      geos.push(new THREE.TubeGeometry(curve, Math.max(12, pts.length * 2), radius, 5, false));
    }

    const meshGeo = geos.length ? mergeGeometriesFallback(geos) : null;
    const c = cols.mid;
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(c[0], c[1], c[2]),
      metalness: 0.72,
      roughness: 0.28,
      envMapIntensity: 0.85,
      transparent: true,
      opacity: 0.82,
      depthWrite: true,
    });

    return { meshGeo, material };
  }, [
    params.shape,
    params.seed,
    params.twist,
    params.turbulence,
    params.elongation,
    params.density,
    params.material,
    quality,
    tubeCount,
    radius,
  ]);

  useEffect(() => {
    invalidate();
    return () => {
      meshGeo?.dispose();
      material?.dispose();
    };
  }, [meshGeo, material, invalidate]);

  if (!visible || !meshGeo) return null;

  return <mesh geometry={meshGeo} material={material} />;
}

function mergeGeometriesFallback(geos) {
  const positions = [];
  const normals = [];
  const indices = [];
  let indexOffset = 0;

  for (const g of geos) {
    const pos = g.getAttribute('position');
    const nor = g.getAttribute('normal');
    const idx = g.getIndex();
    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      if (nor) normals.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      else normals.push(0, 1, 0);
    }
    if (idx) {
      for (let i = 0; i < idx.count; i++) indices.push(idx.getX(i) + indexOffset);
    } else {
      for (let i = 0; i < pos.count; i++) indices.push(indexOffset + i);
    }
    indexOffset += pos.count;
    g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setIndex(indices);
  out.computeBoundingSphere();
  return out;
}
