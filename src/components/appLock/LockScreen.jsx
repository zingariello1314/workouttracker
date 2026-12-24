import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppLock } from '../../context/AppLockContext';
import { useAuth } from '../../context/AuthContext';
import { GlslHills } from '../ui/glsl-hills';
import { MomentumLockBackground } from '../ui/MomentumBrandedLoading';
import { useLockWallpaperPlayback } from '../../hooks/useLockWallpaperUrls';
import AppLockCodePanel from './AppLockCodePanel';
import {
  ATMOSPHERE_LOCK_PREFS_EVENT,
  isAtmosphereLockScreenSelected
} from '../../services/atmosphere/atmosphereLockPrefs';
import {
  publishAtmosphereRuntime,
  resolveAtmosphereRuntime
} from '../../services/atmosphere/atmosphereRuntimeMode';

const AtmosphereProductionLock = lazy(() => import('../../dev/atmosphereLab/boot/AtmosphereProductionLock.jsx'));

/**
 * Écran de verrouillage plein écran : fond personnalisé + panneau App Lock historique.
 * Le panneau de code est partagé avec Atmosphere (U10 / présentation legacy).
 */
const LockScreen = () => {
  const { record } = useAppLock();
  const bg = record.lockBackgroundDataUrl;
  const lockPlayback = useLockWallpaperPlayback();
  const lockWallpaperUrls = lockPlayback.urls;
  const bgRef = useRef(null);
  const advanceOnClick = lockPlayback.advanceOnClick;
  const hasCustomBg = lockWallpaperUrls.length > 0 || Boolean(bg);

  const handleBackdropClick = useCallback(() => {
    if (!advanceOnClick) return;
    bgRef.current?.advance?.();
  }, [advanceOnClick]);

  return (
    <motion.div
      className="fixed inset-0 z-[10000] flex flex-col items-center justify-center px-4 py-8 text-white"
      initial={false}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={handleBackdropClick}
    >
      <div className="absolute inset-0 overflow-hidden bg-zinc-950">
        {hasCustomBg ? (
          <MomentumLockBackground
            ref={bgRef}
            dataUrls={lockWallpaperUrls.length > 0 ? lockWallpaperUrls : undefined}
            dataUrl={lockWallpaperUrls.length > 0 ? undefined : bg}
            variant="lock"
            rotationMs={lockPlayback.rotationMs}
            pauseAutoRotation={false}
            order={lockPlayback.order}
            weights={lockPlayback.weights}
          />
        ) : (
          <GlslHills cameraZ={125} planeSize={256} speed={0.5} className="z-0" />
        )}
        {!hasCustomBg ? (
          <>
            <div className="absolute inset-0 z-[2] bg-zinc-950/22" />
            <div className="absolute inset-0 z-[3] bg-gradient-to-b from-transparent via-zinc-950/12 to-zinc-950/52 pointer-events-none" />
          </>
        ) : null}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <AppLockCodePanel embedded />
      </motion.div>
    </motion.div>
  );
};

export default LockScreen;

export const AppLockGate = () => {
  const { isLocked, lockReady, unlockWithoutCode } = useAppLock();
  const { currentUser } = useAuth();
  const userId = currentUser?.id || null;
  const [atmosphereFailed, setAtmosphereFailed] = useState(false);
  const [preferAtmosphere, setPreferAtmosphere] = useState(() => isAtmosphereLockScreenSelected(userId));

  useEffect(() => {
    const sync = () => setPreferAtmosphere(isAtmosphereLockScreenSelected(userId));
    sync();
    window.addEventListener(ATMOSPHERE_LOCK_PREFS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ATMOSPHERE_LOCK_PREFS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [userId]);

  useEffect(() => {
    if (!isLocked) setAtmosphereFailed(false);
  }, [isLocked]);

  useEffect(() => {
    if (!preferAtmosphere) return undefined;
    import('../../dev/atmosphereLab/boot/AtmosphereProductionLock.jsx').catch(() => {});
    return undefined;
  }, [preferAtmosphere]);

  useEffect(() => {
    publishAtmosphereRuntime(
      resolveAtmosphereRuntime({
        userId,
        lockReady,
        isLocked,
        surface: 'lock'
      })
    );
  }, [userId, lockReady, isLocked, preferAtmosphere]);

  const lockVisible = Boolean(isLocked && (lockReady || preferAtmosphere));
  const useAtmosphere = Boolean(lockVisible && preferAtmosphere && !atmosphereFailed);

  return (
    <AnimatePresence>
      {lockVisible ? (
        useAtmosphere ? (
          <Suspense
            key="atm-lock"
            fallback={
              <div
                className="fixed inset-0 z-[10000] bg-zinc-950"
                data-testid="atmosphere-production-lock-fallback-loading"
              />
            }
          >
            <AtmosphereProductionLock onFail={() => setAtmosphereFailed(true)} />
          </Suspense>
        ) : lockReady ? (
          <LockScreen key="lock" />
        ) : atmosphereFailed && preferAtmosphere ? (
          <div
            key="atm-unsecured-fallback"
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-zinc-950"
            data-testid="atm-production-fallback-pin"
          >
            <button
              type="button"
              data-testid="atm-production-unlock-without-code"
              className="atm-production-unlock-without-code"
              onClick={() => {
                void unlockWithoutCode?.();
              }}
            >
              Entrer dans Momentum
            </button>
          </div>
        ) : null
      ) : null}
    </AnimatePresence>
  );
};
