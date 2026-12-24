import React, { useMemo } from 'react';
import LoadingPreview from '../loading/LoadingPreview.jsx';
import { loadLoadingAppearance } from '../loading/loadingAppearanceStore.js';
import { isCriticalBootReady } from './atmosphereBootFlags.js';

/**
 * R024 — Loading Studio réel (étape 2 du parcours Start → Loading → Atmosphere → unlock → Accueil).
 * Alimenté par les MÊMES signaux que loadingBootHost (couches honnêtes, aucun délai artificiel).
 * Disparaît dès que les couches critiques (immédiat + interactif) sont prêtes ; les couches
 * musicale / métier continuent en arrière-plan.
 */
export default function AtmosphereBootLoading({ layers }) {
  const appearance = useMemo(() => loadLoadingAppearance(), []);
  const critical = isCriticalBootReady(layers);
  if (critical) return null;
  return (
    <div
      className="atm-boot-loading"
      data-testid="atm-boot-loading"
      data-boot="1"
      data-boot-immediate={layers?.immediate || 'pending'}
      data-boot-interactive={layers?.interactive || 'pending'}
      data-boot-media={layers?.media || 'pending'}
      data-boot-sport={layers?.sport || 'pending'}
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#050508'
      }}
    >
      <LoadingPreview appearance={appearance} layers={layers} footnote={false} />
    </div>
  );
}
