/**
 * Contrat de disponibilité Garmin pour le calendrier sport.
 *
 * Distingue explicitement :
 * - grille toujours utilisable (hors de ce module)
 * - Garmin en attente (DB ou fetch)
 * - Garmin chargé avec données
 * - Garmin chargé sans données
 * - Garmin en erreur
 *
 * `garminDataLoaded` (booléen historique) = statut « settled »
 * (ready | empty | error) — jamais « pending ».
 */

export const GARMIN_CALENDAR_STATUS = Object.freeze({
  PENDING: 'pending',
  READY: 'ready',
  EMPTY: 'empty',
  ERROR: 'error'
});

export function isGarminCalendarSettled(status) {
  return (
    status === GARMIN_CALENDAR_STATUS.READY ||
    status === GARMIN_CALENDAR_STATUS.EMPTY ||
    status === GARMIN_CALENDAR_STATUS.ERROR
  );
}

export function garminDataLoadedFromStatus(status) {
  return isGarminCalendarSettled(status);
}

export function garminPayloadPresent(data) {
  if (!data || typeof data !== 'object') return false;
  const metrics = data.dailyMetrics;
  if (metrics && typeof metrics === 'object' && Object.keys(metrics).length > 0) {
    return true;
  }
  const acts = data.activities;
  if (!acts || typeof acts !== 'object') return false;
  return ['swimming', 'jumpRope', 'cardio', 'running', 'strength'].some(
    (k) => Array.isArray(acts[k]) && acts[k].length > 0
  );
}

/**
 * Transition pure pour tests et CalendarTab.
 * @param {'init'|'db_not_ready'|'peek'|'load_ok'|'load_error'|'cache_notify'} event
 */
export function nextGarminCalendarStatus(prev, event, payload = null) {
  switch (event) {
    case 'init':
      if (garminPayloadPresent(payload)) return GARMIN_CALENDAR_STATUS.READY;
      if (payload != null && typeof payload === 'object') return GARMIN_CALENDAR_STATUS.EMPTY;
      return GARMIN_CALENDAR_STATUS.PENDING;
    case 'db_not_ready':
      // Ne jamais transformer une attente DB en « chargé ».
      return GARMIN_CALENDAR_STATUS.PENDING;
    case 'peek':
    case 'cache_notify':
    case 'load_ok':
      return garminPayloadPresent(payload)
        ? GARMIN_CALENDAR_STATUS.READY
        : GARMIN_CALENDAR_STATUS.EMPTY;
    case 'load_error':
      return GARMIN_CALENDAR_STATUS.ERROR;
    default:
      return prev || GARMIN_CALENDAR_STATUS.PENDING;
  }
}

export function garminCalendarBannerKey(status) {
  switch (status) {
    case GARMIN_CALENDAR_STATUS.PENDING:
      return 'calendar.heatmap.loadingGarminSoft';
    case GARMIN_CALENDAR_STATUS.ERROR:
      return 'calendar.heatmap.garminUnavailable';
    case GARMIN_CALENDAR_STATUS.EMPTY:
      return null; // pas de bandeau : source vide, pas « en cours »
    case GARMIN_CALENDAR_STATUS.READY:
    default:
      return null;
  }
}
