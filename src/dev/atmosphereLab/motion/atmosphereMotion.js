/**
 * IAE-02 — bus Motion léger (pas une 2e horloge musicale).
 * Coordonne lecture / pause / silence / track / palette entre surfaces.
 */

const listeners = new Set();
let state = {
  playback: 'idle', // playing | paused | idle
  silent: true,
  trackKey: null,
  paletteKey: null,
  reducedMotion: false,
  revisedAt: 0
};

export function getAtmosphereMotion() {
  return { ...state };
}

export function subscribeAtmosphereMotion(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit(partial) {
  state = { ...state, ...partial, revisedAt: performance.now() };
  for (const fn of listeners) {
    try {
      fn(state);
    } catch {
      /* ignore */
    }
  }
}

/** Signal depuis le bridge / Edge — interruptible, état courant. */
export function notePlaybackMotion({ playback, silent, trackKey } = {}) {
  const next = {};
  if (playback != null) next.playback = playback;
  if (silent != null) next.silent = Boolean(silent);
  if (trackKey !== undefined) next.trackKey = trackKey;
  emit(next);
}

export function notePaletteMotion(paletteKey) {
  emit({ paletteKey: paletteKey || null });
}

export function noteReducedMotion(reduced) {
  emit({ reducedMotion: Boolean(reduced) });
}

/** Facteur d’animation 0..1 selon état (rémanence visuelle). */
export function motionPresence(s = state) {
  if (s.reducedMotion) return 0.12;
  if (s.playback === 'paused') return 0.28;
  if (s.silent) return 0.18;
  if (s.playback === 'playing') return 1;
  return 0.35;
}

/** Durées / amplitudes par surface — langage commun interruptible. */
export const MOTION_LANG = {
  edge: { fadeMs: 900, punchMs: 120 },
  player: { expandMs: 220, artMs: 480 },
  lyrics: { crossfadeMs: 180, secondaryMs: 240 },
  coverFlow: { lerpQuality: 0.12, lerpBalanced: 0.16 },
  palette: { blendMs: 700 }
};

export function motionCssVars(s = state) {
  const p = motionPresence(s);
  return {
    '--atm-motion-presence': String(p),
    '--atm-motion-edge-fade': `${MOTION_LANG.edge.fadeMs}ms`,
    '--atm-motion-lyrics': `${MOTION_LANG.lyrics.crossfadeMs}ms`,
    '--atm-motion-palette': `${MOTION_LANG.palette.blendMs}ms`
  };
}
