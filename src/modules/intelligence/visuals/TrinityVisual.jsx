import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import FluxMesh from './flux/FluxMesh.jsx';
import SpectreMesh from './spectre/SpectreMesh.jsx';
import ConstellationMesh from './constellation/ConstellationMesh.jsx';
import { mergeFluxParams } from './flux/presets.js';
import { resolveQuality } from './quality.js';
import { describePointPolicy } from './points/softPointMaterial.js';

function DemandOrbit() {
  const invalidate = useThree((s) => s.invalidate);
  return (
    <OrbitControls
      enablePan={false}
      enableZoom
      zoomSpeed={0.45}
      rotateSpeed={0.55}
      minDistance={2.0}
      maxDistance={5.5}
      enableDamping
      dampingFactor={0.08}
      onChange={() => invalidate()}
      onEnd={() => invalidate()}
    />
  );
}

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function SceneContent({
  representation,
  params,
  quality,
  connections,
  density,
  brightness,
  layer,
  particleScale,
  showParticles,
}) {
  if (representation === 'spectre') {
    return (
      <SpectreMesh
        density={density}
        brightness={brightness}
        quality={quality}
        particleScale={particleScale}
      />
    );
  }
  if (representation === 'constellation') {
    return (
      <ConstellationMesh
        density={density}
        connections={connections}
        brightness={brightness}
      />
    );
  }
  return (
    <FluxMesh
      params={params}
      quality={quality}
      layer={layer}
      particleScale={particleScale}
      showParticles={showParticles}
    />
  );
}

/**
 * Représentation Trinity — frameloop demand partout (Lab inclus).
 */
export default function TrinityVisual({
  representation = 'flux',
  uiPrefs = {},
  width = 360,
  height = 360,
  interactive = false,
  className = '',
  'aria-label': ariaLabel = 'Représentation Trinity',
}) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const params = useMemo(() => mergeFluxParams(uiPrefs), [uiPrefs]);
  const quality = uiPrefs.fluxQuality || params.quality || 'balanced';
  const q = resolveQuality(quality);
  const density = uiPrefs.labDensity ?? params.density ?? 0.75;
  const brightness = uiPrefs.labBrightness ?? params.brightness ?? 0.92;
  const connections = uiPrefs.labConnections ?? 0.55;
  const layer = uiPrefs.fluxLayer || 'full';
  const showParticles = uiPrefs.fluxShowParticles !== false;
  const particleScale = uiPrefs.fluxParticleScale ?? 1;

  useEffect(() => {
    setReady(webglAvailable());
    if (typeof window !== 'undefined') {
      window.__MI_POINT_POLICY__ = describePointPolicy();
    }
  }, []);

  if (!ready || failed) {
    return (
      <div
        className={`mi-trinity-fallback ${className}`}
        style={{ width, height }}
        role="img"
        aria-label={ariaLabel}
      >
        <svg viewBox="0 0 200 200" width="100%" height="100%" aria-hidden>
          <defs>
            <linearGradient id="mi-fb" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#9678FF" stopOpacity="0.55" />
              <stop offset="55%" stopColor="#C4C9D0" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#FFAB61" stopOpacity="0.4" />
            </linearGradient>
          </defs>
          {[...Array(18)].map((_, i) => {
            const a = (i / 18) * Math.PI * 2;
            const r = 40 + (i % 5) * 8;
            return (
              <ellipse
                key={i}
                cx={100 + Math.cos(a) * 12}
                cy={100 + Math.sin(a * 1.3) * 8}
                rx={r}
                ry={r * 0.55}
                fill="none"
                stroke="url(#mi-fb)"
                strokeWidth={0.6}
                opacity={0.35 + (i % 4) * 0.08}
                transform={`rotate(${i * 11} 100 100)`}
              />
            );
          })}
        </svg>
      </div>
    );
  }

  const dprCap = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, q.dpr);

  return (
    <div
      className={`mi-trinity-visual ${className}`}
      style={{ width, height }}
      role="img"
      aria-label={ariaLabel}
      data-rep={representation}
      data-layer={layer}
    >
      <Canvas
        key={`trinity-${representation}-${layer}-${showParticles}`}
        frameloop="demand"
        dpr={dprCap}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'default',
          preserveDrawingBuffer: false,
        }}
        camera={{ position: [0.4, 0.22, 2.75], fov: 34, near: 0.1, far: 40 }}
        onCreated={({ gl, invalidate }) => {
          gl.setClearColor(0x0a0910, 1);
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 0.95;
          gl.outputColorSpace = THREE.SRGBColorSpace;
          requestAnimationFrame(() => invalidate());
          setTimeout(() => invalidate(), 40);
        }}
        onError={() => setFailed(true)}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
          touchAction: interactive ? 'none' : 'auto',
        }}
      >
        <ambientLight intensity={0.28} />
        <directionalLight position={[2.8, 2.0, 2.2]} intensity={0.48} color="#F4F0FA" />
        <directionalLight position={[-2.2, -0.8, -1.6]} intensity={0.22} color="#9678FF" />
        <pointLight position={[0.5, 0.7, 1.3]} intensity={0.28} color="#FFAB61" distance={7} />
        <Suspense fallback={null}>
          <SceneContent
            representation={representation}
            params={params}
            quality={quality}
            connections={connections}
            density={density}
            brightness={brightness}
            layer={layer}
            particleScale={particleScale}
            showParticles={showParticles}
          />
        </Suspense>
        {interactive ? <DemandOrbit /> : null}
      </Canvas>
    </div>
  );
}
