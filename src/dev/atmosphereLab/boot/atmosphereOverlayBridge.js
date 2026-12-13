/**
 * R024 — pont entre le Lab monté en overlay (accès transversal depuis Momentum)
 * et les helpers de navigation de sortie.
 *
 * Quand un overlay est actif, "sortir" = fermer l'overlay : aucune navigation de page, aucun
 * handoff écrit (donc rien qui puisse être pris pour une autorisation), aucun remount de l'app.
 * R025 : ce pont ne pose jamais `momentum.atmosphere.unlockHandoff` et n'accorde pas l'auth.
 */

let exitHandler = null;

export function registerOverlayExit(fn) {
  exitHandler = typeof fn === 'function' ? fn : null;
  return () => {
    if (exitHandler === fn) exitHandler = null;
  };
}

export function isOverlayActive() {
  return exitHandler !== null;
}

/**
 * @param {{ kind: 'home'|'return-context'|'require-auth'|'exit', reason?: string, path?: string }} detail
 * @returns {boolean} true si l'overlay a pris en charge la sortie
 */
export function exitViaOverlay(detail) {
  if (!exitHandler) return false;
  exitHandler(detail);
  return true;
}
