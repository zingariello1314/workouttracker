/**
 * Host expérimental de chargement relié aux signaux réels (LOAD-09).
 * Réversible — n’écrase pas le démarrage historique par défaut.
 */

import { computeHonestLoadingProgress } from './loadingModels.js';

/**
 * Agrège les signaux de disponibilité Atmosphere Lab.
 * @param {{
 *   authLoading?: boolean,
 *   isAuthenticated?: boolean,
 *   bridgeStatus?: string,
 *   sportMode?: string,
 *   mediaReady?: boolean,
 *   unlockReady?: boolean,
 *   backgroundReady?: boolean,
 *   clockReady?: boolean
 * }} signals
 */
export function mapSignalsToLoadingLayers(signals = {}) {
  const authReady = signals.authLoading === false;
  const immediate =
    signals.backgroundReady !== false && signals.clockReady !== false
      ? 'ready'
      : 'pending';
  const interactive =
    authReady && signals.unlockReady !== false
      ? 'ready'
      : authReady
        ? 'pending'
        : 'pending';
  let media = 'pending';
  if (signals.mediaReady === true) media = 'ready';
  else if (signals.bridgeStatus === 'error' || signals.bridgeStatus === 'denied') media = 'skipped';

  let sport = 'pending';
  if (signals.sportMode === 'canonical-readonly' || signals.sportMode === 'available') {
    sport = 'ready';
  } else if (
    signals.sportMode === 'auth_identity_missing' ||
    signals.sportMode === 'source_unavailable'
  ) {
    sport = 'skipped';
  }

  return { immediate, interactive, media, sport };
}

/**
 * Mesures LOAD-07 — horodatages relatifs au démarrage.
 */
export function createLoadingMetricsCollector() {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const marks = {};
  return {
    mark(name) {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (marks[name] == null) marks[name] = Math.round(now - t0);
      return marks[name];
    },
    snapshot() {
      return { ...marks, startedAt: t0 };
    }
  };
}

export function evaluateLoadingProgressFromLab(signals) {
  const layers = mapSignalsToLoadingLayers(signals);
  return {
    layers,
    progress: computeHonestLoadingProgress({ layers })
  };
}

function layerToHistoricalStep(status) {
  if (status === 'ready' || status === 'skipped') return 'done';
  if (status === 'error') return 'pending';
  return 'loading';
}

/**
 * L07 — mêmes étapes que le Welcome Gate, pilotées par les couches réelles.
 * Aucun pourcentage : pending reste « loading », ready/skipped deviennent « done ».
 */
export function mapLayersToHistoricalSteps(layers = {}) {
  const immediate = layerToHistoricalStep(layers.immediate);
  const interactive = layerToHistoricalStep(layers.interactive);
  const media = layerToHistoricalStep(layers.media);
  const sport = layerToHistoricalStep(layers.sport);
  return {
    session: interactive,
    profile: interactive,
    avatar: interactive,
    homeImages: immediate,
    robot: media,
    background: immediate,
    today: sport
  };
}
