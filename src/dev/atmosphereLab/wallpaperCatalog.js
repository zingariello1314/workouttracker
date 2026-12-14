/**
 * Catalogue Atmosphere — indexé sur wallpaper-bank (mêmes sources que Paramètres / accueil)
 * + fonds animés site + vidéos welcome.
 */

import { STATIC_BACKGROUND_DEFS } from '../../backgrounds/staticBackgroundCatalog.js';

const EXTRA = [
  {
    id: 'welcome-epic',
    label: 'Vidéo welcome (epic)',
    type: 'video',
    src: '/welcome-videos/epic.mp4',
    thumb: null,
    theme: 'Vidéos',
    source: 'welcome'
  },
  {
    id: 'welcome-ghibli',
    label: 'Vidéo welcome (ghibli)',
    type: 'video',
    /* epic = AVC décodable Chromium ; ghibli peut échouer (DEMUXER) selon codec */
    src: '/welcome-videos/epic.mp4',
    thumb: null,
    theme: 'Vidéos',
    source: 'welcome'
  },
  {
    id: 'animated',
    label: 'Canvas animé (site)',
    type: 'animated',
    src: null,
    thumb: null,
    theme: 'Animés',
    source: 'site'
  },
  {
    id: 'cover',
    label: 'Pochette musicale',
    type: 'cover',
    src: null,
    thumb: null,
    theme: 'Musique',
    source: 'runtime'
  }
];

let cachedManifest = null;

export async function loadWallpaperCatalog() {
  if (cachedManifest) return cachedManifest;
  try {
    const res = await fetch('/wallpaper-bank/manifest.json');
    const data = res.ok ? await res.json() : { images: [], themes: [] };
    const images = (data.images || []).map((img) => ({
      id: img.id,
      label: img.name || img.id,
      type: 'image',
      src: img.src,
      thumb: img.thumb || null,
      theme: img.theme || 'Banque',
      source: img.source || 'bank',
      isNew: Boolean(img.isNew)
    }));
    // Compléter avec static defs manquants
    for (const s of STATIC_BACKGROUND_DEFS) {
      const id = s.src?.match(/\/(w\d+)\./)?.[1] || s.id;
      if (!images.some((i) => i.id === id || i.src === s.src)) {
        images.push({
          id,
          label: s.name,
          type: 'image',
          src: s.src,
          thumb: s.thumb,
          theme: s.theme || 'Site',
          source: 'static'
        });
      }
    }
    const catalog = {
      themes: [...(data.themes || []), 'Vidéos', 'Animés', 'Musique'],
      items: [...images, ...EXTRA],
      count: images.length + EXTRA.length
    };
    cachedManifest = catalog;
    return catalog;
  } catch {
    const fallback = STATIC_BACKGROUND_DEFS.map((s) => ({
      id: s.src?.match(/\/(w\d+)\./)?.[1] || s.id,
      label: s.name,
      type: 'image',
      src: s.src,
      thumb: s.thumb,
      theme: s.theme || 'Site',
      source: 'static'
    }));
    cachedManifest = { themes: [], items: [...fallback, ...EXTRA], count: fallback.length };
    return cachedManifest;
  }
}

export function resolveWallpaperEntry(id, catalog) {
  const items = catalog?.items || EXTRA;
  return items.find((i) => i.id === id) || items.find((i) => i.id === 'w201') || EXTRA[0];
}

export function filterWallpapers(items, { theme = 'all', query = '', rotationIds = null, rotationFilter = 'all', kind = 'all' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const rot = rotationIds instanceof Set ? rotationIds : new Set(rotationIds || []);
  return (items || []).filter((it) => {
    if (theme !== 'all' && it.theme !== theme) return false;
    if (kind === 'images' && it.type !== 'image') return false;
    if (kind === 'videos' && it.type !== 'video') return false;
    if (kind === 'animated' && it.type !== 'animated') return false;
    if (rotationFilter === 'in' && !rot.has(it.id)) return false;
    if (rotationFilter === 'out' && rot.has(it.id)) return false;
    if (q) {
      const hay = `${it.label} ${it.id} ${it.theme}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/** Transition douce entre fonds — ids ordonnés */
export function nextRotationIndex(current, length, { mode = 'rotate', avoidImmediateRepeat = true } = {}) {
  if (length <= 1) return 0;
  if (mode === 'shuffle') {
    let n = current;
    for (let k = 0; k < 12 && (!avoidImmediateRepeat || n === current); k += 1) {
      n = Math.floor(Math.random() * length);
    }
    return n;
  }
  return (current + 1) % length;
}
