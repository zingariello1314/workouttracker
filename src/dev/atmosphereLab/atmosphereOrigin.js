/**
 * Alignement d'origin pour Atmosphere Lab.
 * IndexedDB est isolé par origin : localhost ≠ 127.0.0.1.
 * L'origin habituelle Momentum (Sport) est localhost — le Lab doit y accéder.
 */

export const ATMOSPHERE_ORIGIN_KEEP_PARAM = 'atmosphereOrigin';
export const PREFERRED_MOMENTUM_HOST = 'localhost';

export function describeAtmosphereOrigin(loc = typeof window !== 'undefined' ? window.location : null) {
  if (!loc) {
    return {
      origin: null,
      hostname: null,
      port: null,
      href: null,
      isLoopback: false,
      preferredHost: PREFERRED_MOMENTUM_HOST
    };
  }
  const hostname = loc.hostname || '';
  return {
    origin: loc.origin || null,
    hostname,
    port: loc.port || '',
    href: loc.href || null,
    isLoopback: hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]',
    preferredHost: PREFERRED_MOMENTUM_HOST,
    matchesPreferred: hostname === PREFERRED_MOMENTUM_HOST
  };
}

export function siblingLoopbackOrigin(loc = typeof window !== 'undefined' ? window.location : null) {
  const info = describeAtmosphereOrigin(loc);
  if (!info.isLoopback || !loc) return null;
  const host = info.hostname === '127.0.0.1' ? 'localhost' : '127.0.0.1';
  const port = info.port ? `:${info.port}` : '';
  const proto = loc.protocol || 'http:';
  return `${proto}//${host}${port}`;
}

/**
 * Redirige 127.0.0.1 → localhost (même port / query) sauf opt-out explicite.
 * @returns {boolean} true si une redirection a été déclenchée
 */
export function maybeRedirectAtmosphereLabToPreferredOrigin(
  loc = typeof window !== 'undefined' ? window.location : null
) {
  if (!loc || typeof loc.replace !== 'function') return false;
  const q = new URLSearchParams(loc.search || '');
  if (q.get('atmosphereLab') !== '1') return false;
  if (q.get(ATMOSPHERE_ORIGIN_KEEP_PARAM) === 'keep') return false;
  if (loc.hostname !== '127.0.0.1' && loc.hostname !== '[::1]') return false;

  const port = loc.port ? `:${loc.port}` : '';
  const next = new URL(`${loc.protocol}//${PREFERRED_MOMENTUM_HOST}${port}${loc.pathname}${loc.search}${loc.hash}`);
  // Évite une boucle si déjà sur localhost
  if (next.href === loc.href) return false;
  loc.replace(next.href);
  return true;
}

export function buildPreferredAtmosphereLabUrl(
  loc = typeof window !== 'undefined' ? window.location : null
) {
  if (!loc) return null;
  const port = loc.port ? `:${loc.port}` : '';
  const proto = loc.protocol || 'http:';
  const q = new URLSearchParams(loc.search || '');
  q.set('atmosphereLab', '1');
  q.delete(ATMOSPHERE_ORIGIN_KEEP_PARAM);
  return `${proto}//${PREFERRED_MOMENTUM_HOST}${port}${loc.pathname}?${q.toString()}${loc.hash || ''}`;
}
