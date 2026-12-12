/**
 * Invalidation métier Sport ↔ Atmosphere (inter-onglets).
 * Transporte un signal, pas le programme entier.
 */

export const ATM_SPORT_CHANNEL = 'momentum.atmosphere.sport-invalidate';
const STORAGE_KEY = 'momentum.sport.invalidate';

export function subscribeSportInvalidation(onInvalidate) {
  if (typeof window === 'undefined') return () => {};
  if (typeof BroadcastChannel === 'undefined') {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) onInvalidate?.({ via: 'storage' });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }
  const bc = new BroadcastChannel(ATM_SPORT_CHANNEL);
  bc.onmessage = (ev) => onInvalidate?.(ev.data || { via: 'broadcast' });
  return () => bc.close();
}

export function publishSportInvalidation(payload = {}) {
  if (typeof window === 'undefined') return;
  const msg = { ...payload, at: new Date().toISOString(), kind: payload.kind || 'sport' };
  try {
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    const bc = new BroadcastChannel(ATM_SPORT_CHANNEL);
    bc.postMessage(msg);
    bc.close();
  } catch {
    /* ignore */
  }
}
