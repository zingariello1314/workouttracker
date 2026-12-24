import React, { Component, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import AtmosphereStage from '../AtmosphereStage.jsx';
import LabBackground, { FALLBACK_BG } from '../scene/LabBackground.jsx';
import { getActiveScene, loadScenePack } from '../sceneStore.js';
import { loadWallpaperCatalog, resolveWallpaperEntry } from '../wallpaperCatalog.js';
import LoadingPreview from '../loading/LoadingPreview.jsx';
import { loadLoadingAppearance } from '../loading/loadingAppearanceStore.js';
import {
  createLoadingMetricsCollector,
  evaluateLoadingProgressFromLab
} from '../loading/loadingBootHost.js';
import {
  readAtmosphereBootUserId,
  readSurfacePrefs,
  resolveSurfaceSceneId,
  shouldShowAtmosphereProductionLoading
} from '../../../services/atmosphere/atmosphereLockPrefs.js';
import { publishAtmosphereRuntime, resolveAtmosphereRuntime } from '../../../services/atmosphere/atmosphereRuntimeMode.js';
import '../atmosphereLab.css';

export { shouldShowAtmosphereProductionLoading };

function rememberedUserId() {
  return readAtmosphereBootUserId();
}

class LoadingBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    try {
      window.__ATM_PRODUCTION_LOADING_ERROR__ = String(error?.message || error);
    } catch {
      /* ignore */
    }
    this.props.onFail?.();
  }
  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

function sceneWithoutUnlock(scene) {
  if (!scene) return null;
  return {
    ...scene,
    items: (scene.items || []).filter((item) => item.type !== 'unlockButton')
  };
}

/**
 * Chargement produit Atmosphere pendant la restauration de session.
 * N’utilise pas WorkoutProvider. N’accorde aucune autorisation.
 */
export default function AtmosphereProductionLoading({ fallback = null, onFail }) {
  const userId = rememberedUserId();
  const prefs = readSurfacePrefs(userId);
  const [pack] = useState(() => (userId ? loadScenePack({ userId }) : null));
  const sceneId = resolveSurfaceSceneId(prefs, 'loading', pack);
  const rawScene =
    (pack?.scenes || []).find((scene) => scene.id === sceneId) || getActiveScene(pack);
  const scene = useMemo(() => sceneWithoutUnlock(rawScene), [rawScene]);
  const [catalog, setCatalog] = useState(null);
  const [layers, setLayers] = useState({
    immediate: 'pending',
    interactive: 'pending',
    media: 'pending',
    sport: 'pending'
  });
  const appearance = useMemo(() => loadLoadingAppearance(), []);
  const metrics = useMemo(() => createLoadingMetricsCollector(), []);

  useEffect(() => {
    document.documentElement.dataset.atmProductionLoading = '1';
    document.body.dataset.atmProductionLoading = '1';
    try {
      sessionStorage.setItem('momentum.atmosphere.productionLoadingShown', String(Date.now()));
    } catch {
      /* ignore */
    }
    publishAtmosphereRuntime(
      resolveAtmosphereRuntime({ userId, surface: 'loading', prefs, lockReady: false, isLocked: false })
    );
    return () => {
      delete document.documentElement.dataset.atmProductionLoading;
      delete document.body.dataset.atmProductionLoading;
    };
  }, [userId, prefs]);

  useEffect(() => {
    let cancelled = false;
    loadWallpaperCatalog({ userId }).then((next) => {
      if (!cancelled) setCatalog(next);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    const evalProgress = evaluateLoadingProgressFromLab({
      authLoading: true,
      isAuthenticated: false,
      backgroundReady: Boolean(catalog || scene),
      clockReady: true,
      unlockReady: false,
      mediaReady: false,
      sportMode: 'loading'
    });
    setLayers(evalProgress.layers);
    metrics.mark('firstUseful');
    try {
      window.__ATM_LOADING_METRICS__ = {
        ...metrics.snapshot(),
        layers: evalProgress.layers,
        progress: evalProgress.progress,
        surface: 'loading',
        sceneId: scene?.id || null
      };
    } catch {
      /* ignore */
    }
  }, [catalog, scene, metrics]);

  const mediaId = scene?.background?.mediaIds?.[0] || 'w201';
  const bg = resolveWallpaperEntry(mediaId, catalog) || FALLBACK_BG;

  const host = (
    <div
      className="atm-production-lock-host"
      data-testid="atmosphere-production-loading"
      data-atm-surface="loading"
      data-atm-mode="loading"
      role="status"
      aria-live="polite"
      aria-label="Chargement Momentum Atmosphere"
    >
      <LoadingBoundary fallback={fallback} onFail={onFail}>
        <div className="atm-lab" data-production-surface="loading" data-immersive="1">
          {scene ? (
            <AtmosphereStage
              scene={scene}
              editMode={false}
              backgroundNode={
                <LabBackground
                  bg={bg}
                  appearance={scene.background}
                  pageVisible
                  motionProfile={scene?.motion?.profile || 'balanced'}
                />
              }
              sportBundle={{
                mode: 'loading',
                session: null,
                challenges: null,
                gtg: null,
                data: null,
                privacyRedacted: true,
                auth: { privacyLocked: true, canMutate: false, allowPersist: false }
              }}
              unlockPreviewOnly
              unlockReady={false}
            />
          ) : (
            <div className="atm-production-lock-loading" />
          )}
          <div
            className="atm-boot-loading atm-production-loading-overlay"
            data-testid="atm-boot-loading"
            data-boot="1"
            data-boot-immediate={layers.immediate}
            data-boot-interactive={layers.interactive}
            data-boot-media={layers.media}
            data-boot-sport={layers.sport}
          >
            <LoadingPreview appearance={appearance} layers={layers} footnote={false} />
            <p className="atm-production-loading-copy">Restauration de votre session…</p>
          </div>
        </div>
      </LoadingBoundary>
    </div>
  );

  if (typeof document === 'undefined') return host;
  return createPortal(host, document.body);
}
