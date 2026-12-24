/**
 * Host expérimental Atmosphere sous providers Momentum (préparation A4.3).
 *
 * Ce module documente et expose le montage sous Auth + AppLock déjà présents
 * dans AtmosphereLabRoot. Les mutations live utilisateur restent gated :
 * canMutate/allowPersist ne passent à true QUE via un harness isolé
 * (Memory ou LocalWorkoutRepository atm-iso-*), jamais via query string seule.
 * Wipe IDB : requiert `ephemeralProfileVerified` / `__ATM_EPHEMERAL_USER_DATA_DIR__`
 * (userDataDir Playwright) — `?atmosphereMutateIdb=1` n’autorise jamais le wipe.
 *
 * Remplacement de LockScreen / Welcome Gate : NO-GO jusqu’à décision explicite.
 */

import React, { createContext, useContext, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useAppLock } from '../../context/AppLockContext';
import {
  createIsolatedIdbSportMutationHarness,
  isolatedIdbMutationAuth,
  DEFAULT_ISOLATED_IDB_SCOPE
} from './sportCanonicalMutations.js';
import {
  createIsolatedSportMutationHarness,
  isolatedMutationAuth
} from './sportMutationGateway.js';

const AtmosphereSportHostContext = createContext(null);

export function readAtmosphereMutationHostMode() {
  if (typeof window === 'undefined') return 'none';
  try {
    const q = new URLSearchParams(window.location.search);
    if (q.get('atmosphereMutateIdb') === '1') return 'idb-isolated';
    if (q.get('atmosphereMutateIsolated') === '1') return 'memory-isolated';
    return 'none';
  } catch {
    return 'none';
  }
}

/**
 * Provider optionnel — n’active pas les mutations sur le scope utilisateur.
 */
export function AtmosphereSportHostProvider({ children }) {
  const { isAuthenticated, currentUser } = useAuth();
  const appLock = useAppLock();
  const mode = readAtmosphereMutationHostMode();

  const value = useMemo(() => {
    const privacyLocked = Boolean(appLock?.isLocked && (appLock?.lockReady || appLock?.canLock));
    let harness = null;
    let auth = {
      canMutate: false,
      allowPersist: false,
      reason: 'live-user-mutations-gated'
    };

    if (mode === 'idb-isolated') {
      harness = createIsolatedIdbSportMutationHarness({ scopeKey: DEFAULT_ISOLATED_IDB_SCOPE });
      auth = isolatedIdbMutationAuth(DEFAULT_ISOLATED_IDB_SCOPE);
    } else if (mode === 'memory-isolated') {
      harness = createIsolatedSportMutationHarness({});
      auth = isolatedMutationAuth();
    }

    return {
      mode,
      harness,
      auth,
      privacyLocked,
      // UNLOCK-20 : lecture sensible refusée si App Lock actif
      allowSensitiveRead: Boolean(isAuthenticated) && !privacyLocked,
      userId: currentUser?.id || null,
      preparedForA43: true,
      productionLockScreenSwap: false
    };
  }, [mode, appLock?.isLocked, appLock?.lockReady, appLock?.canLock, isAuthenticated, currentUser?.id]);

  return (
    <AtmosphereSportHostContext.Provider value={value}>{children}</AtmosphereSportHostContext.Provider>
  );
}

export function useAtmosphereSportHost() {
  return useContext(AtmosphereSportHostContext);
}
