import React, { useMemo, useState } from 'react';
import { useAuth } from '../../../context/AuthContext.jsx';
import { useAppLock } from '../../../context/AppLockContext.jsx';
import {
  readSurfacePrefs,
  resolveSurfaceSceneId
} from '../../../services/atmosphere/atmosphereLockPrefs.js';
import { loadScenePack } from '../sceneStore.js';
import AtmosphereProductionSurface from './AtmosphereProductionSurface.jsx';
import { MomentumWelcomeGate } from '../../../components/ui/MomentumBrandedLoading';

/**
 * Welcome Gate produit Atmosphere. N’authentifie pas et ne déverrouille pas App Lock.
 * Après « Entrer », HomePage conserve le parcours historique (dont lockNow si un verrou existe).
 */
export default function AtmosphereProductionWelcome({ onComplete, historicalProps }) {
  const { currentUser } = useAuth();
  const { lockReady } = useAppLock();
  const userId = currentUser?.id || null;
  void lockReady;
  const [failed, setFailed] = useState(false);
  const prefs = useMemo(() => readSurfacePrefs(userId), [userId]);
  const pack = userId ? loadScenePack({ userId }) : null;
  const sceneId = resolveSurfaceSceneId(prefs, 'welcome', pack);

  if (failed || prefs.welcome !== 'atmosphere') {
    return <MomentumWelcomeGate {...historicalProps} />;
  }

  return (
    <AtmosphereProductionSurface
      surface="welcome"
      sceneId={sceneId}
      onFail={() => setFailed(true)}
      onComplete={onComplete}
      fallback={<MomentumWelcomeGate {...historicalProps} />}
    />
  );
}

export function isAtmosphereWelcomeSelected(userId) {
  return readSurfacePrefs(userId).welcome === 'atmosphere';
}
