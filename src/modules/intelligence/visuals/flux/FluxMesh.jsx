import React, { useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { buildFluxGeometry } from './buildGeometry.js';
import { resolveQuality } from '../quality.js';
import { createSoftPointsMaterial } from '../points/softPointMaterial.js';

/**
 * Flux — filaments + microparticules.
 * Couches isolables : filaments | particles | full
 */
export default function FluxMesh({
  params,
  quality = 'balanced',
  layer = 'full',
  particleScale = 1,
  showParticles = true,
  rotation = [0.18, -0.35, 0.08],
}) {
  const group = useRef();
  const { invalidate } = useThree();
  const q = resolveQuality(quality);

  const built = useMemo(() => {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    const result = buildFluxGeometry(params, quality, params.material || 'obsidian');
    const ms = typeof performance !== 'undefined' ? performance.now() - t0 : 0;
    if (typeof window !== 'undefined') {
      window.__MI_FLUX_LAST_BUILD__ = {
        ...result.stats,
        buildMs: Math.round(ms * 10) / 10,
        layer,
        pointPixelSize: (q.pointPixelSize || 2) * particleScale,
        pointPolicy: 'pixels+softCircle',
      };
    }
    return result;
  }, [
    params.shape,
    params.seed,
    params.twist,
    params.turbulence,
    params.elongation,
    params.density,
    params.material,
    quality,
    layer,
    particleScale,
    q.pointPixelSize,
  ]);

  const bright = Math.min(1, (params.brightness ?? 0.92) * 0.92);

  const lineMat = useMemo(() => {
    const m = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.62 * bright,
      depthWrite: false,
      depthTest: true,
      blending: THREE.NormalBlending,
    });
    return m;
  }, [bright]);

  const pointMat = useMemo(() => {
    const px = (q.pointPixelSize || 2) * Math.max(0.35, Math.min(1.8, particleScale));
    return createSoftPointsMaterial({
      pixelSize: px,
      opacity: 0.38 * bright,
      vertexColors: true,
    });
  }, [bright, q.pointPixelSize, particleScale]);

  useEffect(() => {
    invalidate();
    const t = requestAnimationFrame(() => invalidate());
    return () => {
      cancelAnimationFrame(t);
      lineMat.dispose();
      pointMat.dispose();
    };
  }, [built, lineMat, pointMat, invalidate, layer]);

  useEffect(() => {
    if (!group.current) return;
    group.current.rotation.set(rotation[0], rotation[1], rotation[2]);
    invalidate();
  }, [rotation, invalidate]);

  const drawFilaments = layer === 'full' || layer === 'filaments';
  const drawParticles =
    showParticles && (layer === 'full' || layer === 'particles');

  return (
    <group ref={group} scale={1.28}>
      {drawFilaments ? (
        <lineSegments geometry={built.lineGeo} material={lineMat} renderOrder={1} />
      ) : null}
      {drawParticles ? (
        <points geometry={built.pointsGeo} material={pointMat} renderOrder={2} />
      ) : null}
    </group>
  );
}
