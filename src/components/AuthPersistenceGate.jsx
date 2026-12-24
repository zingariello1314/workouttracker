import React, { Suspense, lazy, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { MomentumTabLoadOverlay } from './ui/MomentumBrandedLoading';
import { shouldShowAtmosphereProductionLoading } from '../services/atmosphere/atmosphereLockPrefs';

const AtmosphereProductionLoading = lazy(() =>
  import('../dev/atmosphereLab/boot/AtmosphereProductionLoading.jsx')
);

/**
 * Bloque le montage des providers de données tant que la session n'est pas résolue.
 * Évite storageKey=anonymous + écrasement des données au premier rendu après F5.
 * L’apparence Atmosphere du chargement ne dépend pas d’un PIN.
 */
export default function AuthPersistenceGate({ children }) {
  const { loading } = useAuth();
  const [atmosphereFailed, setAtmosphereFailed] = useState(false);
  const preferAtmosphere = shouldShowAtmosphereProductionLoading();

  if (loading) {
    if (preferAtmosphere && !atmosphereFailed) {
      try {
        sessionStorage.setItem('momentum.atmosphere.productionLoadingShown', String(Date.now()));
      } catch {
        /* ignore */
      }
      return (
        <Suspense
          fallback={
            <div className="min-h-screen bg-zinc-950" data-testid="atmosphere-production-loading-boot" />
          }
        >
          <AtmosphereProductionLoading
            onFail={() => setAtmosphereFailed(true)}
            fallback={
              <div className="min-h-screen flex items-center justify-center">
                <MomentumTabLoadOverlay message="Restauration de votre session…" />
              </div>
            }
          />
        </Suspense>
      );
    }
    return (
      <div className="min-h-screen flex items-center justify-center">
        <MomentumTabLoadOverlay message="Restauration de votre session…" />
      </div>
    );
  }

  return children;
}
