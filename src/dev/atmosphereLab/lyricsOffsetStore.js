/**
 * Offsets paroles — LYR-OFFSET-01
 *
 * Couches distinctes (jamais additionnées deux fois dans resolveActiveLyric) :
 * 1. Playback Clock (position souveraine) — hors de ce store
 * 2. offset fichier LRC (`doc.offsetMs`) — dans le document
 * 3. Compensation manuelle utilisateur — ici (global + par trackKey)
 * 4. Délai purement visuel (transitionMs) — LyricsPanel, hors offset
 *
 * Signe : valeur positive = retarder les paroles (ligne active plus tard) ;
 *         valeur négative = avancer les paroles (ligne active plus tôt).
 * effectivePos = positionMs - fileOffsetMs - userOffsetMs
 */

const GLOBAL_KEY = 'momentum.atmosphere.lyricsOffset.global.v1';
const TRACK_KEY = 'momentum.atmosphere.lyricsOffset.byTrack.v1';

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function loadGlobalLyricsOffsetMs() {
  if (typeof localStorage === 'undefined') return 0;
  const v = Number(readJson(GLOBAL_KEY, { ms: 0 })?.ms);
  return Number.isFinite(v) ? Math.max(-5000, Math.min(5000, v)) : 0;
}

export function saveGlobalLyricsOffsetMs(ms) {
  if (typeof localStorage === 'undefined') return;
  const n = Number(ms) || 0;
  localStorage.setItem(GLOBAL_KEY, JSON.stringify({ ms: n, updatedAt: new Date().toISOString() }));
}

export function loadTrackLyricsOffsetMs(trackKey) {
  if (typeof localStorage === 'undefined' || !trackKey) return null;
  const map = readJson(TRACK_KEY, {}) || {};
  const row = map[trackKey];
  if (!row || row.ms == null) return null;
  const n = Number(row.ms);
  return Number.isFinite(n) ? n : null;
}

export function saveTrackLyricsOffsetMs(trackKey, ms, meta = {}) {
  if (typeof localStorage === 'undefined' || !trackKey) return;
  const map = readJson(TRACK_KEY, {}) || {};
  map[trackKey] = {
    ms: Number(ms) || 0,
    title: meta.title || null,
    artist: meta.artist || null,
    lyricsSource: meta.lyricsSource || null,
    updatedAt: new Date().toISOString()
  };
  localStorage.setItem(TRACK_KEY, JSON.stringify(map));
}

export function clearTrackLyricsOffsetMs(trackKey) {
  if (typeof localStorage === 'undefined' || !trackKey) return;
  const map = readJson(TRACK_KEY, {}) || {};
  delete map[trackKey];
  localStorage.setItem(TRACK_KEY, JSON.stringify(map));
}

/**
 * Offset effectif utilisateur : piste mémorisée si présente, sinon global, sinon prop scène.
 * Ne remplace pas doc.offsetMs (fichier LRC).
 */
export function resolveUserLyricsOffsetMs({ trackKey, sceneOffsetMs = 0 } = {}) {
  const track = loadTrackLyricsOffsetMs(trackKey);
  if (track != null) return track;
  const global = loadGlobalLyricsOffsetMs();
  if (global) return global;
  return Number(sceneOffsetMs) || 0;
}

export function describeOffsetSign() {
  return {
    positive: 'Retarde les paroles (ligne active plus tard vs musique)',
    negative: 'Avance les paroles (ligne active plus tôt vs musique)',
    layers: ['clock', 'lrcFileOffset', 'userTrackOrGlobal', 'visualTransitionOnly']
  };
}
