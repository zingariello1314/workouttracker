/**
 * Handoff de navigation Atmosphere → Accueil (UNLOCK-21 / UNLOCK-29).
 *
 * Peut transporter un contexte de navigation (raison, horodatage).
 * Ne constitue JAMAIS une preuve d'authentification ou d'autorisation.
 * L'état de sécurité reste déterminé uniquement par App Lock / Auth.
 */

const KEY = 'momentum.atmosphere.unlockHandoff';
const MAX_AGE_MS = 15_000;

/**
 * @param {{ reason?: string, destination?: string }} detail
 */
export function writeUnlockHandoff(detail = {}) {
  const payload = {
    v: 1,
    kind: 'navigation-context',
    // Explicitement NON autorisation
    isAuthorization: false,
    at: Date.now(),
    reason: String(detail.reason || 'atmosphere-unlock').slice(0, 80),
    destination: detail.destination || '/'
  };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(payload));
  } catch {
    /* ignore */
  }
  return payload;
}

/**
 * Lit et consomme le handoff. Expire après MAX_AGE_MS.
 * @returns {{ ok: boolean, payload?: object, reason?: string }}
 */
export function consumeUnlockHandoff() {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    if (!raw) return { ok: false, reason: 'absent' };
    const payload = JSON.parse(raw);
    if (!payload || payload.v !== 1 || payload.isAuthorization === true) {
      return { ok: false, reason: 'incoherent' };
    }
    if (payload.kind !== 'navigation-context') {
      return { ok: false, reason: 'incoherent' };
    }
    if (!Number.isFinite(payload.at) || Date.now() - payload.at > MAX_AGE_MS) {
      return { ok: false, reason: 'expired' };
    }
    return { ok: true, payload };
  } catch {
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    return { ok: false, reason: 'incoherent' };
  }
}

/**
 * Ne jamais utiliser pour autoriser un accès.
 */
export function assertHandoffIsNotAuthorization(payload) {
  if (!payload) return true;
  return payload.isAuthorization !== true && payload.kind === 'navigation-context';
}
