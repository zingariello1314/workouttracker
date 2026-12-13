/**
 * Préférence consentement commandes musicales — périmètre utilisateur / appareil,
 * indépendante de la scène Atmosphere.
 */

const KEY = 'momentum:atmosphere:mediaControlPreference';

export function loadMediaControlPreference() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { decided: false, allowed: false, decidedAt: null };
    const parsed = JSON.parse(raw);
    return {
      decided: Boolean(parsed?.decided),
      allowed: Boolean(parsed?.allowed),
      decidedAt: parsed?.decidedAt || null
    };
  } catch {
    return { decided: false, allowed: false, decidedAt: null };
  }
}

export function saveMediaControlPreference({ allowed }) {
  const next = {
    decided: true,
    allowed: Boolean(allowed),
    decidedAt: new Date().toISOString()
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore quota */
  }
  return next;
}

export function clearMediaControlPreference() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
