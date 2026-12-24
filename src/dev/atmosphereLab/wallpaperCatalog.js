/**
 * Catalogue Atmosphere — source commune avec Paramètres / accueil :
 * wallpaper-bank/manifest.json + welcome-videos/manifest.json.
 * Catalogue partagé ≠ fond actif partagé.
 */

import { STATIC_BACKGROUND_DEFS } from '../../backgrounds/staticBackgroundCatalog.js';
import { isPersonalWallpaperId, listPersonalWallpaperItems } from './personalWallpapers.js';

const SITE_EXTRAS = [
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

/** Alias historiques Atmosphere — résolus même si le manifeste welcome est la source UI. */
export const LEGACY_WELCOME_ALIASES = [
  {
    id: 'welcome-epic',
    label: 'Vidéo welcome (epic)',
    type: 'video',
    src: '/welcome-videos/epic.mp4',
    thumb: null,
    theme: 'Vidéos',
    source: 'welcome-alias',
    aliasOfSrc: '/welcome-videos/epic.mp4'
  },
  {
    id: 'welcome-ghibli',
    label: 'Vidéo welcome (ghibli)',
    type: 'video',
    src: '/welcome-videos/ghibli%20style.mp4',
    thumb: null,
    theme: 'Vidéos',
    source: 'welcome-alias',
    aliasOfSrc: '/welcome-videos/ghibli%20style.mp4'
  }
];

let cachedManifest = null;

function mapBankImages(data) {
  return (data.images || []).map((img) => ({
    id: img.id,
    label: img.name || img.id,
    type: 'image',
    src: img.src,
    thumb: img.thumb || null,
    theme: img.theme || 'Banque',
    source: img.source || 'bank',
    isNew: Boolean(img.isNew)
  }));
}

function mergeStatic(images) {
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
  return images;
}

function mapWelcomeVideos(videos) {
  return (videos || []).map((v) => ({
    id: v.id,
    label: v.name || v.id,
    type: 'video',
    src: v.src,
    thumb: v.poster || null,
    theme: 'Vidéos',
    source: 'welcome'
  }));
}

function withLegacyAliases(videos) {
  const next = [...videos];
  for (const alias of LEGACY_WELCOME_ALIASES) {
    if (!next.some((v) => v.id === alias.id)) next.push({ ...alias });
  }
  return next;
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) return null;
  return res.json();
}

export function invalidateWallpaperCatalogCache() {
  cachedManifest = null;
}

async function loadBaseWallpaperCatalog() {
  if (cachedManifest) return cachedManifest;
  try {
    const [bank, welcome] = await Promise.all([
      fetchJson('/wallpaper-bank/manifest.json').catch(() => null),
      fetchJson('/welcome-videos/manifest.json').catch(() => null)
    ]);
    const images = mergeStatic(mapBankImages(bank || { images: [] }));
    const videos = withLegacyAliases(mapWelcomeVideos(welcome?.videos || []));
    const items = [...images, ...videos, ...SITE_EXTRAS];
    const catalog = {
      themes: [...((bank && bank.themes) || []), 'Vidéos', 'Animés', 'Musique'],
      items,
      count: items.length,
      sources: {
        wallpaperBank: '/wallpaper-bank/manifest.json',
        welcomeVideos: '/welcome-videos/manifest.json',
        bankImages: images.filter((i) => i.source === 'bank' || i.source === 'classic' || i.source === 'nouvelles' || i.source === 'v2').length,
        welcomeVideos: videos.filter((v) => v.source === 'welcome').length,
        aliases: videos.filter((v) => v.source === 'welcome-alias').length
      }
    };
    cachedManifest = catalog;
    return catalog;
  } catch {
    const fallback = mergeStatic([]);
    const videos = withLegacyAliases([]);
    cachedManifest = {
      themes: ['Vidéos', 'Animés', 'Musique'],
      items: [...fallback, ...videos, ...SITE_EXTRAS],
      count: fallback.length + videos.length + SITE_EXTRAS.length,
      sources: { fallback: true }
    };
    return cachedManifest;
  }
}

function mergePersonalItems(base, personal) {
  const items = [...(base.items || [])];
  const known = new Set(items.map((item) => item.id));
  const personalIds = [];
  for (const entry of personal || []) {
    personalIds.push(entry.id);
    if (entry.reusedBankId && known.has(entry.reusedBankId)) {
      const idx = items.findIndex((item) => item.id === entry.reusedBankId);
      if (idx >= 0) items[idx] = { ...items[idx], inPersonalCollection: true };
      continue;
    }
    if (known.has(entry.id)) continue;
    items.push(entry);
    known.add(entry.id);
  }
  const themes = [...new Set([...(base.themes || []), ...(personal.length ? ['Mes fonds'] : [])])];
  return {
    ...base,
    themes,
    items,
    count: items.length,
    personalIds,
    sources: {
      ...(base.sources || {}),
      personal: personal.length
    }
  };
}

export async function loadWallpaperCatalog(opts = {}) {
  const base = await loadBaseWallpaperCatalog();
  const userId = opts?.userId || null;
  if (!userId) return { ...base, personalIds: [], sources: { ...(base.sources || {}), personal: 0 } };
  const personal = await listPersonalWallpaperItems(userId);
  return mergePersonalItems(base, personal);
}

export function resolveWallpaperEntry(id, catalog) {
  const items = catalog?.items || [...LEGACY_WELCOME_ALIASES, ...SITE_EXTRAS];
  const hit =
    items.find((i) => i.id === id) ||
    items.find((i) => Array.isArray(i.aliases) && i.aliases.includes(id));
  if (hit) return hit;
  if (isPersonalWallpaperId(id)) return null;
  return items.find((i) => i.id === 'w201') || SITE_EXTRAS[0];
}

/** UI : masque les alias si la vidéo canonique du manifeste est déjà listée. */
export function catalogItemsForStudio(items) {
  const list = items || [];
  const welcomeSrcs = new Set(list.filter((i) => i.source === 'welcome' && i.src).map((i) => i.src));
  return list.filter((it) => {
    if (it.source === 'welcome-alias' && it.src && welcomeSrcs.has(it.src)) return false;
    return true;
  });
}

export function filterWallpapers(
  items,
  { theme = 'all', query = '', rotationIds = null, rotationFilter = 'all', kind = 'all' } = {}
) {
  const q = String(query || '').trim().toLowerCase();
  const rot = rotationIds instanceof Set ? rotationIds : new Set(rotationIds || []);
  return (items || []).filter((it) => {
    if (theme === 'Mes fonds') {
      if (!(it.theme === 'Mes fonds' || it.inPersonalCollection || it.source === 'homepage-personal' || it.source === 'lock-personal')) {
        return false;
      }
    } else if (theme !== 'all' && it.theme !== theme) return false;
    if (kind === 'images' && it.type !== 'image') return false;
    if (kind === 'videos' && it.type !== 'video') return false;
    if (kind === 'animated' && it.type !== 'animated') return false;
    if (rotationFilter === 'in' && !rot.has(it.id)) return false;
    if (rotationFilter === 'out' && rot.has(it.id)) return false;
    if (q) {
      const hay = `${it.label} ${it.id} ${it.theme} ${it.src || ''}`.toLowerCase();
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
