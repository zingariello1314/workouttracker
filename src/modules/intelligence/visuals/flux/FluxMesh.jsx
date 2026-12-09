import React, { useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { buildFluxGeometry, getFluxRebuildStats } from './buildGeometry.js';
import { resolveQuality } from '../quality.js';
import SoftParticleCloud, {
  describeSoftParticleCloudPolicy,
} from '../points/SoftParticleCloud.jsx';
import FluxHybridAccent from './FluxHybridAccent.jsx';

/**
 * Flux — LineSegments + microparticules InstancedMesh
 * (évite gl_PointSize plafonné ~1px sur ANGLE/Windows).
 */
export default function FluxMesh({
  params,
  quality = 'balanced',
  rotation = [0.18, -0.35, 0.08],
  showFilaments = true,
  showParticles = true,
  particlePixelSize,
  renderMode = 'lines',
}) {
  const group = useRef();
  const { invalidate } = useThree();
  const q = resolveQuality(quality);
  const mode = renderMode || 'lines';
  const wantLines = mode === 'lines' || mode === 'hybrid' || (mode === 'tubes' && showFilaments);
  const wantTubes = mode === 'hybrid' || mode === 'tubes';
  const wantParticles = showParticles && mode !== 'tubes';
  const px = particlePixelSize ?? params.particlePixelSize ?? q.pointSizePx ?? 3;

  const built = useMemo(() => {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    const result = buildFluxGeometry(params, quality, params.material || 'obsidian');
    const t1 = typeof performance !== 'undefined' ? performance.now() : t0;
    if (typeof window !== 'undefined') {
      const rs = getFluxRebuildStats();
      window.__MI_FLUX_LAST_BUILD__ = {
        ...result.stats,
        buildMs: Math.round((t1 - t0) * 10) / 10,
        pointPolicy: describeSoftParticleCloudPolicy(),
        layers: { filaments: showFilaments, particles: wantParticles },
        renderMode: mode,
        rebuildStats: rs,
        particlePixelSize: px,
      };
      window.__MI_FLUX_REBUILD_STATS__ = rs;
      window.__MI_ACTIVE_REP_DIAG__ = 'flux';
    }
    return result;
  }, [
    params.shape,
    params.seed,
    params.twist,
    params.turbulence,
    params.elongation,
    params.asymmetry,
    params.density,
    params.material,
    quality,
  ]);

  const particleCount = built.pointsGeo?.attributes?.position?.count || 0;
  const particlePos = built.pointsGeo?.attributes?.position?.array;
  const particleCol = built.pointsGeo?.attributes?.color?.array;

  const lineMat = useMemo(() => {
    const m = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.58 * Math.min(1, params.brightness ?? 0.92),
      depthWrite: false,
      depthTest: true,
      blending: THREE.NormalBlending,
    });
    return m;
  }, [params.brightness]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.__MI_FLUX_LAST_BUILD__) {
      window.__MI_FLUX_LAST_BUILD__.layers = {
        filaments: showFilaments,
        particles: wantParticles,
      };
      window.__MI_FLUX_LAST_BUILD__.renderMode = mode;
      window.__MI_FLUX_LAST_BUILD__.pointPolicy = describeSoftParticleCloudPolicy();
    }
    invalidate();
    const t = requestAnimationFrame(() => invalidate());
    return () => {
      cancelAnimationFrame(t);
      lineMat.dispose();
    };
  }, [built, lineMat, invalidate, showFilaments, wantParticles, mode]);

  useEffect(() => {
    if (!group.current) return;
    group.current.rotation.set(rotation[0], rotation[1], rotation[2]);
    invalidate();
  }, [rotation, invalidate]);

  return (
    <group ref={group} scale={1.28}>
      {wantLines && showFilaments ? (
        <lineSegments geometry={built.lineGeo} material={lineMat} />
      ) : null}
      {wantTubes ? (
        <FluxHybridAccent
          params={params}
          quality={quality}
          tubeCount={mode === 'tubes' ? 22 : 10}
          radius={mode === 'tubes' ? 0.014 : 0.01}
          visible
        />
      ) : null}
      {wantParticles ? (
        <SoftParticleCloud
          positions={particlePos}
          colors={particleCol}
          count={particleCount}
          pixelSize={px}
          opacity={0.82 * Math.min(1, params.brightness ?? 0.92)}
        />
      ) : null}
    </group>
  );
}
