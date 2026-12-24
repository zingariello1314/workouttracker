import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAuth } from './AuthContext';
import { generateSalt, hashPassword, verifyPassword } from '../utils/authCrypto';
import { getAppLockRecord, saveAppLockRecord, getDefaultAppLockRecord } from '../services/appLock/appLockStorage';
import {
  ATMOSPHERE_LOCK_PREFS_EVENT,
  canEngageAtmosphereLockWithoutCode,
  clearSessionLocked,
  isAtmosphereLockScreenSelected,
  markSessionLocked,
  readSessionLockedUserId
} from '../services/atmosphere/atmosphereLockPrefs';
import { preloadLockWallpaperUrls } from '../utils/lockWallpaperPreload';
import { getLockOnlyWallpaperUrls, lockItemsToPersist, normalizeLockBackgroundItems } from '../utils/wallpaperTargets';
import { consumeAppLockResetToken } from '../services/appLock/appLockRecoveryApi';
import { getUserById } from '../utils/authIndexedDB';
import { createAssistantHostClient } from '../modules/intelligence/runtime/assistantHostClient';

const AppLockContext = createContext(null);
const PRIVACY_PENDING_KEY = 'mi.assistant.privacyLockPending';

const MAX_FAILED = 5;
const LOCKOUT_MS = 45_000;
const IDLE_CHECK_MS = 4_000;
const ACTIVITY_THROTTLE_MS = 400;

export const useAppLock = () => {
  const ctx = useContext(AppLockContext);
  if (!ctx) {
    throw new Error('useAppLock doit être utilisé dans AppLockProvider');
  }
  return ctx;
};

const isLockConfigured = (rec) =>
  rec &&
  rec.mode !== 'disabled' &&
  !!rec.codeHash &&
  !!rec.salt;

const pinLengthForMode = (mode) => {
  if (mode === 'pin4') return 4;
  if (mode === 'pin6') return 6;
  return null;
};

export const AppLockProvider = ({ children }) => {
  const { currentUser, loading: authLoading } = useAuth();
  const userId = currentUser?.id || null;

  const [record, setRecord] = useState(() => getDefaultAppLockRecord(''));
  const [hydrated, setHydrated] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [shakeToken, setShakeToken] = useState(0);
  const [lockoutUntilMs, setLockoutUntilMs] = useState(null);
  const [lockoutTick, setLockoutTick] = useState(0);

  const lastActivityRef = useRef(Date.now());
  const wasHiddenRef = useRef(false);
  const recordRef = useRef(record);
  recordRef.current = record;
  const [prefsEpoch, setPrefsEpoch] = useState(0);

  useEffect(() => {
    const bump = () => setPrefsEpoch((n) => n + 1);
    window.addEventListener(ATMOSPHERE_LOCK_PREFS_EVENT, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener(ATMOSPHERE_LOCK_PREFS_EVENT, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);

  const bumpActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
  }, []);

  // Charger la config quand le compte change
  useEffect(() => {
    let cancelled = false;
    if (!userId || authLoading) {
      setRecord(getDefaultAppLockRecord(userId || ''));
      setHydrated(!authLoading && !userId);
      setIsLocked(false);
      return () => {
        cancelled = true;
      };
    }
    setHydrated(false);
    (async () => {
      const r = await getAppLockRecord(userId);
      if (cancelled) return;
      setRecord(r);
      const lockUrls = getLockOnlyWallpaperUrls(r);
      if (lockUrls[0]) preloadLockWallpaperUrls([lockUrls[0]]);
      // Pas de verrouillage au chargement pour l’écran historique.
      // Atmosphere : restaurer le verrou de session pour qu’un rechargement ne contourne pas App Lock.
      const restoreAtmosphereLock =
        isAtmosphereLockScreenSelected(userId) &&
        readSessionLockedUserId() === String(userId) &&
        (isLockConfigured(r) || canEngageAtmosphereLockWithoutCode(userId));
      setIsLocked(Boolean(restoreAtmosphereLock));
      setHydrated(true);
      bumpActivity();
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, authLoading, bumpActivity]);

  const persist = useCallback(async (partial) => {
    if (!userId) return getDefaultAppLockRecord('');
    const next = await saveAppLockRecord({ ...partial, userId });
    setRecord(next);
    return next;
  }, [userId]);

  const lockNow = useCallback(() => {
    if (!userId || !hydrated) return;
    const configured = isLockConfigured(recordRef.current);
    if (!configured && !canEngageAtmosphereLockWithoutCode(userId)) return;
    setIsLocked(true);
    if (isAtmosphereLockScreenSelected(userId)) markSessionLocked(userId);
    // Masquage UI immédiat (nécessaire) + révocation serveur via pont hôte (indépendant du montage MI).
    // Purge locale du jeton même si IntelligenceRuntime n'est pas monté (ex. depuis Sport).
    try {
      sessionStorage.removeItem('mi.assistant.sessionToken');
    } catch {
      /* ignore */
    }
    try {
      localStorage.setItem('mi.assistant.privacyEpoch', String(Date.now()));
    } catch {
      /* ignore quota */
    }
    window.dispatchEvent(new CustomEvent('momentum:app-locked', { detail: { userId } }));
    void (async () => {
      try {
        const host = createAssistantHostClient();
        let out = await host.privacyLock();
        let ok = out?.status === 200 && out?.json?.ok === true;
        // Une reprise unique si le pont n'a pas confirmé (réseau / course).
        if (!ok) {
          out = await host.privacyLock();
          ok = out?.status === 200 && out?.json?.ok === true;
        }
        if (!ok) {
          // UI reste verrouillée. closedOnFailure hôte = filet disque + refus prochaines
          // validations session — ≠ purge sessionStorage seule.
          const closedOnFailure = Boolean(out?.json?.closedOnFailure);
          try {
            localStorage.setItem(
              PRIVACY_PENDING_KEY,
              JSON.stringify({
                userId,
                at: Date.now(),
                reason: out?.json?.error || `http_${out?.status}`,
                serverRevocationConfirmed: false,
                closedOnFailure,
                residualWindow: out?.json?.residualWindow || null,
                localSessionCleared: true,
              }),
            );
          } catch {
            /* ignore */
          }
          window.dispatchEvent(
            new CustomEvent('momentum:privacy-lock-failed', {
              detail: {
                userId,
                status: out?.status,
                error: out?.json?.error || out?.json?.message,
                serverRevocationConfirmed: false,
                closedOnFailure,
              },
            }),
          );
        } else {
          try {
            localStorage.removeItem(PRIVACY_PENDING_KEY);
          } catch {
            /* ignore */
          }
        }
      } catch (e) {
        try {
          localStorage.setItem(
            PRIVACY_PENDING_KEY,
            JSON.stringify({
              userId,
              at: Date.now(),
              reason: String(e?.message || e),
              serverRevocationConfirmed: false,
              localSessionCleared: true,
            }),
          );
        } catch {
          /* ignore */
        }
        window.dispatchEvent(
          new CustomEvent('momentum:privacy-lock-failed', {
            detail: { userId, error: String(e?.message || e), serverRevocationConfirmed: false },
          }),
        );
      }
    })();
  }, [userId, hydrated]);

  // Écoute globale : verrouillage manuel (Header, raccourcis)
  useEffect(() => {
    const onRequest = () => lockNow();
    window.addEventListener('momentum:app-lock-request', onRequest);
    return () => window.removeEventListener('momentum:app-lock-request', onRequest);
  }, [lockNow]);

  const applyLockoutIfNeeded = useCallback(
    async (failed) => {
      if (!userId) return;
      const r = recordRef.current;
      if (failed >= MAX_FAILED) {
        const until = new Date(Date.now() + LOCKOUT_MS).toISOString();
        await persist({ failedAttempts: 0, lockoutUntil: until });
        setLockoutUntilMs(Date.now() + LOCKOUT_MS);
        return;
      }
      await persist({ failedAttempts: failed });
    },
    [userId, persist],
  );

  const unlockWithoutCode = useCallback(async () => {
    if (!userId) return { success: false, error: 'NO_USER' };
    if (isLockConfigured(recordRef.current)) {
      return { success: false, error: 'CODE_REQUIRED' };
    }
    setIsLocked(false);
    clearSessionLocked();
    bumpActivity();
    void (async () => {
      try {
        const host = createAssistantHostClient();
        await host.privacyUnlock();
      } catch {
        /* ignore — réappairage reste requis */
      }
      window.dispatchEvent(new CustomEvent('momentum:app-unlocked', { detail: { userId } }));
    })();
    return { success: true };
  }, [userId, bumpActivity]);

  const unlockWithCode = useCallback(
    async (code) => {
      if (!userId) return { success: false, error: 'NO_USER' };
      const r = recordRef.current;
      if (!isLockConfigured(r)) {
        return unlockWithoutCode();
      }
      if (r.lockoutUntil) {
        const until = new Date(r.lockoutUntil).getTime();
        if (until > Date.now()) {
          setLockoutUntilMs(until);
          return { success: false, error: 'LOCKOUT' };
        }
      }

      const ok = await verifyPassword(code, r.salt, r.codeHash);
      if (ok) {
        await persist({ failedAttempts: 0, lockoutUntil: null });
        setLockoutUntilMs(null);
        setIsLocked(false);
        clearSessionLocked();
        bumpActivity();
        // Déverrouiller l'autorité serveur — sans réactiver les jetons révoqués.
        void (async () => {
          try {
            const host = createAssistantHostClient();
            await host.privacyUnlock();
          } catch {
            /* ignore — réappairage reste requis */
          }
          window.dispatchEvent(new CustomEvent('momentum:app-unlocked', { detail: { userId } }));
        })();
        return { success: true };
      }

      setShakeToken((t) => t + 1);
      const failed = (r.failedAttempts || 0) + 1;
      await applyLockoutIfNeeded(failed);
      return { success: false, error: 'BAD_CODE' };
    },
    [userId, persist, applyLockoutIfNeeded, bumpActivity, unlockWithoutCode],
  );

  const updateSettings = useCallback(
    async (partial) => {
      if (!userId) return { success: false, error: 'NO_USER' };
      await persist(partial);
      return { success: true };
    },
    [userId, persist],
  );

  const setNewCode = useCallback(
    async (plainCode, mode) => {
      if (!userId) return { success: false, error: 'NO_USER' };
      const len = pinLengthForMode(mode);
      if (mode === 'pin4' || mode === 'pin6') {
        if (!/^\d+$/.test(plainCode) || plainCode.length !== len) {
          return { success: false, error: 'INVALID_PIN' };
        }
      } else if (mode === 'alphanumeric') {
        if (plainCode.length < 4 || plainCode.length > 64) {
          return { success: false, error: 'INVALID_LENGTH' };
        }
      } else {
        return { success: false, error: 'INVALID_MODE' };
      }
      const salt = generateSalt(16);
      const codeHash = await hashPassword(plainCode, salt);
      await persist({
        mode,
        salt,
        codeHash,
        failedAttempts: 0,
        lockoutUntil: null,
      });
      return { success: true };
    },
    [userId, persist],
  );

  const clearCodeAndDisable = useCallback(async () => {
    if (!userId) return { success: false, error: 'NO_USER' };
    await persist({
      mode: 'disabled',
      salt: null,
      codeHash: null,
      failedAttempts: 0,
      lockoutUntil: null,
    });
    setIsLocked(false);
    return { success: true };
  }, [userId, persist]);

  const setLockBackground = useCallback(
    async (dataUrlOrNull) => {
      if (!userId) return { success: false, error: 'NO_USER' };
      const items = dataUrlOrNull ? [{ dataUrl: dataUrlOrNull, liked: false, hidden: false }] : [];
      await persist(lockItemsToPersist(items));
      return { success: true };
    },
    [userId, persist],
  );

  const setLockBackgroundUrls = useCallback(
    async (urls) => {
      if (!userId) return { success: false, error: 'NO_USER' };
      const list = Array.isArray(urls) ? urls.filter(Boolean) : [];
      await persist(lockItemsToPersist(list.map((dataUrl) => ({ dataUrl, liked: false, hidden: false }))));
      return { success: true };
    },
    [userId, persist],
  );

  const addLockOnlyBackground = useCallback(
    async (dataUrl) => {
      if (!userId || !dataUrl) return { success: false, error: 'NO_USER' };
      const prev = normalizeLockBackgroundItems(recordRef.current);
      const next = [...prev, { dataUrl, liked: false, hidden: false }];
      await persist(lockItemsToPersist(next));
      return { success: true };
    },
    [userId, persist],
  );

  const removeLockOnlyBackgroundAt = useCallback(
    async (index) => {
      if (!userId) return { success: false, error: 'NO_USER' };
      const prev = [...normalizeLockBackgroundItems(recordRef.current)];
      if (index < 0 || index >= prev.length) return { success: false, error: 'BAD_INDEX' };
      prev.splice(index, 1);
      await persist(lockItemsToPersist(prev));
      return { success: true };
    },
    [userId, persist],
  );

  const patchLockOnlyBackgroundAt = useCallback(
    async (index, patch) => {
      if (!userId) return { success: false, error: 'NO_USER' };
      const prev = [...normalizeLockBackgroundItems(recordRef.current)];
      if (index < 0 || index >= prev.length) return { success: false, error: 'BAD_INDEX' };
      prev[index] = { ...prev[index], ...patch };
      await persist(lockItemsToPersist(prev));
      return { success: true };
    },
    [userId, persist],
  );

  /**
   * Après vérification e-mail + resetToken : consomme le jeton serveur puis enregistre le nouveau code app lock et déverrouille.
   */
  const completeEmailRecovery = useCallback(
    async ({ email, resetToken, newPlainCode, mode }) => {
      if (!userId) return { success: false, error: 'NO_USER' };
      const cons = await consumeAppLockResetToken(email, resetToken);
      if (!cons.ok) {
        return { success: false, error: cons.error || 'TOKEN_INVALID' };
      }
      const sc = await setNewCode(newPlainCode, mode);
      if (!sc.success) {
        return {
          success: false,
          error: sc.error || 'SET_FAILED',
          hint: "Le jeton a été utilisé. Demandez un nouveau code e-mail si le nouveau code n'a pas été enregistré.",
        };
      }
      await persist({ failedAttempts: 0, lockoutUntil: null });
      setLockoutUntilMs(null);
      setIsLocked(false);
      bumpActivity();
      return { success: true };
    },
    [userId, setNewCode, persist, bumpActivity],
  );

  /**
   * Réinitialisation gratuite 100 % locale : mot de passe du compte Momentum (IndexedDB), aucun e-mail.
   */
  const resetAppLockWithMainAccountPassword = useCallback(
    async (mainPassword, newPlainCode, mode) => {
      if (!userId) return { success: false, error: 'NO_USER' };
      const pwd = (mainPassword || '').trim();
      if (!pwd) return { success: false, error: 'EMPTY_PASSWORD' };

      const user = await getUserById(userId);
      let mainOk = false;
      if (user?.passwordSalt && user?.passwordHash) {
        // Compte local / hybride avec hash IndexedDB
        mainOk = await verifyPassword(pwd, user.passwordSalt, user.passwordHash);
      } else {
        // Auth serveur : pas de salt/hash locaux (upsertServerUserLocally) —
        // réauthentification légitime via POST /auth/login (aucun secret dupliqué en IDB).
        try {
          const { isServerAuthMode, serverLogin } = await import('../utils/serverAuthApi.js');
          if (!isServerAuthMode()) {
            return { success: false, error: 'NO_ACCOUNT_PASSWORD' };
          }
          const username = (user?.username || currentUser?.username || '').trim();
          if (!username) {
            return { success: false, error: 'NO_ACCOUNT_PASSWORD' };
          }
          await serverLogin({ username, password: pwd });
          mainOk = true;
        } catch {
          return { success: false, error: 'BAD_MAIN_PASSWORD' };
        }
      }
      if (!mainOk) {
        return { success: false, error: 'BAD_MAIN_PASSWORD' };
      }

      const sc = await setNewCode(newPlainCode, mode);
      if (!sc.success) return sc;

      await persist({ failedAttempts: 0, lockoutUntil: null });
      setLockoutUntilMs(null);
      setIsLocked(false);
      bumpActivity();
      return { success: true };
    },
    [userId, currentUser?.username, setNewCode, persist, bumpActivity],
  );

  // Inactivité
  useEffect(() => {
    if (!userId || !hydrated || authLoading) return;
    if (!isLockConfigured(record) && !canEngageAtmosphereLockWithoutCode(userId)) return;
    if (record.idleMinutes == null) return;

    const idleMs = record.idleMinutes * 60_000;
    const tick = () => {
      if (!isLockConfigured(recordRef.current) && !canEngageAtmosphereLockWithoutCode(userId)) return;
      if (recordRef.current.idleMinutes == null) return;
      const limit = recordRef.current.idleMinutes * 60_000;
      if (Date.now() - lastActivityRef.current >= limit) {
        setIsLocked(true);
        if (isAtmosphereLockScreenSelected(userId)) markSessionLocked(userId);
      }
    };
    const id = window.setInterval(tick, IDLE_CHECK_MS);
    return () => window.clearInterval(id);
  }, [userId, hydrated, authLoading, record.idleMinutes, record.mode, record.codeHash, record.salt, prefsEpoch]);

  // Activité utilisateur (fenêtre)
  useEffect(() => {
    if (!userId || !hydrated) return;
    let last = 0;
    const onAct = () => {
      if (isLocked) return;
      const now = Date.now();
      if (now - last < ACTIVITY_THROTTLE_MS) return;
      last = now;
      bumpActivity();
    };
    const opts = { capture: true, passive: true };
    window.addEventListener('pointerdown', onAct, opts);
    window.addEventListener('keydown', onAct, opts);
    window.addEventListener('wheel', onAct, opts);
    window.addEventListener('scroll', onAct, opts);
    return () => {
      window.removeEventListener('pointerdown', onAct, opts);
      window.removeEventListener('keydown', onAct, opts);
      window.removeEventListener('wheel', onAct, opts);
      window.removeEventListener('scroll', onAct, opts);
    };
  }, [userId, hydrated, isLocked, bumpActivity]);

  // Arrière-plan
  useEffect(() => {
    if (!userId || !hydrated) return;
    const onVis = () => {
      const r = recordRef.current;
      if (document.visibilityState === 'hidden') {
        wasHiddenRef.current = true;
        return;
      }
      if (document.visibilityState === 'visible' && wasHiddenRef.current) {
        wasHiddenRef.current = false;
        if (
          r.lockOnBackground &&
          (isLockConfigured(r) || canEngageAtmosphereLockWithoutCode(userId))
        ) {
          setIsLocked(true);
          if (isAtmosphereLockScreenSelected(userId)) markSessionLocked(userId);
        }
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [userId, hydrated]);

  // Déverrouillage forcé à la déconnexion
  useEffect(() => {
    if (!userId) {
      setIsLocked(false);
      clearSessionLocked();
    }
  }, [userId]);

  const lockoutRemainingMs = useMemo(() => {
    if (!lockoutUntilMs) return 0;
    const d = lockoutUntilMs - Date.now();
    return d > 0 ? d : 0;
  }, [lockoutUntilMs, record.lockoutUntil, lockoutTick]);

  useEffect(() => {
    if (!lockoutUntilMs || Date.now() >= lockoutUntilMs) return undefined;
    const id = window.setInterval(() => setLockoutTick((x) => x + 1), 400);
    return () => window.clearInterval(id);
  }, [lockoutUntilMs]);

  useEffect(() => {
    const r = record.lockoutUntil;
    if (!r) {
      setLockoutUntilMs(null);
      return;
    }
    const t = new Date(r).getTime();
    if (t > Date.now()) setLockoutUntilMs(t);
    else setLockoutUntilMs(null);
  }, [record.lockoutUntil]);

  const canUseAppLock = !!userId && hydrated && !authLoading;
  const lockReady = canUseAppLock && isLockConfigured(record);
  const atmosphereSelected = Boolean(prefsEpoch >= 0 && userId && isAtmosphereLockScreenSelected(userId));
  const canLock = canUseAppLock && (lockReady || atmosphereSelected);

  const value = useMemo(
    () => ({
      record,
      hydrated,
      isLocked,
      shakeToken,
      lockoutRemainingMs,
      canUseAppLock,
      lockReady,
      canLock,
      atmosphereSelected,
      lockNow,
      unlockWithCode,
      unlockWithoutCode,
      updateSettings,
      setNewCode,
      clearCodeAndDisable,
      setLockBackground,
      setLockBackgroundUrls,
      addLockOnlyBackground,
      removeLockOnlyBackgroundAt,
      patchLockOnlyBackgroundAt,
      bumpActivity,
      completeEmailRecovery,
      resetAppLockWithMainAccountPassword,
    }),
    [
      record,
      hydrated,
      isLocked,
      shakeToken,
      lockoutRemainingMs,
      canUseAppLock,
      lockReady,
      canLock,
      atmosphereSelected,
      lockNow,
      unlockWithCode,
      unlockWithoutCode,
      updateSettings,
      setNewCode,
      clearCodeAndDisable,
      setLockBackground,
      setLockBackgroundUrls,
      addLockOnlyBackground,
      removeLockOnlyBackgroundAt,
      patchLockOnlyBackgroundAt,
      bumpActivity,
      completeEmailRecovery,
      resetAppLockWithMainAccountPassword,
    ],
  );

  return <AppLockContext.Provider value={value}>{children}</AppLockContext.Provider>;
};
