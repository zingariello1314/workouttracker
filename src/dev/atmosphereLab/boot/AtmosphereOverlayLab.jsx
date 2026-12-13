import React from 'react';
import { AtmosphereLabRootInner } from '../AtmosphereLabRoot.jsx';
import { AtmosphereSportHostProvider } from '../AtmosphereSportHost.jsx';

/**
 * Lab monté SOUS les providers de l'app (Auth / AppLock / Workout / QuietQuest déjà présents) :
 * pas de second AuthProvider, donc aucune identité parallèle ni autorisation dupliquée.
 */
export default function AtmosphereOverlayLab() {
  return (
    <AtmosphereSportHostProvider>
      <AtmosphereLabRootInner overlay />
    </AtmosphereSportHostProvider>
  );
}
