import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import IntelligenceShell from './IntelligenceShell';
import { useAuth } from '../../context/AuthContext';
import {
  markTrinityIntroSeen,
  readTrinityPreferences,
  shouldPlayTrinityIntro,
  writeTrinityPreferences,
  TRINITY_PREFS_EVENT,
} from './preferences/trinityPreferences';

const TrinityTutorial = lazy(() => import('./trinity/TrinityTutorial'));
const TrinitySyncLab = lazy(() => import('./trinity/TrinitySyncLab'));
const Ma3aDevBridge = lazy(() => import('./runtime/Ma3aDevBridge'));

function readSyncLabFlag() {
  try {
    const q = new URLSearchParams(window.location.search);
    // Accès historique URL (toujours accepté en local) + ouverture via Paramètres
    if (q.get('trinitySync') === '1') return true;
    return false;
  } catch {
    return false;
  }
}

/**
 * Onglet principal Momentum Intelligence.
 * Le didacticiel TRINITY est optionnel, lazy, et indépendant du moteur IA.
 * Après dismiss / désactivation : shell graphique des 7 espaces.
 * Calibration : ?trinitySync=1
 */
export default function IntelligenceTab() {
  const { currentUser } = useAuth();
  const userId = currentUser?.id ?? null;

  const [prefs, setPrefs] = useState(() => readTrinityPreferences(userId));
  const [forceReplay, setForceReplay] = useState(false);
  const [showTutorial, setShowTutorial] = useState(() =>
    shouldPlayTrinityIntro(readTrinityPreferences(userId))
  );
  const [showSyncLab, setShowSyncLab] = useState(() => readSyncLabFlag());

  /** Empêche la réouverture auto après Passer / fin (course prefs ↔ effect). */
  const dismissLockRef = useRef(false);

  useEffect(() => {
    const next = readTrinityPreferences(userId);
    setPrefs(next);
    dismissLockRef.current = false;
    if (!forceReplay) {
      setShowTutorial(shouldPlayTrinityIntro(next));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useEffect(() => {
    const onUpd = (e) => {
      const detail = e.detail;
      const eventUser = detail?.userId;
      const myScope = userId ?? null;
      if (
        eventUser != null &&
        String(eventUser) !== String(myScope) &&
        String(eventUser) !== 'anonymous'
      ) {
        return;
      }
      setPrefs(detail?.prefs || readTrinityPreferences(userId));
    };
    const onClearPath = () => {
      setPrefs(writeTrinityPreferences({ preferredPath: null }, userId));
    };
    window.addEventListener(TRINITY_PREFS_EVENT, onUpd);
    window.addEventListener('trinityClearPreferredPath', onClearPath);
    return () => {
      window.removeEventListener(TRINITY_PREFS_EVENT, onUpd);
      window.removeEventListener('trinityClearPreferredPath', onClearPath);
    };
  }, [userId]);

  const closeTutorial = useCallback(() => {
    dismissLockRef.current = true;
    const next = markTrinityIntroSeen(userId);
    setForceReplay(false);
    setPrefs(next);
    setShowTutorial(false);
  }, [userId]);

  const replayIntro = useCallback((path = null) => {
    dismissLockRef.current = false;
    if (path === 'training' || path === 'discuss') {
      setPrefs(writeTrinityPreferences({ preferredPath: path }, userId));
    }
    setForceReplay(true);
    setShowTutorial(true);
  }, [userId]);

  useEffect(() => {
    if (forceReplay) {
      dismissLockRef.current = false;
      setShowTutorial(true);
      return;
    }
    if (dismissLockRef.current) return;
    if (showTutorial) return;
    if (shouldPlayTrinityIntro(prefs)) {
      setShowTutorial(true);
    }
  }, [prefs, forceReplay, showTutorial]);

  const tutorialProps = useMemo(
    () => ({
      audioEnabled: prefs.audioEnabled,
      volume: prefs.volume,
      reduceMotion: prefs.reduceMotion,
      autoPlay: prefs.autoPlay,
      syncOffsetMs: prefs.syncOffsetMs || 0,
      forcedPath: prefs.preferredPath || null,
      onFinished: closeTutorial,
      onSkip: closeTutorial,
    }),
    [prefs, closeTutorial]
  );

  return (
    <>
      {!showTutorial && !showSyncLab && (
        <IntelligenceShell
          userId={userId}
          onReplayIntro={replayIntro}
          onOpenSyncLab={() => setShowSyncLab(true)}
        />
      )}

      {showTutorial && !showSyncLab && (
        <Suspense fallback={null}>
          <TrinityTutorial {...tutorialProps} />
        </Suspense>
      )}

      {showSyncLab && (
        <Suspense fallback={null}>
          <TrinitySyncLab onClose={() => setShowSyncLab(false)} />
        </Suspense>
      )}

      {/* MA3-A : pont dev isolé — inactif sauf localStorage mi.ma3a.devBridge=1 */}
      <Suspense fallback={null}>
        <Ma3aDevBridge />
      </Suspense>
    </>
  );
}
