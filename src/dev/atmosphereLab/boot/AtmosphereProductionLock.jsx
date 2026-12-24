import React from 'react';
import { useAppLock } from '../../../context/AppLockContext.jsx';
import { useAuth } from '../../../context/AuthContext.jsx';
import {
  readSurfacePrefs,
  resolveSurfaceSceneId
} from '../../../services/atmosphere/atmosphereLockPrefs.js';
import { loadScenePack } from '../sceneStore.js';
import AtmosphereProductionSurface, {
  AtmosphereProductionLockFallback
} from './AtmosphereProductionSurface.jsx';

/**
 * Écran de verrouillage produit : Atmosphere par-dessus Momentum.
 * App Lock reste la seule autorité. Une erreur de rendu retombe sur l’écran historique
 * sans déverrouiller. Sans code, le fallback invite à entrer — ce n’est pas un App Lock.
 */
export default function AtmosphereProductionLock({ onFail }) {
  const { currentUser } = useAuth();
  const { lockReady, unlockWithoutCode } = useAppLock();
  const userId = currentUser?.id || null;
  const prefs = readSurfacePrefs(userId);
  const pack = userId ? loadScenePack({ userId }) : null;
  const sceneId = resolveSurfaceSceneId(prefs, 'lock', pack);

  const fallback = (
    <AtmosphereProductionLockFallback
      lockReady={lockReady}
      onEnter={() => {
        if (!lockReady) void unlockWithoutCode?.();
      }}
    />
  );

  return (
    <AtmosphereProductionSurface
      surface="lock"
      sceneId={sceneId}
      onFail={onFail}
      fallback={fallback}
    />
  );
}
