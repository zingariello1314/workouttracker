/**
 * Viewport logique Scene Studio (STUDIO-01 / STUDIO-02).
 * Sépare taille logique (composition) et taille visuelle (échelle éditeur).
 */

export const STUDIO_PREVIEW_FAITHFUL = 'faithful';
export const STUDIO_PREVIEW_RESPONSIVE = 'responsive';

/**
 * Calcule l’échelle uniforme pour faire tenir logical dans available.
 */
export function fitUniformScale(logicalW, logicalH, availableW, availableH, padding = 8) {
  const aw = Math.max(1, availableW - padding * 2);
  const ah = Math.max(1, availableH - padding * 2);
  const lw = Math.max(1, logicalW);
  const lh = Math.max(1, logicalH);
  return Math.min(1, aw / lw, ah / lh);
}

/**
 * Capture la taille logique cible (scène immersive / fenêtre).
 */
export function captureLogicalViewport(win = typeof window !== 'undefined' ? window : null) {
  if (!win) return { w: 1280, h: 720 };
  return {
    w: Math.max(320, Math.round(win.innerWidth || 1280)),
    h: Math.max(240, Math.round(win.innerHeight || 720))
  };
}

/**
 * Variables CSS pour le host fidèle.
 */
export function logicalViewportCssVars(logical, scale) {
  return {
    '--atm-logical-w': `${Math.round(logical.w)}px`,
    '--atm-logical-h': `${Math.round(logical.h)}px`,
    '--atm-stage-scale': String(scale)
  };
}
