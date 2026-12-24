import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import LabBackground, { FALLBACK_BG } from './scene/LabBackground';
import { AppLockProvider, useAppLock } from '../../context/AppLockContext';
import { WorkoutProvider, useWorkout } from '../../context/WorkoutContext';
import { QuietQuestProvider } from '../../hooks/useQuietQuestEngine';
import { getDateStr } from '../../utils/dateUtils';
import AtmosphereStage from './AtmosphereStage';
import SceneStudio from './SceneStudio';
import { UndoGestureContext } from './studio/undoGestureContext';
import {
  loadUnlockAppearance,
  resolveAtmosphereUnlockMode,
  saveUnlockAppearance
} from './unlock/unlockAppearanceStore';
import {
  beginCanonicalUnlock,
  completeCanonicalUnlockWithCode,
  executeAuthorizedExit
} from './unlock/unlockCanonicalFlow';
import UnlockPinPanel from './unlock/UnlockPinPanel';
import AppLockCodePanel from '../../components/appLock/AppLockCodePanel';
import LockForgotRecovery from '../../components/appLock/LockForgotRecovery';
import { isIsolatedMutationHostEnabled, isolatedMutationAuth } from './sportMutationGateway';
import {
  AtmosphereSportHostProvider,
  readAtmosphereMutationHostMode,
  useAtmosphereSportHost
} from './AtmosphereSportHost';
import { isolatedIdbMutationAuth } from './sportCanonicalMutations';
import {
  createLoadingMetricsCollector,
  evaluateLoadingProgressFromLab
} from './loading/loadingBootHost';
import { defaultPalette, extractPaletteFromUrl } from './colorEngine';
import { resolveColorRoles } from './color/colorRoles';
import { estimateLocalBg } from './color/localContrast';
import { notePaletteMotion, notePlaybackMotion, noteReducedMotion } from './motion/atmosphereMotion';
import { trackGeneration, PLAYBACK_CLOCK_REVISION } from './playbackClock';
import { preferSession, refreshMediaSnapshot } from './mediaBridgeClient';
import { useAtmosphereAudioCapture } from './media/useAtmosphereAudioCapture';
import { useAtmosphereMediaBridge } from './media/useAtmosphereMediaBridge';
import {
  createUndoStack,
  getActiveScene,
  bindScenePackUser,
  loadScenePack,
  saveScenePack
} from './sceneStore';
import {
  loadWallpaperCatalog,
  nextRotationIndex,
  resolveWallpaperEntry
} from './wallpaperCatalog';
import { createAtmosphereSportFixture } from './sportFixtures';
import {
  buildAtmosphereSportDiagnosticExport,
  loadAtmosphereSportBundle
} from './sportDataGateway';
import { buildPreferredAtmosphereLabUrl } from './atmosphereOrigin';
import {
  buildTodaySessionFromActiveProgram,
  subscribeSportInvalidation
} from './sportProgramResolve';
import MediaConnectionStudio from './MediaConnectionStudio';
import {
  captureLogicalViewport,
  fitUniformScale,
  STUDIO_PREVIEW_FAITHFUL
} from './stageViewport.js';
import { MEDIA_POLICIES, saveMediaConnectionPrefs } from './mediaConnectionPrefs';
import AtmosphereBootLoading from './boot/AtmosphereBootLoading.jsx';
import { exitViaOverlay } from './boot/atmosphereOverlayBridge.js';
import { isBootFlowLabMode, isCriticalBootReady, isExperimentalLoadingEnabled, markBootDone } from './boot/atmosphereBootFlags.js';
import './widgetRegistry';
import './atmosphereLab.css';
import '../../styles/calendar-scorebook.css';

/**
 * leaveLab — sortie du Lab. En overlay (R024) : fermeture sans navigation de page, sans handoff.
 * Hors overlay : navigation historique.
 */
function leaveLab(kind, href) {
  if (exitViaOverlay({ kind })) return;
  if (kind === 'exit') markBootDone();
  window.location.href = href;
}

export function AtmosphereLabRootInner({
  overlay = false,
  productionLock = false,
  productionSurface = null,
  sceneIdOverride = null,
  onSurfaceComplete = null,
  studioHost = false,
  onStudioExit = null
} = {}) {
  const hostedSurface =
    productionSurface === 'loading' || productionSurface === 'welcome' || productionSurface === 'lock'
      ? productionSurface
      : productionLock
        ? 'lock'
        : null;
  const productionHosted = Boolean(hostedSurface);
  const productionLockSurface = hostedSurface === 'lock';
  const productionWelcomeSurface = hostedSurface === 'welcome';
  const productionLoadingSurface = hostedSurface === 'loading';
  const { currentUser, isAuthenticated, loading: authLoading } = useAuth();
  const appLock = useAppLock();
  const {
    currentDate,
    changeSessionCalendarDate,
    activeProgram: liveActiveProgram,
    programs: livePrograms,
    isGymMode: liveIsGymMode,
    weekVariant: liveWeekVariant,
    updateData: updateWorkoutData,
    getDataSnapshot
  } = useWorkout();
  const sessionDateYmd = getDateStr(currentDate || new Date());
  const [pack, setPack] = useState(() => loadScenePack());
  const [dirty, setDirty] = useState(false);
  const [editMode, setEditMode] = useState(() => Boolean(studioHost));
  const [studioPreview, setStudioPreview] = useState('faithful'); // faithful | responsive
  const [logicalViewport, setLogicalViewport] = useState(null);
  const [stageScale, setStageScale] = useState(1);
  const [studioZoom, setStudioZoom] = useState(1);
  const [snapEnabledUi, setSnapEnabledUi] = useState(true);
  const [immersive, setImmersive] = useState(() => !studioHost);
  const [unlockAppearance, setUnlockAppearance] = useState(() => loadUnlockAppearance());
  const [emergencyPinOpen, setEmergencyPinOpen] = useState(false);
  const [lockForgotOpen, setLockForgotOpen] = useState(false);
  const bootFlow = !overlay && !productionHosted && !studioHost && isBootFlowLabMode();
  const [bootLayers, setBootLayers] = useState({
    immediate: 'pending',
    interactive: 'pending',
    media: 'pending',
    sport: 'pending'
  });
  const bootCriticalReady = !bootFlow || isCriticalBootReady(bootLayers);
  // Overlay transversal : retour réel au contexte Momentum (jamais un handoff, jamais d'auth accordée).
  const unlockMode = productionLockSurface
    ? 'production'
    : productionWelcomeSurface
      ? 'preview'
      : overlay || studioHost
        ? 'experimental'
        : resolveAtmosphereUnlockMode();
  const experimentalLock = unlockMode === 'experimental' || unlockMode === 'production';
  const sportHost = useAtmosphereSportHost();
  const mutationHostMode = sportHost?.mode || readAtmosphereMutationHostMode();
  const isolatedMutations = mutationHostMode !== 'none' || isIsolatedMutationHostEnabled();
  const canonicalMutate =
    typeof window !== 'undefined' &&
    Boolean(window.__ATM_EPHEMERAL_USER_DATA_DIR__) &&
    Boolean(isAuthenticated) &&
    new URLSearchParams(window.location.search).get('atmosphereCanonicalMutate') === '1';
  const loadingMetricsRef = useRef(null);
  if (!loadingMetricsRef.current) loadingMetricsRef.current = createLoadingMetricsCollector();

  useEffect(() => {
    loadingMetricsRef.current.mark('firstUseful');
  }, []);

  // STUDIO-01/02 — échelle uniforme pour aperçu fidèle (dimensions logiques fixes)
  useEffect(() => {
    if (!editMode || studioPreview !== 'faithful' || !logicalViewport) {
      setStageScale(1);
      return undefined;
    }
    const recompute = () => {
      const studioW = Math.min(400, window.innerWidth * 0.36);
      const availW = Math.max(120, window.innerWidth - studioW);
      const availH = Math.max(120, window.innerHeight - 104);
      const fit = fitUniformScale(logicalViewport.w, logicalViewport.h, availW, availH, 12);
      setStageScale(fit * studioZoom);
    };
    recompute();
    window.addEventListener('resize', recompute);
    return () => window.removeEventListener('resize', recompute);
  }, [editMode, studioPreview, logicalViewport, studioZoom]);

  useEffect(() => {
    // MUT-07 : charger les helpers d’isolation / assertions toujours (lecture seule).
    // Les wipes / mutations restent refusés hors scope atm-iso-* + isolation OK.
    if (typeof window === 'undefined') return undefined;
    let cancelled = false;
    import('./chromiumIsolatedMutationProbe.js')
      .then(() => {
        if (!cancelled) {
          window.__ATM_MUTATION_PROBE_READY__ = true;
          window.__ATM_MUTATION_HOST_ACTIVE__ = Boolean(isolatedMutations);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isolatedMutations]);

  useEffect(() => {
    const onForgot = () => setLockForgotOpen(true);
    window.addEventListener('momentum:atmosphere-lock-forgot', onForgot);
    return () => window.removeEventListener('momentum:atmosphere-lock-forgot', onForgot);
  }, []);

  const runEmergencyUnlock = useCallback(async () => {
    const decision = await beginCanonicalUnlock({
      appLock,
      isAuthenticated: Boolean(isAuthenticated),
      mode: unlockMode === 'off' ? 'preview' : unlockMode,
      previewOnly: unlockMode !== 'experimental' && unlockMode !== 'production',
      intent: 'emergency',
      treatAsLockScreen: true
    });
    if (decision.action === 'preview-ok') {
      // Quitter le Lab ≠ contourner App Lock : sortie lab seulement
      if (productionLockSurface) return;
      executeAuthorizedExit('navigate-home', { reason: 'lab-exit-not-security-bypass' });
      return;
    }
    if (decision.action === 'require-auth') {
      if (productionLockSurface) return;
      window.location.href = '/?returnAtmosphere=1';
      return;
    }
    if (decision.action === 'show-pin') {
      setEmergencyPinOpen(true);
      return;
    }
    if (decision.action === 'navigate-home') {
      if (productionWelcomeSurface) {
        onSurfaceComplete?.();
        return;
      }
      if (productionLockSurface) {
        await appLock?.unlockWithoutCode?.();
        return;
      }
      executeAuthorizedExit('navigate-home', { reason: 'emergency-no-code' });
    }
  }, [appLock, isAuthenticated, unlockMode, productionLockSurface, productionWelcomeSurface, onSurfaceComplete]);
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [bgIndex, setBgIndex] = useState(0);
  const [fading, setFading] = useState(false);
  const [palette, setPalette] = useState(defaultPalette());
  const [fps, setFps] = useState('—');
  const [lyricsDiag, setLyricsDiag] = useState(null);
  const [previewPlayback, setPreviewPlayback] = useState(null);
  const [pageVisible, setPageVisible] = useState(
    typeof document === 'undefined' ? true : document.visibilityState === 'visible'
  );
  const [autoReason, setAutoReason] = useState('active');
  const [wallCatalog, setWallCatalog] = useState(null);
  const [crossfading, setCrossfading] = useState(false);
  const [dirtyPrompt, setDirtyPrompt] = useState(null); // close | exit | null
  const [baselinePack, setBaselinePack] = useState(() => loadScenePack());
  const [sportFixture, setSportFixture] = useState(() => createAtmosphereSportFixture());
  const [sportBundle, setSportBundle] = useState(null);

  const undoRef = useRef(createUndoStack());
  const packRef = useRef(null);
  const wallTrackKeyRef = useRef('');
  const habitualIdsRef = useRef(null);
  const stageRef = useRef(null);

  packRef.current = pack;
  const scene = (() => {
    const chosen =
      sceneIdOverride && (pack.scenes || []).find((item) => item.id === sceneIdOverride);
    const base = chosen || getActiveScene(pack);
    if (!productionLoadingSurface || !base) return base;
    return {
      ...base,
      items: (base.items || []).filter((item) => item.type !== 'unlockButton')
    };
  })();
  const undoGesture = {
    begin: () => undoRef.current.beginGesture(packRef.current),
    end: () => undoRef.current.endGesture()
  };
  const labFlags = pack.labFlags || {};

  const {
    audioAllowed,
    audioLevel,
    audioBands,
    audioStatusLabel,
    nativeMeta,
    toggleAudioConsent
  } = useAtmosphereAudioCapture({
    pageVisible,
    simAudio: Boolean(labFlags.simAudio)
  });

  const {
    snapshot,
    setSnapshot,
    bridgeStatus,
    controlAllowed,
    lastCommandError,
    coverHistory,
    setCoverHistory,
    clockSnap,
    clockRef,
    mediaPrefs,
    setMediaPrefs,
    mediaStudioOpen,
    setMediaStudioOpen,
    selected,
    mode,
    isLive,
    onCommand,
    toggleConsent
  } = useAtmosphereMediaBridge({
    forceMock: Boolean(labFlags.forceMock),
    pageVisible,
    editMode,
    audioAllowed
  });

  useEffect(() => {
    try {
      window.__ATM_AUDIO_NATIVE__ = {
        allowed: audioAllowed,
        sim: Boolean(labFlags.simAudio),
        status: audioStatusLabel,
        level: audioLevel,
        native: nativeMeta || null,
        sourceLabel: labFlags.simAudio
          ? 'sim'
          : nativeMeta?.fresh
            ? String(nativeMeta.source || '').includes('process')
              ? 'real-process'
              : String(nativeMeta.source || '').includes('loopback')
                ? 'real-loopback'
                : 'real'
            : audioAllowed
              ? 'waiting'
              : 'idle',
        captureKind: labFlags.simAudio
          ? 'simulation'
          : !audioAllowed
            ? 'off'
            : !nativeMeta?.fresh
              ? nativeMeta?.silence
                ? 'silence'
                : 'waiting'
              : String(nativeMeta.source || '').includes('process')
                ? 'app-process'
                : 'output-loopback'
      };
    } catch {
      /* ignore */
    }
  }, [audioAllowed, audioLevel, audioStatusLabel, labFlags.simAudio, nativeMeta]);

  // LOAD-09 — après déclaration bridgeStatus / sportBundle / selected (évite TDZ)
  useEffect(() => {
    const evalProgress = evaluateLoadingProgressFromLab({
      authLoading,
      isAuthenticated,
      bridgeStatus,
      sportMode: sportBundle?.mode,
      mediaReady: Boolean(selected?.title || selected?.sourceAppId),
      unlockReady: true,
      backgroundReady: true,
      clockReady: true
    });
    if (evalProgress.progress.ready) {
      loadingMetricsRef.current.mark('shellReady');
    }
    setBootLayers((prev) =>
      JSON.stringify(prev) === JSON.stringify(evalProgress.layers) ? prev : evalProgress.layers
    );
    if (bootFlow && isCriticalBootReady(evalProgress.layers)) {
      loadingMetricsRef.current.mark('bootCriticalReady');
    }
    if (typeof window !== 'undefined') {
      window.__ATM_LOADING_METRICS__ = {
        ...loadingMetricsRef.current.snapshot(),
        layers: evalProgress.layers,
        progress: evalProgress.progress,
        bootGateReady: !bootFlow || isCriticalBootReady(evalProgress.layers)
      };
    }
  }, [authLoading, isAuthenticated, bridgeStatus, sportBundle?.mode, selected?.title, selected?.sourceAppId, bootFlow]);
  const flags = labFlags;

  const commitPack = useCallback((next, { recordUndo = true, coalesceKey = null } = {}) => {
    if (recordUndo) undoRef.current.push(pack, { coalesceKey });
    setPack(next);
    setDirty(true);
  }, [pack]);

  const inspectCoalesceKey = useCallback(
    (nextScene) => {
      if (!selectedItemId) return 'scene';
      const prevScene = pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
      const prevItem = prevScene?.items?.find((i) => i.id === selectedItemId);
      const nextItem = nextScene?.items?.find((i) => i.id === selectedItemId);
      const keys = new Set([
        ...Object.keys(prevItem?.props || {}),
        ...Object.keys(nextItem?.props || {})
      ]);
      const changed = [];
      for (const k of keys) {
        if (JSON.stringify(prevItem?.props?.[k]) !== JSON.stringify(nextItem?.props?.[k])) changed.push(k);
      }
      if (prevItem && nextItem) {
        for (const g of ['x', 'y', 'w', 'h', 'zIndex']) {
          if (prevItem[g] !== nextItem[g]) changed.push(g);
        }
      }
      return `inspect:${selectedItemId}:${changed.sort().join(',') || 'touch'}`;
    },
    [pack, selectedItemId]
  );

  const changeSceneCoalesced = useCallback(
    (nextScene, coalesceKey = null) => {
      commitPack(
        {
          ...pack,
          scenes: pack.scenes.map((s) =>
            s.id === nextScene.id ? { ...nextScene, _userEdited: true } : s
          )
        },
        { coalesceKey: coalesceKey || inspectCoalesceKey(nextScene) }
      );
    },
    [commitPack, pack, inspectCoalesceKey]
  );

  useEffect(() => {
    const userId = currentUser?.id || null;
    bindScenePackUser(userId);
    if (!userId || dirty) return undefined;
    const next = loadScenePack({ userId });
    setPack(next);
    setBaselinePack(next);
    return undefined;
  }, [currentUser?.id]);

  useEffect(() => {
    const reload = () => {
      if (dirty) return;
      const userId = currentUser?.id || null;
      const next = loadScenePack({ userId });
      setPack(next);
      setBaselinePack(next);
    };
    window.addEventListener('momentum:atmosphere-scenes', reload);
    window.addEventListener('storage', reload);
    return () => {
      window.removeEventListener('momentum:atmosphere-scenes', reload);
      window.removeEventListener('storage', reload);
    };
  }, [currentUser?.id, dirty]);

  useEffect(() => {
    if (!studioHost) return undefined;
    const logical = captureLogicalViewport(window);
    setLogicalViewport(logical);
    setStudioPreview('faithful');
    setEditMode(true);
    setImmersive(false);
    return undefined;
  }, [studioHost]);

  useEffect(() => {
    if (!productionHosted) return undefined;
    setEditMode(false);
    setImmersive(true);
    return undefined;
  }, [productionHosted]);

  // Preuve Chromium / lab probes : appliquer un pack sans reload (R025+).
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    window.__ATM_APPLY_PACK__ = (next) => {
      if (!next || typeof next !== 'object') return false;
      setPack(next);
      setDirty(true);
      try {
        saveScenePack(next, { userId: currentUser?.id || null });
      } catch {
        /* ignore */
      }
      return true;
    };
    window.__ATM_SET_COVER_HISTORY__ = (items) => {
      if (!Array.isArray(items)) return false;
      setCoverHistory(items.slice(0, 16));
      return true;
    };
    window.__ATM_SET_EDIT_MODE__ = (on) => {
      setEditMode(Boolean(on));
      if (on) setImmersive(false);
      return true;
    };
    return () => {
      delete window.__ATM_APPLY_PACK__;
      delete window.__ATM_SET_COVER_HISTORY__;
      delete window.__ATM_SET_EDIT_MODE__;
    };
  }, [currentUser?.id]);

  const persist = useCallback(() => {
    const saved = saveScenePack(pack, { userId: currentUser?.id || null });
    setDirty(false);
    setBaselinePack(saved);
    return saved;
  }, [pack, currentUser?.id]);

  const requestCloseStudio = useCallback(() => {
    if (dirty) {
      setDirtyPrompt('close');
      return;
    }
    setEditMode(false);
    setImmersive(true);
    setSelectedItemId(null);
    if (studioHost) onStudioExit?.();
  }, [dirty, studioHost, onStudioExit]);

  const requestExitLab = useCallback(() => {
    if (dirty) {
      setDirtyPrompt('exit');
      return;
    }
    if (studioHost) {
      onStudioExit?.();
      return;
    }
    leaveLab('exit', '/');
  }, [dirty, studioHost, onStudioExit]);

  const discardAndClose = useCallback(() => {
    setPack(baselinePack);
    setDirty(false);
    setDirtyPrompt(null);
    setEditMode(false);
    setImmersive(true);
    setSelectedItemId(null);
  }, [baselinePack]);

  const advanceWallpaper = useCallback(
    (reason = 'manual') => {
      const ids = scene?.background?.mediaIds || [];
      if (ids.length < 2) return;
      const modeBg = scene?.background?.mode || 'rotate';
      setCrossfading(true);
      setFading(true);
      window.setTimeout(() => {
        setBgIndex((i) => nextRotationIndex(i, ids.length, { mode: modeBg === 'shuffle' ? 'shuffle' : 'rotate' }));
        setFading(false);
        window.setTimeout(() => setCrossfading(false), 50);
      }, 160);
      void reason;
    },
    [scene?.background?.mediaIds, scene?.background?.mode]
  );

  useEffect(() => {
    let cancelled = false;
    loadWallpaperCatalog({ userId: currentUser?.id || null }).then((c) => {
      if (!cancelled) setWallCatalog(c);
    });
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id]);

  useEffect(() => {
    let cancelled = false;
    let timer = null;
    let attempt = 0;
    const identity = {
      currentUser,
      isAuthenticated: mutationHostMode === 'idb-isolated' ? true : isAuthenticated,
      authLoading: mutationHostMode === 'idb-isolated' ? false : authLoading,
      forceScopeKey: mutationHostMode === 'idb-isolated' ? isolatedIdbMutationAuth().scopeKey : null
    };
    const run = () => {
      loadAtmosphereSportBundle(sessionDateYmd, identity).then((bundle) => {
        if (cancelled) return;
        let next = bundle;
        // Parité Aujourd’hui : préférer le programme live React (même source que TodayTab)
        // plutôt qu’un activeProgram IDB éventuellement tronqué / snapshot repos.
        // Jamais sur host IDB isolé (atm-iso-*) — ne pas mélanger le programme du compte courant.
        if (
          mutationHostMode !== 'idb-isolated' &&
          next?.mode === 'canonical-readonly' &&
          next?.data &&
          liveActiveProgram &&
          typeof liveActiveProgram === 'object'
        ) {
          const liveCtx = {
            activeProgram: liveActiveProgram,
            programs: Array.isArray(livePrograms) ? livePrograms : [],
            isGymMode: Boolean(liveIsGymMode),
            weekVariant: liveWeekVariant || 'A',
            source: 'WorkoutContext-live'
          };
          const session = buildTodaySessionFromActiveProgram(next.data, sessionDateYmd, liveCtx);
          next = {
            ...next,
            session,
            programContext: {
              ...(next.programContext || {}),
              source: liveCtx.source,
              programId: liveActiveProgram.id || null,
              programName: liveActiveProgram.name || null,
              programCount: liveCtx.programs.length,
              weekVariant: liveCtx.weekVariant,
              isGymMode: liveCtx.isGymMode
            }
          };
        }
        setSportBundle(next);
        try {
          window.__ATM_SPORT_BUNDLE__ = {
            mode: next?.mode,
            availability: next?.availability,
            scopeKey: next?.scopeKey,
            error: next?.error,
            origin: next?.origin,
            identity: next?.identity,
            coverage: next?.coverage || null,
            programContext: next?.programContext || null,
            sessionName: next?.session?.programName || null,
            sessionSource: next?.session?.source || null,
            sessionProgress: next?.session?.progress || null,
            sessionRestDay: next?.session?.restDay ?? null,
            sessionContextMissing: next?.session?.contextMissing ?? null,
            sessionDate: next?.session?.date || sessionDateYmd,
            sessionExerciseCount: next?.session?.exercises?.length ?? null
          };
        } catch {
          /* ignore */
        }
        // Pas de polling permanent : retries courts uniquement pendant authLoading / init
        if (
          (next?.mode === 'loading' || next?.availability === 'loading') &&
          attempt < 8
        ) {
          attempt += 1;
          timer = window.setTimeout(run, 400 + attempt * 200);
        }
      });
    };
    run();
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        attempt = 0;
        run();
      }
    };
    const exportDiag = async () => {
      const diag = await buildAtmosphereSportDiagnosticExport(identity, 'atmosphere');
      try {
        window.__ATM_SPORT_DIAG__ = diag;
        console.info('[Atmosphere] diagnostic sport', diag);
      } catch {
        /* ignore */
      }
      return diag;
    };
    window.__ATM_EXPORT_SPORT_DIAG__ = exportDiag;
    const onRetry = () => {
      attempt = 0;
      run();
    };
    window.addEventListener('atm-sport-retry', onRetry);
    document.addEventListener('visibilitychange', onVis);
    const unsubInvalidate = subscribeSportInvalidation(() => {
      attempt = 0;
      run();
    });
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('atm-sport-retry', onRetry);
      unsubInvalidate?.();
      try {
        delete window.__ATM_EXPORT_SPORT_DIAG__;
      } catch {
        /* ignore */
      }
    };
  }, [
    currentUser,
    isAuthenticated,
    authLoading,
    sessionDateYmd,
    liveActiveProgram,
    livePrograms,
    liveIsGymMode,
    liveWeekVariant,
    mutationHostMode
  ]);

  const persistIsolatedWidgetChange = useCallback(
    (next) => {
      setSportFixture(next);
      const harness = sportHost?.harness;
      if (canonicalMutate && typeof updateWorkoutData === 'function') {
        const ymdCanon = next?.session?.date || sessionDateYmd;
        const sessCanon = next?.session;
        if (sessCanon && (sessCanon.status === 'saved' || sessCanon.status === 'modified')) {
          void (async () => {
            const snap = (typeof getDataSnapshot === 'function' ? getDataSnapshot() : null) || {};
            const checked = { ...(snap.checkedExercises || {}) };
            const reps = { ...(snap.reps || {}) };
            for (const ex of sessCanon.exercises || []) {
              const key = `${ymdCanon}_${ex.id}`;
              if (ex.checked) checked[key] = true;
              const totalReps = Array.isArray(ex.sets)
                ? ex.sets.reduce((acc, s) => acc + (Number(s.reps) || 0), 0)
                : 0;
              if (totalReps) reps[key] = String(totalReps);
            }
            await updateWorkoutData({ ...snap, checkedExercises: checked, reps });
            if (sessCanon.status === 'saved' && window.__QUIET_QUEST__?.awardSportSessionXp) {
              await window.__QUIET_QUEST__.awardSportSessionXp({
                dateStr: ymdCanon,
                amount: 10,
                sourceKey: 'session',
                origin: 'atmosphere-canonical'
              });
            }
          })();
        }
        return;
      }
      if (!isolatedMutations || !harness) return;
      const ymd = next?.session?.date || sessionDateYmd;
      const sess = next?.session;
      if (sess && (sess.status === 'saved' || sess.status === 'modified')) {
        void (async () => {
          for (const ex of sess.exercises || []) {
            if (ex.checked && typeof harness.toggleCheck === 'function') {
              await harness.toggleCheck(ymd, ex.id, true);
            }
            const reps = Array.isArray(ex.sets)
              ? ex.sets.reduce((acc, s) => acc + (Number(s.reps) || 0), 0)
              : 0;
            if (reps && typeof harness.setReps === 'function') {
              await harness.setReps(ymd, ex.id, reps);
            }
            const weight = Array.isArray(ex.sets) ? ex.sets.find((s) => s.weight != null)?.weight : null;
            if (weight != null && typeof harness.setWeight === 'function') {
              await harness.setWeight(ymd, ex.id, weight);
            }
          }
          if (sess.status === 'saved' && typeof harness.noteSessionXp === 'function') {
            await harness.noteSessionXp(ymd, 10, { quietQuestUserId: null });
          }
        })();
      }
      // Défis : écriture ABSOLUE du progress UI (pas delta). Cause R030 +2 =
      // optimiste UI (+1) puis bumpChallenge(delta) qui ré-additionnait sur IDB.
      if (Array.isArray(next?.challenges) && typeof harness.setChallengeProgress === 'function') {
        for (const c of next.challenges) {
          if (c.mode !== 'manual') continue;
          void harness.setChallengeProgress(c.id, Number(c.progress) || 0);
        }
      }
      if (next?.gtg && typeof harness.gtgAddPass === 'function') {
        const prevEx = sportFixture?.gtg?.exercises || sportBundle?.gtg?.exercises || [];
        for (const ex of next.gtg.exercises || []) {
          const before = prevEx.find((x) => String(x.id) === String(ex.id));
          if ((ex.doneSlots || 0) > (before?.doneSlots || 0)) {
            void harness.gtgAddPass(ymd, ex.id, 1);
          }
        }
      }
    },
    [isolatedMutations, canonicalMutate, sportHost, sessionDateYmd, sportFixture, sportBundle, updateWorkoutData, getDataSnapshot]
  );

  const handleRequestExceptional = useCallback(() => {
    const harness = sportHost?.harness;
    const ymd = sessionDateYmd;
    const row = {
      id: `ex-x-${Date.now()}`,
      name: 'Exceptionnel',
      type: 'reps',
      series: 1,
      repsPerSeries: [8]
    };
    if (isolatedMutations && harness?.addExceptional) {
      void harness.addExceptional(ymd, row);
    }
  }, [isolatedMutations, sportHost, sessionDateYmd]);

  const handleSessionDateChange = useCallback(
    (ymd) => {
      const next = new Date(`${ymd}T12:00:00`);
      if (Number.isNaN(next.getTime())) return;
      changeSessionCalendarDate(next);
      try {
        window.__ATM_SESSION_DATE__ = { ymd, at: Date.now() };
      } catch {
        /* ignore */
      }
    },
    [changeSessionCalendarDate]
  );

  useEffect(() => {
    const onVis = () => setPageVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target && e.target.tagName) || '';
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable;
      if (e.key === ',' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setEditMode((v) => !v);
        setImmersive(false);
      }
      if (e.key === 'Escape') {
        if (dirtyPrompt) {
          setDirtyPrompt(null);
          return;
        }
        if (selectedItemId && editMode) {
          setSelectedItemId(null);
          return;
        }
        if (editMode) {
          e.preventDefault();
          requestCloseStudio();
          return;
        }
        setImmersive(true);
      }
      if (e.key === '.' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setImmersive((v) => !v);
      }
      if (e.key === 's' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        persist();
      }
      if (e.key === 'z' && (e.metaKey || e.ctrlKey) && editMode && !typing) {
        e.preventDefault();
        if (e.shiftKey) {
          setPack((p) => undoRef.current.redo(p));
        } else {
          setPack((p) => undoRef.current.undo(p));
        }
        setDirty(true);
      }
      if (e.key === 'y' && (e.metaKey || e.ctrlKey) && editMode && !typing) {
        e.preventDefault();
        setPack((p) => undoRef.current.redo(p));
        setDirty(true);
      }
      if (
        editMode &&
        !typing &&
        selectedItemId &&
        ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 0.02 : 0.005;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        const sc = getActiveScene(pack);
        commitPack({
          ...pack,
          scenes: pack.scenes.map((s) =>
            s.id !== sc.id
              ? s
              : {
                  ...s,
                  items: s.items.map((it) =>
                    it.id === selectedItemId && !it.locked
                      ? {
                          ...it,
                          x: Math.min(1, Math.max(0, it.x + dx)),
                          y: Math.min(1, Math.max(0, it.y + dy))
                        }
                      : it
                  )
                }
          )
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editMode, selectedItemId, pack, commitPack, persist, dirtyPrompt, requestCloseStudio]);

  /* media bridge + clock → useAtmosphereMediaBridge */

  /* audio capture → useAtmosphereAudioCapture */

  // Palette / wallpaper catalog
  const mediaIds = scene?.background?.mediaIds || ['w201'];
  const bgId = mediaIds[bgIndex % Math.max(1, mediaIds.length)] || 'w201';
  const bg = resolveWallpaperEntry(bgId, wallCatalog) || FALLBACK_BG;

  useEffect(() => {
    let cancelled = false;
    const coverSrc = selected?.thumbnailDataUrl || null;
    const wallSrc = bg.type === 'image' ? bg.src : null;
    const src = coverSrc || wallSrc;
    const sourceKind = coverSrc ? 'cover' : wallSrc ? 'wallpaper' : 'none';
    const ac = new AbortController();
    extractPaletteFromUrl(src, { signal: ac.signal, mode: scene?.colors?.mode || 'adaptive' }).then(
      (p) => {
        if (!cancelled) setPalette({ ...p, sourceKind });
      }
    );
    return () => {
      cancelled = true;
      ac.abort();
    };
  }, [bg, selected?.thumbnailDataUrl, selected?.thumbnailHash, scene?.colors?.mode]);

  useEffect(() => {
    const harmony = scene?.colors?.harmony || 'natural';
    const bgKind = scene?.background?.kind || scene?.background?.type || null;
    const localBg = estimateLocalBg({
      widgetId: 'scene-root',
      sceneBgKind:
        bgKind === 'video' || bgKind === 'clip'
          ? 'video'
          : palette?.bgLuminance != null
            ? null
            : bgKind === 'color' && palette?.dominantIsLight
              ? 'light'
              : 'dark',
      sceneBgLuminance: palette?.bgLuminance ?? null,
      edgeIntensity: scene?.items?.find((i) => i.type === 'edge')?.props?.intensity ?? 0
    });
    const roles = resolveColorRoles(palette, {
      harmony,
      localBg: localBg === 'unknown' ? null : localBg
    });
    document.documentElement.style.setProperty('--atm-accent', roles.accent);
    document.documentElement.style.setProperty('--atm-text', roles.text);
    document.documentElement.style.setProperty('--atm-muted', roles.textMuted);
    document.documentElement.style.setProperty('--atm-surface', roles.surface);
    document.documentElement.style.setProperty('--atm-edge', roles.halo);
    document.documentElement.style.setProperty('--atm-role-core', roles.core);
    document.documentElement.style.setProperty('--atm-role-halo', roles.halo);
    document.documentElement.style.setProperty('--atm-role-reflect', roles.reflect);
    document.documentElement.style.setProperty('--atm-role-shadow', roles.shadow);
    document.documentElement.style.setProperty(
      '--atm-lyrics-active',
      palette.lyricsActive || roles.lyricsActive
    );
    document.documentElement.style.setProperty(
      '--atm-lyrics-previous',
      palette.lyricsPrevious || roles.lyricsSecondary
    );
    document.documentElement.style.setProperty(
      '--atm-lyrics-next',
      palette.lyricsNext || roles.lyricsSecondary
    );
    document.documentElement.style.setProperty(
      '--atm-lyrics-highlight',
      palette.lyricsHighlight || roles.accent
    );
    document.documentElement.style.setProperty(
      '--atm-lyrics-shadow',
      palette.lyricsShadow || roles.shadow
    );
    document.documentElement.style.setProperty('--atm-lyrics-secondary', roles.lyricsSecondary);
    notePaletteMotion(`${roles.accent}|${roles.surface}|${harmony}`);
  }, [palette, scene?.colors?.harmony]);

  useEffect(() => {
    if (!pageVisible) return undefined;
    let frames = 0;
    let last = performance.now();
    let raf = 0;
    const loop = (ts) => {
      frames += 1;
      if (ts - last >= 1000) {
        setFps(`${frames}`);
        frames = 0;
        last = ts;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [pageVisible]);

  // Wallpaper rotation
  useEffect(() => {
    const sec = Number(scene?.background?.rotationSec) || 0;
    const modeBg = scene?.background?.mode || 'fixed';
    if (sec <= 0 || modeBg === 'fixed' || mediaIds.length < 2) return undefined;
    const id = window.setInterval(() => {
      setFading(true);
      window.setTimeout(() => {
        setBgIndex((i) => {
          if (modeBg === 'shuffle') {
            let n = i;
            for (let k = 0; k < 8 && n === i; k += 1) n = Math.floor(Math.random() * mediaIds.length);
            return n;
          }
          return (i + 1) % mediaIds.length;
        });
        setFading(false);
      }, 180);
    }, sec * 1000);
    return () => window.clearInterval(id);
  }, [scene?.background?.rotationSec, scene?.background?.mode, mediaIds.length]);

  // Motion Engine — playback / track / reduced (pas de 2e horloge)
  useEffect(() => {
    const playing = selected?.state === 'playing';
    const paused = selected?.state === 'paused';
    notePlaybackMotion({
      playback: playing ? 'playing' : paused ? 'paused' : 'idle',
      trackKey: selected
        ? `${selected.title || ''}|${selected.artist || ''}|${selected.thumbnailHash || ''}`
        : null
    });
  }, [selected?.state, selected?.title, selected?.artist, selected?.thumbnailHash]);

  useEffect(() => {
    noteReducedMotion(Boolean(scene?.motion?.reduced));
  }, [scene?.motion?.reduced]);

  // Auto scene rules
  useEffect(() => {
    if (editMode || pack.labFlags?.manualSceneLock) return;
    const playing = selected?.state === 'playing';
    if (playing && pack.onPlaySceneId && pack.activeSceneId !== pack.onPlaySceneId) {
      habitualIdsRef.current = pack.activeSceneId;
      setPack((p) => ({ ...p, activeSceneId: p.onPlaySceneId }));
      setAutoReason('on_play');
    } else if (!playing && habitualIdsRef.current && pack.activeSceneId === pack.onPlaySceneId) {
      const prev = habitualIdsRef.current;
      habitualIdsRef.current = null;
      setPack((p) => ({ ...p, activeSceneId: prev }));
      setAutoReason('return_previous');
    }
  }, [selected?.state, pack.onPlaySceneId, pack.activeSceneId, editMode, pack.labFlags?.manualSceneLock]);

  const effectiveBg = useMemo(() => {
    const policy = scene?.background?.musicPolicy || 'keep';
    const pausePolicy = scene?.background?.pausePolicy || 'keep';
    const playing = selected?.state === 'playing';
    const habitual = { ...bg, phase: 'habitual', authorized: true };
    if (!playing && pausePolicy === 'revert') return habitual;
    if (policy === 'cover' && selected?.thumbnailDataUrl && (playing || pausePolicy === 'keep')) {
      return {
        id: 'cover',
        type: 'cover',
        label: 'Pochette',
        phase: playing ? 'music' : 'keep',
        authorized: true
      };
    }
    if (policy === 'musicDistinct' && playing) {
      const distinct = resolveWallpaperEntry('w264', wallCatalog) || FALLBACK_BG;
      return { ...distinct, phase: 'music', authorized: true };
    }
    if (policy === 'generative' && playing) {
      return { id: 'generative', type: 'generative', label: 'Génératif', phase: 'music', authorized: true };
    }
    return playing ? { ...bg, phase: 'keep', authorized: true } : habitual;
  }, [
    bg,
    scene?.background?.musicPolicy,
    scene?.background?.pausePolicy,
    selected?.thumbnailDataUrl,
    selected?.state,
    wallCatalog
  ]);

  // Changement de fond à chaque musique (ref dédiée — ne pas confondre avec cover history)
  useEffect(() => {
    const policy = scene?.background?.advancePolicy || 'interval';
    if (policy !== 'track' && policy !== 'click-or-track') return;
    if (!selected?.title && !selected?.artist) return;
    const key = `${selected?.title || ''}|${selected?.artist || ''}|${selected?.album || ''}`;
    if (!key) return;
    if (!wallTrackKeyRef.current) {
      wallTrackKeyRef.current = key;
      return;
    }
    if (key === wallTrackKeyRef.current) return;
    wallTrackKeyRef.current = key;
    if (mediaIds.length > 1) advanceWallpaper('track');
  }, [
    selected?.title,
    selected?.artist,
    selected?.album,
    scene?.background?.advancePolicy,
    mediaIds.length,
    advanceWallpaper
  ]);

  /* onCommand / consents → media+audio hooks */
  const timeline = clockSnap || { positionMs: null, durationMs: null, reliable: false };
  const gen = trackGeneration(selected);

  const changeScene = (nextScene) => {
    commitPack({
      ...pack,
      scenes: pack.scenes.map((s) =>
        s.id === nextScene.id ? { ...nextScene, _userEdited: true } : s
      )
    });
  };

  const patchSelectedGeometry = useCallback(
    (itemId, partial) => {
      const sc = getActiveScene(pack);
      commitPack({
        ...pack,
        scenes: pack.scenes.map((s) =>
          s.id !== sc.id
            ? s
            : {
                ...s,
                items: s.items.map((it) =>
                  it.id === itemId && !it.locked ? { ...it, ...partial } : it
                )
              }
        )
      });
    },
    [commitPack, pack]
  );

  return (
    <div
      className="atm-lab"
      data-testid="atmosphere-lab-root"
      data-palette-mode={palette?.mode || 'default'}
      data-palette-source={palette?.sourceKind || 'default'}
      data-immersive={immersive && !editMode ? '1' : '0'}
      data-panel={editMode ? '1' : '0'}
      data-edit={editMode ? '1' : '0'}
      data-studio-preview={editMode ? studioPreview : undefined}
      data-production-lock={productionLockSurface ? '1' : '0'}
      data-production-surface={hostedSurface || undefined}
      data-studio-host={studioHost ? '1' : '0'}
      data-testid-lock={productionLockSurface ? 'atmosphere-production-lock' : undefined}
    >
      <AtmosphereStage
        scene={scene}
        stageRef={stageRef}
        editMode={editMode}
        selectedItemId={selectedItemId}
        onSelectItem={setSelectedItemId}
        onMoveItem={patchSelectedGeometry}
        onResizeItem={patchSelectedGeometry}
        onGestureStart={undoGesture.begin}
        onGestureEnd={undoGesture.end}
        studioPreview={studioPreview}
        logicalViewport={logicalViewport}
        stageScale={stageScale}
        snapEnabled={
          snapEnabledUi &&
          (studioPreview === STUDIO_PREVIEW_FAITHFUL || studioPreview === 'responsive')
        }
        onItemPropsChange={(itemId, propsPartial) => {
          const sc = getActiveScene(pack);
          if (!sc) return;
          commitPack({
            ...pack,
            scenes: pack.scenes.map((s) =>
              s.id !== sc.id
                ? s
                : {
                    ...s,
                    items: s.items.map((it) =>
                      it.id === itemId
                        ? { ...it, props: { ...it.props, ...propsPartial } }
                        : it
                    )
                  }
            )
          });
        }}
        backgroundNode={
          <LabBackground
            bg={effectiveBg}
            appearance={scene?.background}
            coverUrl={selected?.thumbnailDataUrl}
            fading={
              fading ||
              (scene?.background?.pausePolicy === 'dim' && selected?.state === 'paused')
            }
            crossfading={crossfading}
            motionProfile={scene?.motion?.profile || 'balanced'}
            pageVisible={pageVisible}
            onBgClick={
              !editMode &&
              (scene?.background?.advancePolicy === 'click' ||
                scene?.background?.advancePolicy === 'click-or-track')
                ? () => advanceWallpaper('click')
                : undefined
            }
          />
        }
        selectedMedia={selected}
        timeline={timeline}
        trackGeneration={gen}
        bridgeMode={mode}
        controlAllowed={controlAllowed}
        onCommand={onCommand}
        onRequestConsent={toggleConsent}
        lastCommandError={lastCommandError}
        coverHistory={coverHistory}
        audioLevel={audioLevel}
        audioBands={audioBands}
        audioSourceLabel={
          flags.simAudio
            ? 'sim'
            : nativeMeta?.fresh
              ? String(nativeMeta.source || '').includes('process')
                ? 'real-process'
                : String(nativeMeta.source || '').includes('loopback')
                  ? 'real-loopback'
                  : 'real'
              : audioAllowed
                ? 'waiting'
                : 'idle'
        }
        pageVisible={pageVisible}
        palette={palette}
        lyricsDiagSink={setLyricsDiag}
        previewPlayback={editMode ? previewPlayback : null}
        sportFixture={sportFixture}
        onSportFixtureChange={persistIsolatedWidgetChange}
        onRequestExceptional={handleRequestExceptional}
        sessionDateYmd={sessionDateYmd}
        onSessionDateChange={handleSessionDateChange}
        sportBundle={
          isolatedMutations && sportBundle
            ? {
                ...sportBundle,
                auth: {
                  ...(mutationHostMode === 'idb-isolated'
                    ? isolatedIdbMutationAuth()
                    : isolatedMutationAuth()),
                  liveGate: sportBundle.auth,
                  privacyLocked: Boolean(sportHost?.privacyLocked),
                  allowSensitiveRead: sportHost?.allowSensitiveRead !== false
                },
                // UNLOCK-20 : masquer données si App Lock actif
                ...(sportHost?.privacyLocked
                  ? { session: null, challenges: null, gtg: null, data: null, privacyRedacted: true }
                  : {})
              }
            : sportHost?.privacyLocked && sportBundle
              ? {
                  ...sportBundle,
                  session: null,
                  challenges: null,
                  gtg: null,
                  data: null,
                  privacyRedacted: true,
                  auth: { ...sportBundle.auth, privacyLocked: true, canMutate: false, allowPersist: false }
                }
              : canonicalMutate && sportBundle
                ? {
                    ...sportBundle,
                    auth: {
                      ...(sportBundle.auth || {}),
                      canMutate: true,
                      allowPersist: true,
                      reason: 'canonical-ephemeral-isolated-account'
                    }
                  }
                : sportBundle
        }
        onOpenMediaConnection={() => setMediaStudioOpen(true)}
        unlockAppearance={unlockAppearance}
        appLock={appLock}
        isAuthenticated={Boolean(isAuthenticated)}
        onRequireAuth={() => {
          if (productionLockSurface) return;
          leaveLab('require-auth', '/?returnAtmosphere=1');
        }}
        unlockPreviewOnly={
          productionWelcomeSurface || (unlockMode !== 'experimental' && unlockMode !== 'production')
        }
        unlockReady={productionLoadingSurface ? false : bootCriticalReady}
        unlockIntent={overlay && !productionLockSurface ? 'return-context' : 'unlock'}
        unlockForceMode={
          productionLockSurface
            ? 'production'
            : productionWelcomeSurface
              ? 'preview'
              : overlay || studioHost
                ? 'experimental'
                : null
        }
        unlockStayInPlace={productionLockSurface || productionWelcomeSurface}
        onUnlockComplete={
          productionWelcomeSurface
            ? () => onSurfaceComplete?.()
            : undefined
        }
      />
      {productionLockSurface && !appLock?.lockReady ? (
        <div
          className="atm-production-unsecured-badge"
          data-testid="atm-unsecured-badge"
          role="status"
        >
          Écran immersif — aucune protection par code
        </div>
      ) : null}
      {productionWelcomeSurface &&
      !(scene?.items || []).some((item) => item.type === 'unlockButton' && item.visible !== false) ? (
        <div className="atm-production-lock-fallback-pin" data-testid="atm-production-welcome-enter">
          <button
            type="button"
            data-testid="atm-production-welcome-continue"
            className="atm-production-unlock-without-code"
            onClick={() => onSurfaceComplete?.()}
          >
            Entrer dans Momentum
          </button>
        </div>
      ) : null}
      {productionLockSurface &&
      !(scene?.items || []).some((item) => item.type === 'unlockButton' && item.visible !== false) ? (
        <div className="atm-production-lock-fallback-pin" data-testid="atm-production-fallback-pin">
          {appLock?.lockReady ? (
            <AppLockCodePanel embedded />
          ) : (
            <button
              type="button"
              data-testid="atm-production-unlock-without-code"
              className="atm-production-unlock-without-code"
              onClick={() => {
                if (appLock?.unlockWithoutCode) void appLock.unlockWithoutCode();
                else void appLock?.unlockWithCode?.('');
              }}
            >
              Entrer dans Momentum
            </button>
          )}
        </div>
      ) : null}
      {(productionLoadingSurface || (bootFlow && isExperimentalLoadingEnabled())) ? (
        <AtmosphereBootLoading layers={bootLayers} />
      ) : null}
      <UnlockPinPanel
        open={emergencyPinOpen}
        mode={appLock?.record?.mode || 'pin4'}
        presentation={unlockAppearance?.pinPresentation || 'glass'}
        previewOnly={false}
        lockoutRemainingMs={appLock?.lockoutRemainingMs || 0}
        shakeToken={appLock?.shakeToken || 0}
        onCancel={() => setEmergencyPinOpen(false)}
        onForgot={() => {
          setEmergencyPinOpen(false);
          setLockForgotOpen(true);
        }}
        onSubmit={async (code) => {
          const res = await completeCanonicalUnlockWithCode(appLock, code);
          if (res?.success) {
            setEmergencyPinOpen(false);
            if (!productionLockSurface) {
              executeAuthorizedExit('navigate-home', { reason: 'emergency-app-lock-code' });
            }
          }
          return res;
        }}
      />
      <LockForgotRecovery
        isOpen={lockForgotOpen}
        onClose={() => setLockForgotOpen(false)}
        defaultEmail={currentUser?.email || ''}
        lockMode={appLock?.record?.mode || 'pin4'}
      />
      {scene?.background?.showVeil !== false ? <div className="atm-veil" /> : null}

      {sportBundle && sportBundle.mode !== 'canonical-readonly' && sportBundle.mode !== 'loading' ? (
        <div className="atm-sport-context-banner" role="status" data-testid="atm-sport-context-banner">
          <strong>{sportBundle.userMessage?.title || 'Impossible d’accéder à tes données Sport.'}</strong>
          <span>{sportBundle.userMessage?.body || ''}</span>
          <div className="atm-sport-context-actions">
            {sportBundle.error === 'auth_identity_missing' ||
            sportBundle.technicalError === 'auth_identity_missing' ? (
              <button
                type="button"
                className="atm-chip"
                onClick={() => {
                  leaveLab('require-auth', `/?returnAtmosphere=1`);
                }}
              >
                Se connecter à Momentum
              </button>
            ) : null}
            {!sportBundle.origin?.matchesPreferred && sportBundle.origin?.isLoopback ? (
              <button
                type="button"
                className="atm-chip"
                onClick={() => {
                  const url = sportBundle?.origin?.preferredLabUrl || buildPreferredAtmosphereLabUrl();
                  if (url) window.location.href = url;
                }}
              >
                Ouvrir sur localhost
              </button>
            ) : null}
            <button
              type="button"
              className="atm-chip"
              onClick={() => window.dispatchEvent(new CustomEvent('atm-sport-retry'))}
            >
              Réessayer
            </button>
            <button
              type="button"
              className="atm-chip"
              onClick={() => window.__ATM_EXPORT_SPORT_DIAG__?.()}
            >
              Diagnostic
            </button>
            <details className="atm-sport-details">
              <summary>Détails</summary>
              <code>
                {sportBundle.technicalError || sportBundle.error || sportBundle.mode}
                {sportBundle.origin?.origin ? ` · ${sportBundle.origin.origin}` : ''}
                {sportBundle.scopeKey ? ` · scope ${sportBundle.scopeKey}` : ''}
              </code>
            </details>
          </div>
        </div>
      ) : null}

      <header className="atm-chrome" data-testid="atmosphere-chrome">
        <h1>Atmosphere Lab · IAE-FINAL</h1>
        <div className="atm-chrome-actions">
          <span className="atm-badge" data-kind={isLive ? 'live' : 'sim'}>
            {isLive ? 'Media Bridge live' : `Bridge · ${mode}`}
          </span>
          <span className="atm-badge">{autoReason !== 'active' ? `Auto · ${autoReason}` : scene?.name}</span>
          {experimentalLock ? (
            <span className="atm-badge" data-kind="live">
              A4 preview
            </span>
          ) : null}
          {isolatedMutations ? (
            <span className="atm-badge" data-kind="live">
              Mutations isolées
            </span>
          ) : null}
          <button type="button" data-on={controlAllowed ? '1' : '0'} onClick={toggleConsent}>
            Commandes {controlAllowed ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            data-testid="atm-audio-toggle"
            data-on={audioAllowed ? '1' : '0'}
            onClick={toggleAudioConsent}
          >
            Audio {audioAllowed ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            data-on={mediaStudioOpen ? '1' : '0'}
            onClick={() => setMediaStudioOpen(true)}
            data-testid="atm-open-media-studio"
          >
            Connexion musicale
          </button>
          <button
            type="button"
            data-on={editMode ? '1' : '0'}
            onClick={() => {
              if (editMode) requestCloseStudio();
              else {
                const logical = captureLogicalViewport(window);
                setLogicalViewport(logical);
                setStudioPreview('faithful');
                setEditMode(true);
                setImmersive(false);
              }
            }}
          >
            {editMode ? 'Fermer Studio' : 'Scene Studio'}
          </button>
          <button type="button" onClick={persist} disabled={!dirty}>
            Enregistrer
          </button>
          <button
            type="button"
            onClick={() => setImmersive((v) => !v)}
            title="Afficher ou masquer la barre d'outils Atmosphere (pas Google Chrome)"
          >
            {immersive ? 'Interface' : 'Immersif'}
          </button>
          <button
            type="button"
            className="atm-chip"
            data-testid="atm-unlock-emergency"
            title="Secours = même parcours canonique (UNLOCK-18) — ne contourne jamais le code"
            onClick={() => {
              void runEmergencyUnlock();
            }}
          >
            Déverrouiller (secours)
          </button>
          <button type="button" className="atm-lab-exit" onClick={requestExitLab}>
            Quitter
          </button>
        </div>
      </header>

      {!immersive || editMode ? (
        <div className="atm-footer-meta">
          <span className="atm-badge">{fps} fps</span>
          <span
            className="atm-badge"
            data-kind={nativeMeta?.fresh ? 'live' : audioAllowed ? 'waiting' : 'sim'}
            data-audio-native={nativeMeta?.fresh ? '1' : '0'}
          >
            Audio {audioStatusLabel}
          </span>
          <span className="atm-badge" title={timeline.instanceId || ''}>
            Clock {timeline.reliable ? Math.round(timeline.positionMs || 0) : '—'} ·{' '}
            {timeline.lastEvent || '—'} · {timeline.revision || PLAYBACK_CLOCK_REVISION}
          </span>
          <button
            type="button"
            className="atm-badge"
            onClick={() => window.__ATM_CLOCK__?.downloadTrace?.()}
            title="Exporter la trace Playback Clock"
          >
            Export clock
          </button>
          <span className="atm-badge">Ctrl+, studio · Ctrl+S sauver · Ctrl+. immersif</span>
        </div>
      ) : null}

      <button
        type="button"
        className="atm-fab"
        onClick={() => {
          setEditMode((v) => {
            const next = !v;
            if (next) {
              setLogicalViewport(captureLogicalViewport(window));
              setStudioPreview('faithful');
            }
            return next;
          });
          setImmersive(false);
        }}
        title="Scene Studio"
      >
        ✎
      </button>

      {editMode ? (
        <>
          <div className="atm-preview-bar">
            <span title="La composition éditée = la scène enregistrée (STUDIO-04)">
              Édition fidèle
            </span>
            <details className="atm-preview-advanced">
              <summary>Simulation</summary>
              <button
                type="button"
                data-on={studioPreview === 'faithful' ? '1' : '0'}
                onClick={() => {
                  setLogicalViewport(captureLogicalViewport(window));
                  setStudioPreview('faithful');
                }}
              >
                Fidèle
              </button>
              <button
                type="button"
                data-on={studioPreview === 'responsive' ? '1' : '0'}
                onClick={() => setStudioPreview('responsive')}
                title="Simulation volontaire — pas la composition finale"
              >
                Responsive
              </button>
              <button
                type="button"
                onClick={() => {
                  setStudioZoom(1);
                  if (!logicalViewport) return;
                  const studioW = Math.min(400, window.innerWidth * 0.36);
                  const fit = fitUniformScale(
                    logicalViewport.w,
                    logicalViewport.h,
                    Math.max(120, window.innerWidth - studioW),
                    Math.max(120, window.innerHeight - 104),
                    12
                  );
                  setStageScale(fit);
                }}
              >
                Ajuster
              </button>
              <button type="button" onClick={() => setStudioZoom(1)}>
                Zoom 100%
              </button>
              <button type="button" onClick={() => setStudioZoom((z) => Math.max(0.5, +(z - 0.1).toFixed(2)))}>
                −
              </button>
              <span className="atm-zoom-readout">{Math.round(studioZoom * 100)}%</span>
              <button type="button" onClick={() => setStudioZoom((z) => Math.min(1.8, +(z + 0.1).toFixed(2)))}>
                +
              </button>
              <button
                type="button"
                data-on={snapEnabledUi ? '1' : '0'}
                onClick={() => setSnapEnabledUi((v) => !v)}
                title="Smart Guides"
              >
                Snap
              </button>
            </details>
            <button type="button" onClick={() => setStudioZoom((z) => Math.max(0.5, +(z - 0.1).toFixed(2)))} title="Zoom canevas">
              −
            </button>
            <span className="atm-zoom-readout" data-testid="atm-studio-zoom">
              {Math.round(studioZoom * 100)}%
            </span>
            <button
              type="button"
              data-testid="atm-studio-zoom-in"
              onClick={() => setStudioZoom((z) => Math.min(1.8, +(z + 0.1).toFixed(2)))}
              title="Zoom canevas"
            >
              +
            </button>
            <button
              type="button"
              data-on={snapEnabledUi ? '1' : '0'}
              onClick={() => setSnapEnabledUi((v) => !v)}
              title="Smart Guides"
            >
              Snap
            </button>
            <button type="button" data-on={previewPlayback === 'playing' ? '1' : '0'} onClick={() => setPreviewPlayback('playing')}>
              Play
            </button>
            <button type="button" data-on={previewPlayback === 'paused' ? '1' : '0'} onClick={() => setPreviewPlayback('paused')}>
              Pause
            </button>
            <button type="button" onClick={() => setPreviewPlayback(null)}>
              Live
            </button>
          </div>
          <UndoGestureContext.Provider value={undoGesture}>
          <SceneStudio
            pack={pack}
            scene={scene}
            selectedItemId={selectedItemId}
            onSelectItem={setSelectedItemId}
            onChangePack={(p) => commitPack(p)}
            onChangeScene={(s) => changeSceneCoalesced(s)}
            onUndo={() => {
              setPack((p) => undoRef.current.undo(p));
              setDirty(true);
            }}
            onRedo={() => {
              setPack((p) => undoRef.current.redo(p));
              setDirty(true);
            }}
            canUndo={undoRef.current.canUndo()}
            canRedo={undoRef.current.canRedo()}
            lyricsDiag={lyricsDiag}
            clockSnap={clockSnap}
            dirty={dirty}
            onClose={requestCloseStudio}
            onSave={persist}
            onSaveAndClose={() => {
              persist();
              setEditMode(false);
              setImmersive(true);
              setSelectedItemId(null);
              setDirtyPrompt(null);
              if (studioHost) onStudioExit?.();
            }}
            onDiscardAndClose={discardAndClose}
            onExitLab={requestExitLab}
            unlockAppearance={unlockAppearance}
            onUnlockAppearanceChange={(next) => {
              const saved = saveUnlockAppearance(next);
              setUnlockAppearance(saved);
            }}
            appLock={appLock}
          />
          </UndoGestureContext.Provider>
        </>
      ) : null}

      {dirtyPrompt ? (
        <div className="atm-dirty-dialog" role="dialog" aria-modal="true" aria-labelledby="atm-dirty-title">
          <div className="atm-dirty-dialog-card">
            <h3 id="atm-dirty-title">Modifications non enregistrées</h3>
            <p>
              {dirtyPrompt === 'exit'
                ? 'Quitter Atmosphere sans enregistrer la scène ?'
                : 'Fermer le Studio sans enregistrer ?'}
            </p>
            <div className="atm-dirty-actions">
              <button type="button" className="atm-btn" onClick={() => setDirtyPrompt(null)}>
                Continuer l&apos;édition
              </button>
              <button
                type="button"
                className="atm-btn"
                  onClick={() => {
                  if (dirtyPrompt === 'exit') {
                    discardAndClose();
                    if (studioHost) onStudioExit?.();
                    else leaveLab('exit', '/');
                  } else {
                    discardAndClose();
                  }
                }}
              >
                Abandonner
              </button>
              <button
                type="button"
                className="atm-btn atm-btn-primary"
                onClick={() => {
                  persist();
                  setDirtyPrompt(null);
                  if (dirtyPrompt === 'exit') {
                    if (studioHost) onStudioExit?.();
                    else leaveLab('exit', '/');
                  } else {
                    setEditMode(false);
                    setImmersive(true);
                    setSelectedItemId(null);
                    if (studioHost) onStudioExit?.();
                  }
                }}
              >
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Accès compact Connexion musicale — pas de titres flottants (MEDIA-06) */}
      {!immersive && !editMode && !mediaStudioOpen ? (
        <div className="atm-sessions-mini">
          <button
            type="button"
            className="atm-chip"
            data-on={selected?.sourceAppId ? '1' : '0'}
            onClick={() => setMediaStudioOpen(true)}
            title="Ouvrir Connexion musicale"
          >
            {selected?.title
              ? `${(selected.title || '').slice(0, 22)}${selected.title.length > 22 ? '…' : ''}`
              : selected?.sourceAppId
                ? appFamilyFromSourceId(selected.sourceAppId) || 'Source'
                : 'Connexion musicale'}
          </button>
        </div>
      ) : null}

      <MediaConnectionStudio
        open={mediaStudioOpen}
        onClose={() => setMediaStudioOpen(false)}
        snapshot={snapshot}
        bridgeStatus={bridgeStatus}
        prefs={mediaPrefs}
        onPrefsChange={setMediaPrefs}
        controlAllowed={controlAllowed}
        audioAllowed={audioAllowed}
        onPreferSession={(id) =>
          preferSession(id, {
            preferredAppHint: id ? appFamilyFromSourceId(id) : mediaPrefs.preferredAppHint
          }).then((r) => {
            if (r?.snapshot) setSnapshot({ ...r.snapshot, mode: 'live' });
            mediaHealRef.current = false;
          })
        }
        onRefresh={() =>
          refreshMediaSnapshot().then((snap) => {
            if (snap) setSnapshot({ ...snap, mode: snap.mode || 'live-poll' });
          })
        }
        onToggleControl={toggleConsent}
        onToggleAudio={toggleAudioConsent}
        onReconnect={() => {
          mediaHealRef.current = false;
          preferSession(mediaPrefs.preferredSourceAppId, {
            preferredAppHint: mediaPrefs.preferredAppHint
          }).then((r) => {
            if (r?.snapshot) setSnapshot({ ...r.snapshot, mode: 'live' });
          });
        }}
      />
    </div>
  );
}

export default function AtmosphereLabRoot() {
  // Pont produit P8 uniquement sur profil Chromium éphémère (jamais prod personnelle).
  if (typeof window !== 'undefined' && window.__ATM_EPHEMERAL_USER_DATA_DIR__) {
    window.__P8_RECIPE_ENABLE__ = true;
  }
  return (
    <AuthProvider>
      <AppLockProvider>
        <QuietQuestProvider>
          <WorkoutProvider>
            <AtmosphereSportHostProvider>
              <AtmosphereLabRootInner />
            </AtmosphereSportHostProvider>
          </WorkoutProvider>
        </QuietQuestProvider>
      </AppLockProvider>
    </AuthProvider>
  );
}
