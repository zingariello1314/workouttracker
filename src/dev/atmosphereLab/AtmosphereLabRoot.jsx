import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AnimatedBackground from '../../components/ui/AnimatedBackground';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import { AppLockProvider, useAppLock } from '../../context/AppLockContext';
import { WorkoutProvider, useWorkout } from '../../context/WorkoutContext';
import { QuietQuestProvider } from '../../hooks/useQuietQuestEngine';
import { getDateStr } from '../../utils/dateUtils';
import AtmosphereStage from './AtmosphereStage';
import SceneStudio from './SceneStudio';
import {
  loadMediaControlPreference,
  saveMediaControlPreference
} from './mediaControlPrefs';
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
import {
  createPlaybackClock,
  startClockTicker,
  trackGeneration,
  PLAYBACK_CLOCK_REVISION
} from './playbackClock';
import {
  connectAudioFeatures,
  connectMediaBridge,
  sendMediaCommand,
  setAudioConsent,
  setControlConsent,
  preferSession,
  refreshMediaSnapshot,
  getAtmosphereApiBase,
  ensureLabSession,
  getLabToken
} from './mediaBridgeClient';
import {
  createUndoStack,
  getActiveScene,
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
import { subscribeSportInvalidation } from './sportProgramResolve';
import MediaConnectionStudio from './MediaConnectionStudio';
import {
  captureLogicalViewport,
  fitUniformScale,
  STUDIO_PREVIEW_FAITHFUL
} from './stageViewport.js';
import {
  appFamilyFromSourceId,
  diagnoseMediaLink,
  loadMediaConnectionPrefs,
  MEDIA_POLICIES,
  saveMediaConnectionPrefs
} from './mediaConnectionPrefs';
import AtmosphereBootLoading from './boot/AtmosphereBootLoading.jsx';
import { exitViaOverlay } from './boot/atmosphereOverlayBridge.js';
import { isBootFlowLabMode, isCriticalBootReady, isExperimentalLoadingEnabled, markBootDone } from './boot/atmosphereBootFlags.js';
import './widgetRegistry';
import './atmosphereLab.css';
import '../../styles/calendar-scorebook.css';

const FALLBACK_BG = {
  id: 'w201',
  label: 'Alchimie nocturne',
  type: 'image',
  src: '/wallpaper-bank/full/w201.png'
};

function LabBackground({ bg, coverUrl, fading, crossfading, onBgClick }) {
  const cls = `atm-bg${fading ? ' is-fading' : ''}${crossfading ? ' is-crossfading' : ''}`;
  const clickable = Boolean(onBgClick);
  const probe = {
    'data-bg-id': bg?.id || '',
    'data-bg-phase': bg?.phase || 'habitual',
    'data-bg-authorized': bg?.authorized === false ? '0' : '1',
    'data-testid': 'atm-wallpaper'
  };
  if (!bg || bg.type === 'animated' || bg.type === 'generative') {
    return (
      <div className={cls} {...probe} onClick={clickable ? onBgClick : undefined} role={clickable ? 'presentation' : undefined}>
        <AnimatedBackground />
      </div>
    );
  }
  if (bg.type === 'video') {
    return (
      <div className={cls} {...probe} onClick={clickable ? onBgClick : undefined}>
        <video src={bg.src} autoPlay muted loop playsInline />
      </div>
    );
  }
  if (bg.type === 'cover') {
    return (
      <div
        className={`${cls} atm-bg-cover`}
        {...probe}
        onClick={clickable ? onBgClick : undefined}
        style={{
          backgroundImage: `linear-gradient(145deg, color-mix(in oklab, var(--atm-accent) 40%, transparent), oklch(0.1 0.03 40)), url(${coverUrl || '/wallpaper-bank/thumbs/w264.webp'})`
        }}
      />
    );
  }
  return (
    <div
      className={cls}
      {...probe}
      onClick={clickable ? onBgClick : undefined}
      style={{ backgroundImage: `url(${bg.src || FALLBACK_BG.src})` }}
    />
  );
}

/**
 * leaveLab — sortie du Lab. En overlay (R024) : fermeture sans navigation de page, sans handoff.
 * Hors overlay : navigation historique.
 */
function leaveLab(kind, href) {
  if (exitViaOverlay({ kind })) return;
  if (kind === 'exit') markBootDone();
  window.location.href = href;
}

export function AtmosphereLabRootInner({ overlay = false } = {}) {
  const { currentUser, isAuthenticated, loading: authLoading } = useAuth();
  const appLock = useAppLock();
  const { currentDate, changeSessionCalendarDate } = useWorkout();
  const sessionDateYmd = getDateStr(currentDate || new Date());
  const [pack, setPack] = useState(() => loadScenePack());
  const [dirty, setDirty] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [studioPreview, setStudioPreview] = useState('faithful'); // faithful | responsive
  const [logicalViewport, setLogicalViewport] = useState(null);
  const [stageScale, setStageScale] = useState(1);
  const [immersive, setImmersive] = useState(true);
  const [unlockAppearance, setUnlockAppearance] = useState(() => loadUnlockAppearance());
  const [emergencyPinOpen, setEmergencyPinOpen] = useState(false);
  const [lockForgotOpen, setLockForgotOpen] = useState(false);
  const bootFlow = !overlay && isBootFlowLabMode();
  const [bootLayers, setBootLayers] = useState({
    immediate: 'pending',
    interactive: 'pending',
    media: 'pending',
    sport: 'pending'
  });
  const bootCriticalReady = !bootFlow || isCriticalBootReady(bootLayers);
  // Overlay transversal : retour réel au contexte Momentum (jamais un handoff, jamais d'auth accordée).
  const unlockMode = overlay ? 'experimental' : resolveAtmosphereUnlockMode();
  const experimentalLock = unlockMode === 'experimental';
  const sportHost = useAtmosphereSportHost();
  const mutationHostMode = sportHost?.mode || readAtmosphereMutationHostMode();
  const isolatedMutations = mutationHostMode !== 'none' || isIsolatedMutationHostEnabled();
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
      const studioW = Math.min(420, window.innerWidth * 0.4);
      const availW = Math.max(120, window.innerWidth - studioW);
      const availH = Math.max(120, window.innerHeight - 104);
      setStageScale(fitUniformScale(logicalViewport.w, logicalViewport.h, availW, availH, 12));
    };
    recompute();
    window.addEventListener('resize', recompute);
    return () => window.removeEventListener('resize', recompute);
  }, [editMode, studioPreview, logicalViewport]);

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
      previewOnly: unlockMode !== 'experimental',
      intent: 'emergency',
      treatAsLockScreen: true
    });
    if (decision.action === 'preview-ok') {
      // Quitter le Lab ≠ contourner App Lock : sortie lab seulement
      executeAuthorizedExit('navigate-home', { reason: 'lab-exit-not-security-bypass' });
      return;
    }
    if (decision.action === 'require-auth') {
      window.location.href = '/?returnAtmosphere=1';
      return;
    }
    if (decision.action === 'show-pin') {
      setEmergencyPinOpen(true);
      return;
    }
    if (decision.action === 'navigate-home') {
      executeAuthorizedExit('navigate-home', { reason: 'emergency-no-code' });
    }
  }, [appLock, isAuthenticated, unlockMode]);
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [bgIndex, setBgIndex] = useState(0);
  const [fading, setFading] = useState(false);
  const [snapshot, setSnapshot] = useState(null);
  const [bridgeStatus, setBridgeStatus] = useState('connecting');
  const [controlAllowed, setControlAllowedState] = useState(false);
  const [lastCommandError, setLastCommandError] = useState(null);
  const mediaPrefRestoredRef = useRef(false);
  const [audioAllowed, setAudioAllowed] = useState(false);
  const [palette, setPalette] = useState(defaultPalette());
  const [audioLevel, setAudioLevel] = useState(0.15);
  const [audioBands, setAudioBands] = useState(null);
  const [audioStatusLabel, setAudioStatusLabel] = useState('idle');
  const [coverHistory, setCoverHistory] = useState([]);
  const [fps, setFps] = useState('—');
  const [clockSnap, setClockSnap] = useState(null);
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
  const [mediaPrefs, setMediaPrefs] = useState(() => loadMediaConnectionPrefs());
  const [mediaStudioOpen, setMediaStudioOpen] = useState(false);
  const mediaHealRef = useRef(false);

  const bridgeRef = useRef(null);
  const audioRef = useRef(null);
  const clockRef = useRef(createPlaybackClock());
  const undoRef = useRef(createUndoStack());
  const trackKeyRef = useRef('');
  const wallTrackKeyRef = useRef('');
  const habitualIdsRef = useRef(null);
  const stageRef = useRef(null);
  const audioConsentRef = useRef(false);

  const scene = getActiveScene(pack);
  const selected = snapshot?.selected || null;
  const mode = snapshot?.mode || bridgeStatus;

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
  const isLive = mode === 'live' || mode === 'live-poll';
  const flags = pack.labFlags || {};

  const commitPack = useCallback((next, { recordUndo = true } = {}) => {
    if (recordUndo) undoRef.current.push(pack);
    setPack(next);
    setDirty(true);
  }, [pack]);

  // Preuve Chromium / lab probes : appliquer un pack sans reload (R025+).
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    window.__ATM_APPLY_PACK__ = (next) => {
      if (!next || typeof next !== 'object') return false;
      setPack(next);
      setDirty(true);
      try {
        saveScenePack(next);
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
  }, []);

  const persist = useCallback(() => {
    const saved = saveScenePack(pack);
    setDirty(false);
    setBaselinePack(saved);
    return saved;
  }, [pack]);

  const requestCloseStudio = useCallback(() => {
    if (dirty) {
      setDirtyPrompt('close');
      return;
    }
    setEditMode(false);
    setImmersive(true);
    setSelectedItemId(null);
  }, [dirty]);

  const requestExitLab = useCallback(() => {
    if (dirty) {
      setDirtyPrompt('exit');
      return;
    }
    leaveLab('exit', '/');
  }, [dirty]);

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
    loadWallpaperCatalog().then((c) => {
      if (!cancelled) setWallCatalog(c);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let timer = null;
    let attempt = 0;
    const identity = {
      currentUser,
      isAuthenticated,
      authLoading
    };
    const run = () => {
      loadAtmosphereSportBundle(sessionDateYmd, identity).then((bundle) => {
        if (cancelled) return;
        setSportBundle(bundle);
        try {
          window.__ATM_SPORT_BUNDLE__ = {
            mode: bundle?.mode,
            availability: bundle?.availability,
            scopeKey: bundle?.scopeKey,
            error: bundle?.error,
            origin: bundle?.origin,
            identity: bundle?.identity,
            coverage: bundle?.coverage || null,
            programContext: bundle?.programContext || null,
            sessionName: bundle?.session?.programName || null,
            sessionSource: bundle?.session?.source || null,
            sessionProgress: bundle?.session?.progress || null,
            sessionRestDay: bundle?.session?.restDay ?? null,
            sessionContextMissing: bundle?.session?.contextMissing ?? null,
            sessionDate: bundle?.session?.date || sessionDateYmd
          };
        } catch {
          /* ignore */
        }
        // Pas de polling permanent : retries courts uniquement pendant authLoading / init
        if (
          (bundle?.mode === 'loading' || bundle?.availability === 'loading') &&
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
  }, [currentUser, isAuthenticated, authLoading, sessionDateYmd]);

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

  // Media bridge — indépendant de saveScenePack / dirty
  useEffect(() => {
    bridgeRef.current?.close?.();
    bridgeRef.current = connectMediaBridge(
      (snap) => {
        const sel = snap.selected;
        const receivedMono = performance.now();
        if (sel) sel._localReceivedAt = new Date().toISOString();
        setSnapshot(snap);
        setControlAllowedState(Boolean(snap.controlAllowed));
        clockRef.current.ingest(sel, {
          receivedMono,
          wallReceivedAt: sel?._localReceivedAt,
          measuredAt: sel?.timelineLastUpdated
        });
        if (sel?.thumbnailDataUrl) {
          const key = `${sel.sourceAppId}|${sel.title}|${sel.artist}|${sel.thumbnailHash || ''}`;
          if (key !== trackKeyRef.current) {
            trackKeyRef.current = key;
            setCoverHistory((prev) =>
              [
                {
                  url: sel.thumbnailDataUrl,
                  hash: sel.thumbnailHash,
                  title: sel.title,
                  artist: sel.artist
                },
                ...prev.filter((x) => x.hash !== sel.thumbnailHash)
              ].slice(0, 16)
            );
          }
        }
      },
      { forceMock: flags.forceMock, fallbackMock: false, onStatus: setBridgeStatus }
    );
    return () => bridgeRef.current?.close?.();
  }, [flags.forceMock]);

  // Appliquer la préférence de famille d'app au démarrage (sans toucher à la scène)
  useEffect(() => {
    const prefs = mediaPrefs;
    if (!prefs.integrationEnabled || prefs.policy === MEDIA_POLICIES.DISABLED) return undefined;
    let cancelled = false;
    (async () => {
      try {
        if (prefs.policy === MEDIA_POLICIES.MANUAL && prefs.preferredSourceAppId) {
          const r = await preferSession(prefs.preferredSourceAppId, {
            preferredAppHint: prefs.preferredAppHint
          });
          if (!cancelled && r?.snapshot) setSnapshot({ ...r.snapshot, mode: 'live' });
        } else if (prefs.policy === MEDIA_POLICIES.PREFERRED_APP && prefs.preferredAppHint) {
          const r = await preferSession(null, { preferredAppHint: prefs.preferredAppHint });
          if (!cancelled && r?.snapshot) setSnapshot({ ...r.snapshot, mode: 'live' });
        }
      } catch {
        /* bridge may still be starting */
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une fois au mount + changement de politique explicite
  }, [mediaPrefs.policy, mediaPrefs.preferredAppHint, mediaPrefs.preferredSourceAppId]);

  // Auto-réparation : source vide alors qu'une autre session a des métadonnées
  useEffect(() => {
    if (mediaHealRef.current) return;
    if (!snapshot?.sessions?.length) return;
    const prefs = mediaPrefs;
    if (prefs.policy === MEDIA_POLICIES.MANUAL || prefs.policy === MEDIA_POLICIES.DISABLED) return;
    const diag = diagnoseMediaLink({
      snapshot,
      bridgeStatus,
      prefs,
      controlAllowed,
      audioAllowed
    });
    if (diag.code !== 'wrong_or_empty_source') return;
    const hint = prefs.preferredAppHint || 'spotify';
    const match =
      snapshot.sessions.find(
        (s) =>
          appFamilyFromSourceId(s.sourceAppId) === hint && (s.title || s.artist)
      ) ||
      snapshot.sessions.find((s) => s.title || s.artist);
    if (!match) return;
    mediaHealRef.current = true;
    preferSession(match.sourceAppId, { preferredAppHint: hint })
      .then((r) => {
        if (r?.snapshot) setSnapshot({ ...r.snapshot, mode: 'live' });
        saveMediaConnectionPrefs({
          preferredSourceAppId: match.sourceAppId,
          preferredAppHint: hint
        });
      })
      .catch(() => {
        mediaHealRef.current = false;
      });
  }, [snapshot, bridgeStatus, mediaPrefs, controlAllowed, audioAllowed]);

  // Shared playback clock ticker → one React state for player+lyrics
  useEffect(() => {
    return startClockTicker(
      clockRef.current,
      (snap) => setClockSnap(snap),
      { visible: pageVisible }
    );
  }, [pageVisible]);

  // Diagnostic runtime (jamais dans la composition immersive) — export unique
  useEffect(() => {
    const api = {
      revision: PLAYBACK_CLOCK_REVISION,
      instanceId: clockRef.current.instanceId,
      getTrace: () => clockRef.current.getTrace?.() || [],
      exportSummary: () => clockRef.current.exportTraceSummary?.() || null,
      getState: () => clockRef.current.getState?.() || null,
      downloadTrace() {
        const payload = {
          revision: PLAYBACK_CLOCK_REVISION,
          instanceId: clockRef.current.instanceId,
          summary: clockRef.current.exportTraceSummary?.(),
          trace: clockRef.current.getTrace?.() || [],
          exportedAt: new Date().toISOString()
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `atmosphere-clock-trace-${Date.now()}.json`;
        a.click();
        return payload;
      }
    };
    window.__ATM_CLOCK__ = api;
    return () => {
      if (window.__ATM_CLOCK__ === api) delete window.__ATM_CLOCK__;
    };
  }, []);

  // Audio: stop native on hide; restart on show if consent
  useEffect(() => {
    audioConsentRef.current = audioAllowed;
  }, [audioAllowed]);

  useEffect(() => {
    audioRef.current?.close?.();
    audioRef.current = null;
    const stopNative = async () => {
      try {
        await ensureLabSession();
        const token = getLabToken();
        if (!token) return;
        await fetch(`${getAtmosphereApiBase()}/api/v1/atmosphere/audio/stop`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch {
        /* ignore */
      }
    };

    if (!pageVisible) {
      setAudioStatusLabel('suspendu');
      setAudioLevel(0);
      setAudioBands(null);
      void stopNative();
      return undefined;
    }
    // Pas de fausse réactivité : sans capture, level=0 (sauf simAudio = oscillateur honnête étiqueté sim).
    if (!audioAllowed && !flags.simAudio) {
      setAudioStatusLabel('idle');
      setAudioLevel(0);
      setAudioBands(null);
      return undefined;
    }
    if (flags.simAudio) {
      setAudioStatusLabel('simulé');
      let raf = 0;
      const t0 = performance.now();
      const tick = (ts) => {
        const t = (ts - t0) / 1000;
        const energy = 0.35 + 0.35 * Math.abs(Math.sin(t * 2.2));
        const bands = Array.from({ length: 8 }, (_, i) => {
          const base = 0.2 + 0.55 * Math.abs(Math.sin(t * (1.4 + i * 0.35) + i));
          return Math.min(1, base * (0.7 + 0.3 * energy));
        });
        setAudioLevel(energy);
        setAudioBands(bands);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }

    // restart capture after visible
    (async () => {
      try {
        await ensureLabSession();
        const token = getLabToken();
        await fetch(`${getAtmosphereApiBase()}/api/v1/atmosphere/audio/start?preferProcess=true`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch {
        /* consent route may already start */
      }
    })();

    audioRef.current = connectAudioFeatures(
      (feat) => {
        const energy = Math.min(1, Math.max(0, Number(feat.energy) || 0));
        const rms = Math.min(1, Math.max(0, Number(feat.rmsRaw) || 0));
        // Le gate peut coller energy à 0 alors que le RMS WASAPI bouge encore.
        const fromRms = Math.min(1, rms / 0.22);
        setAudioLevel(Math.max(energy, fromRms));
        setAudioBands(Array.isArray(feat.bands) ? feat.bands : null);
        setAudioStatusLabel(feat.source || 'réel');
      },
      { onStatus: setAudioStatusLabel }
    );
    return () => {
      audioRef.current?.close?.();
      void stopNative();
    };
  }, [audioAllowed, flags.simAudio, pageVisible]);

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
    document.documentElement.style.setProperty('--atm-accent', palette.accent);
    document.documentElement.style.setProperty('--atm-text', palette.text);
    document.documentElement.style.setProperty('--atm-muted', palette.textMuted);
    document.documentElement.style.setProperty('--atm-surface', palette.surface);
    document.documentElement.style.setProperty('--atm-edge', palette.luminous || palette.accent);
    document.documentElement.style.setProperty(
      '--atm-lyrics-active',
      palette.lyricsActive || palette.luminous || palette.accent
    );
    document.documentElement.style.setProperty(
      '--atm-lyrics-previous',
      palette.lyricsPrevious || palette.textMuted
    );
    document.documentElement.style.setProperty(
      '--atm-lyrics-next',
      palette.lyricsNext || palette.textMuted
    );
    document.documentElement.style.setProperty(
      '--atm-lyrics-highlight',
      palette.lyricsHighlight || palette.accent
    );
    document.documentElement.style.setProperty(
      '--atm-lyrics-shadow',
      palette.lyricsShadow || 'oklch(0.12 0.02 260 / 0.5)'
    );
  }, [palette]);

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

  const onCommand = async (command, seekMs = null) => {
    if (!controlAllowed || !isLive || editMode) {
      setLastCommandError(
        !controlAllowed
          ? 'Commandes non autorisées'
          : editMode
            ? 'Indisponible en édition'
            : 'Bridge hors ligne'
      );
      return;
    }
    const caps = snapshot?.selected?.controls || {};
    if (command !== 'seek' && caps[command] === false) {
      setLastCommandError(`Capacité « ${command} » non exposée par le lecteur`);
      return;
    }
    if (command === 'seek' && caps.seek === false) {
      setLastCommandError('Seek non exposé par le lecteur');
      return;
    }
    try {
      if (command === 'seek' && seekMs != null) {
        clockRef.current.noteSeekIntent?.(seekMs);
      }
      const res = await sendMediaCommand(command, seekMs);
      if (res?.ok === false) {
        setLastCommandError(
          res.error === 'command_not_supported'
            ? `Refusé : ${command} non supporté`
            : res.error === 'session_lost'
              ? 'Session lecteur disparue'
              : res.error || 'Commande refusée'
        );
      } else {
        setLastCommandError(null);
      }
      if (res?.snapshot) {
        const sel = res.snapshot.selected;
        if (sel) sel._localReceivedAt = new Date().toISOString();
        setSnapshot({ ...res.snapshot, mode: 'live' });
        clockRef.current.ingest(sel, {
          receivedMono: performance.now(),
          wallReceivedAt: sel?._localReceivedAt,
          measuredAt: sel?.timelineLastUpdated,
          seekIntent: command === 'seek'
        });
      }
    } catch (e) {
      console.warn('[atmosphere] command', e);
      setLastCommandError(String(e?.message || e || 'Échec commande'));
    }
  };

  // Restaurer le choix commandes mémorisé (indépendant de la scène) une fois le bridge prêt.
  useEffect(() => {
    if (mediaPrefRestoredRef.current) return undefined;
    if (!isLive) return undefined;
    const pref = loadMediaControlPreference();
    if (!pref.decided) {
      mediaPrefRestoredRef.current = true;
      return undefined;
    }
    mediaPrefRestoredRef.current = true;
    let cancelled = false;
    (async () => {
      try {
        if (pref.allowed && !controlAllowed) {
          const res = await setControlConsent(true);
          if (!cancelled) setControlAllowedState(Boolean(res.controlAllowed));
        } else if (!pref.allowed && controlAllowed) {
          const res = await setControlConsent(false);
          if (!cancelled) setControlAllowedState(Boolean(res.controlAllowed));
        }
      } catch (e) {
        console.warn('[atmosphere] restore media control pref', e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isLive, controlAllowed]);

  const toggleConsent = async () => {
    const next = !controlAllowed;
    const pref = loadMediaControlPreference();
    if (next && !pref.decided) {
      if (!window.confirm('Autoriser les commandes média Windows ?')) {
        saveMediaControlPreference({ allowed: false });
        return;
      }
    } else if (next && pref.decided && !pref.allowed) {
      if (!window.confirm('Réactiver les commandes média ?')) return;
    }
    try {
      const res = await setControlConsent(next);
      setControlAllowedState(Boolean(res.controlAllowed));
      saveMediaControlPreference({ allowed: Boolean(res.controlAllowed) });
      if (!res.controlAllowed) setLastCommandError(null);
    } catch (e) {
      console.warn(e);
      setLastCommandError('Échec consentement commandes');
    }
  };

  const toggleAudioConsent = async () => {
    const next = !audioAllowed;
    if (
      next &&
      !window.confirm(
        'Autoriser la capture audio processus/sortie ? Pas de micro, pas de PCM disque. Révoquable.'
      )
    ) {
      return;
    }
    try {
      const res = await setAudioConsent(next);
      setAudioAllowed(Boolean(res.audioCaptureAllowed ?? next));
      if (!next) {
        setAudioBands(null);
        setAudioStatusLabel('révoqué');
      }
    } catch (e) {
      console.warn(e);
      setAudioAllowed(false);
    }
  };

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

  const geomUndoRef = useRef(false);
  const patchSelectedGeometry = useCallback(
    (itemId, partial) => {
      const sc = getActiveScene(pack);
      const recordUndo = !geomUndoRef.current;
      geomUndoRef.current = true;
      // coalesce continuous drag/resize into one undo step
      window.clearTimeout(geomUndoRef._t);
      geomUndoRef._t = window.setTimeout(() => {
        geomUndoRef.current = false;
      }, 400);
      commitPack(
        {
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
        },
        { recordUndo }
      );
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
    >
      <AtmosphereStage
        scene={scene}
        stageRef={stageRef}
        editMode={editMode}
        selectedItemId={selectedItemId}
        onSelectItem={setSelectedItemId}
        onMoveItem={patchSelectedGeometry}
        onResizeItem={patchSelectedGeometry}
        studioPreview={studioPreview}
        logicalViewport={logicalViewport}
        stageScale={stageScale}
        snapEnabled={studioPreview === STUDIO_PREVIEW_FAITHFUL || studioPreview === 'responsive'}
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
            coverUrl={selected?.thumbnailDataUrl}
            fading={
              fading ||
              (scene?.background?.pausePolicy === 'dim' && selected?.state === 'paused')
            }
            crossfading={crossfading}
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
        audioSourceLabel={flags.simAudio ? 'sim' : audioAllowed ? 'real' : 'idle'}
        pageVisible={pageVisible}
        palette={palette}
        lyricsDiagSink={setLyricsDiag}
        previewPlayback={editMode ? previewPlayback : null}
        sportFixture={sportFixture}
        onSportFixtureChange={setSportFixture}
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
              : sportBundle
        }
        onOpenMediaConnection={() => setMediaStudioOpen(true)}
        unlockAppearance={unlockAppearance}
        appLock={appLock}
        isAuthenticated={Boolean(isAuthenticated)}
        onRequireAuth={() => {
          leaveLab('require-auth', '/?returnAtmosphere=1');
        }}
        unlockPreviewOnly={unlockMode !== 'experimental'}
        unlockReady={bootCriticalReady}
        unlockIntent={overlay ? 'return-context' : 'unlock'}
      />
      {bootFlow && isExperimentalLoadingEnabled() ? <AtmosphereBootLoading layers={bootLayers} /> : null}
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
            executeAuthorizedExit('navigate-home', { reason: 'emergency-app-lock-code' });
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
        <h1>Atmosphere Lab · R025</h1>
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
          <button type="button" data-on={audioAllowed ? '1' : '0'} onClick={toggleAudioConsent}>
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
          <span className="atm-badge" data-kind={audioAllowed && !flags.simAudio ? 'live' : 'sim'}>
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
                  if (!logicalViewport) return;
                  const studioW = Math.min(420, window.innerWidth * 0.4);
                  setStageScale(
                    fitUniformScale(
                      logicalViewport.w,
                      logicalViewport.h,
                      Math.max(120, window.innerWidth - studioW),
                      Math.max(120, window.innerHeight - 104),
                      12
                    )
                  );
                }}
              >
                Ajuster
              </button>
              <button type="button" onClick={() => setStageScale(1)}>
                100%
              </button>
            </details>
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
          <SceneStudio
            pack={pack}
            scene={scene}
            selectedItemId={selectedItemId}
            onSelectItem={setSelectedItemId}
            onChangePack={(p) => commitPack(p)}
            onChangeScene={changeScene}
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
                    leaveLab('exit', '/');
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
                    leaveLab('exit', '/');
                  } else {
                    setEditMode(false);
                    setImmersive(true);
                    setSelectedItemId(null);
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
