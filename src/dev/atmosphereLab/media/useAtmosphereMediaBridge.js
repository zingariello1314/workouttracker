/**
 * Media Bridge + Playback Clock + commandes / consentement.
 * Extrait de LabRoot — ordre des effets et source de vérité préservés.
 */
import { useEffect, useRef, useState } from 'react';
import {
  createPlaybackClock,
  startClockTicker,
  PLAYBACK_CLOCK_REVISION
} from '../playbackClock';
import {
  connectMediaBridge,
  sendMediaCommand,
  setControlConsent,
  preferSession,
  refreshMediaSnapshot
} from '../mediaBridgeClient';
import {
  loadMediaControlPreference,
  saveMediaControlPreference
} from '../mediaControlPrefs';
import {
  appFamilyFromSourceId,
  diagnoseMediaLink,
  loadMediaConnectionPrefs,
  MEDIA_POLICIES,
  saveMediaConnectionPrefs
} from '../mediaConnectionPrefs';

/**
 * @param {{ forceMock?: boolean, pageVisible: boolean, editMode: boolean, audioAllowed: boolean }} opts
 */
export function useAtmosphereMediaBridge({
  forceMock = false,
  pageVisible,
  editMode,
  audioAllowed
} = {}) {
  const [snapshot, setSnapshot] = useState(null);
  const [bridgeStatus, setBridgeStatus] = useState('connecting');
  const [controlAllowed, setControlAllowedState] = useState(false);
  const [lastCommandError, setLastCommandError] = useState(null);
  const [coverHistory, setCoverHistory] = useState([]);
  const [clockSnap, setClockSnap] = useState(null);
  const [mediaPrefs, setMediaPrefs] = useState(() => loadMediaConnectionPrefs());
  const [mediaStudioOpen, setMediaStudioOpen] = useState(false);

  const mediaPrefRestoredRef = useRef(false);
  const mediaHealRef = useRef(false);
  const bridgeRef = useRef(null);
  const clockRef = useRef(createPlaybackClock());
  const trackKeyRef = useRef('');

  const selected = snapshot?.selected || null;
  const mode = snapshot?.mode || bridgeStatus;
  const isLive = mode === 'live' || mode === 'live-poll';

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
      { forceMock, fallbackMock: false, onStatus: setBridgeStatus }
    );
    return () => bridgeRef.current?.close?.();
  }, [forceMock]);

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
        (s) => appFamilyFromSourceId(s.sourceAppId) === hint && (s.title || s.artist)
      ) || snapshot.sessions.find((s) => s.title || s.artist);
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
    return startClockTicker(clockRef.current, (snap) => setClockSnap(snap), { visible: pageVisible });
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

  return {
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
    toggleConsent,
    preferSession,
    refreshMediaSnapshot,
    MEDIA_POLICIES
  };
}
