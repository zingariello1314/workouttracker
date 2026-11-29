import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import IntelligenceShell from './IntelligenceShell';
import { useAuth } from '../../context/AuthContext';
import {
  markTrinityIntroSeen,
  readTrinityPreferences,
  shouldPlayTrinityIntro,
  TRINITY_PREFS_EVENT,
} from './preferences/trinityPreferences';

const TrinityTutorial = lazy(() => import('./trinity/TrinityTutorial'));

/**
 * Onglet principal Momentum Intelligence.
 * Le didacticiel TRINITY est optionnel, lazy, et indépendant du moteur IA.
 * Après dismiss / désactivation : shell graphique des 7 espaces.
 */
export default function IntelligenceTab() {
  const { currentUser } = useAuth();
  const userId = currentUser?.id ?? null;

  const [prefs, setPrefs] = useState(() => readTrinityPreferences(userId));
  const [forceReplay, setForceReplay] = useState(false);
  const [showTutorial, setShowTutorial] = useState(() =>
    shouldPlayTrinityIntro(readTrinityPreferences(userId))
  );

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
    window.addEventListener(TRINITY_PREFS_EVENT, onUpd);
    return () => window.removeEventListener(TRINITY_PREFS_EVENT, onUpd);
  }, [userId]);

  const closeTutorial = useCallback(() => {
    dismissLockRef.current = true;
    const next = markTrinityIntroSeen(userId);
    setForceReplay(false);
    setPrefs(next);
    setShowTutorial(false);
  }, [userId]);

  const replayIntro = useCallback(() => {
    dismissLockRef.current = false;
    setForceReplay(true);
    setShowTutorial(true);
  }, []);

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
      onFinished: closeTutorial,
      onSkip: closeTutorial,
    }),
    [prefs, closeTutorial]
  );

  return (
    <>
      {!showTutorial && (
        <IntelligenceShell userId={userId} onReplayIntro={replayIntro} />
      )}

      {showTutorial && (
        <Suspense fallback={null}>
          <TrinityTutorial {...tutorialProps} />
        </Suspense>
      )}
    </>
  );
}
