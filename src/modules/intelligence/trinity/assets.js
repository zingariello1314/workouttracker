/**
 * Résolution des ressources artistiques TRINITY.
 * Assets autorisés → /trinity-assets/*
 * Sinon → placeholders clairement marqués (tests uniquement).
 */

const BASE = '/trinity-assets';
const PLACEHOLDERS = `${BASE}/placeholders`;

/**
 * @typedef {'welcome'|'init'|'login'|'train'|'simulation'|'crash'|'hillzEnd'|'hillzSong'|'interaction'|'trinityFace'|'manuel'|'cover'|'trini'|'helicopter'|'sniper'|'laylowdraw'|'sprinoirdraw'|'body'|'trinitydraw'|'font'} TrinityAssetId
 */

/** @type {Record<TrinityAssetId, { file: string, placeholder: string, kind: 'audio'|'image'|'font' }>} */
export const TRINITY_ASSET_MANIFEST = {
  welcome: { file: 'welcome.mp3', placeholder: 'welcome-silent.mp3', kind: 'audio' },
  init: { file: 'init.mp3', placeholder: 'welcome-silent.mp3', kind: 'audio' },
  login: { file: 'login.mp3', placeholder: 'welcome-silent.mp3', kind: 'audio' },
  train: { file: 'train.mp3', placeholder: 'welcome-silent.mp3', kind: 'audio' },
  simulation: { file: 'simulation.mp3', placeholder: 'welcome-silent.mp3', kind: 'audio' },
  crash: { file: 'crash.mp3', placeholder: 'welcome-silent.mp3', kind: 'audio' },
  hillzEnd: { file: 'hillz-end.mp3', placeholder: 'welcome-silent.mp3', kind: 'audio' },
  hillzSong: { file: 'hillz-song.mp3', placeholder: 'welcome-silent.mp3', kind: 'audio' },
  interaction: { file: 'interaction.mp3', placeholder: 'welcome-silent.mp3', kind: 'audio' },
  trinityFace: { file: 'trinity-face.mp3', placeholder: 'welcome-silent.mp3', kind: 'audio' },
  manuel: { file: 'manuel.mp3', placeholder: 'welcome-silent.mp3', kind: 'audio' },
  cover: { file: 'trinitycove.jpg', placeholder: 'cover-placeholder.svg', kind: 'image' },
  trini: { file: 'trini.png', placeholder: 'trini-placeholder.svg', kind: 'image' },
  helicopter: { file: 'helicopter.gif', placeholder: 'helicopter-placeholder.svg', kind: 'image' },
  sniper: { file: 'sniper.gif', placeholder: 'sniper-placeholder.svg', kind: 'image' },
  laylowdraw: { file: 'laylowdraw.png', placeholder: 'trini-placeholder.svg', kind: 'image' },
  sprinoirdraw: { file: 'sprinoirdraw.png', placeholder: 'trini-placeholder.svg', kind: 'image' },
  body: { file: 'body.png', placeholder: 'trini-placeholder.svg', kind: 'image' },
  trinitydraw: { file: 'trinitydraw.png', placeholder: 'trini-placeholder.svg', kind: 'image' },
  font: { file: 'share-tech-mono.woff2', placeholder: '', kind: 'font' },
};

/** Cache: id → { url, isPlaceholder, missing } */
const probeCache = new Map();

async function probeUrl(url) {
  try {
    const res = await fetch(url, { method: 'HEAD', cache: 'force-cache' });
    if (res.ok) return true;
    const get = await fetch(url, {
      method: 'GET',
      headers: { Range: 'bytes=0-0' },
      cache: 'force-cache',
    });
    return get.ok || get.status === 206;
  } catch {
    return false;
  }
}

/**
 * @param {TrinityAssetId} id
 * @returns {Promise<{ url: string, isPlaceholder: boolean, missing: boolean }>}
 */
export async function resolveTrinityAsset(id) {
  if (probeCache.has(id)) return probeCache.get(id);

  const entry = TRINITY_ASSET_MANIFEST[id];
  if (!entry) {
    const miss = { url: '', isPlaceholder: true, missing: true };
    probeCache.set(id, miss);
    return miss;
  }

  const primary = `${BASE}/${entry.file}`;
  if (await probeUrl(primary)) {
    const hit = { url: primary, isPlaceholder: false, missing: false };
    probeCache.set(id, hit);
    return hit;
  }

  if (entry.placeholder) {
    const ph = `${PLACEHOLDERS}/${entry.placeholder}`;
    const ok = await probeUrl(ph);
    const hit = { url: ok ? ph : '', isPlaceholder: true, missing: !ok };
    probeCache.set(id, hit);
    return hit;
  }

  const miss = { url: '', isPlaceholder: true, missing: true };
  probeCache.set(id, miss);
  return miss;
}

/** URL synchrone (optimistic) — préférer resolveTrinityAsset au montage. */
export function trinityAssetUrl(id) {
  const entry = TRINITY_ASSET_MANIFEST[id];
  if (!entry) return '';
  const cached = probeCache.get(id);
  if (cached) return cached.url;
  return `${BASE}/${entry.file}`;
}

export function clearTrinityAssetCache() {
  probeCache.clear();
}
