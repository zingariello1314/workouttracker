/**
 * Fonds personnels Momentum → catalogue Atmosphere.
 * Lecture seule : réutilise HomepageImagesDB et les fonds lock-only.
 * Ne duplique pas les fichiers et ne modifie pas les choix d’accueil.
 */

import {
  STORE_HOMEPAGE_IMAGES,
  openHomepageImagesDatabase
} from '../../services/homepage/homepageImagesDbGateway.js';
import { hydrateHomepageImageFromDbItem } from '../../utils/homepageImagePreferences.js';
import { getAppLockRecord } from '../../services/appLock/appLockStorage.js';

export function homepageScopeType(userId) {
  return userId ? `homepage_background_user-${userId}` : 'homepage_background_guest';
}

export function isPersonalWallpaperId(id) {
  const value = String(id || '');
  return value.startsWith('hp:') || value.startsWith('lock:') || value.startsWith('homepage_bg_');
}

function bankIdFromRef(imageId, src) {
  const raw = String(imageId || '');
  if (raw.startsWith('bank:')) return raw.slice(5);
  const path = String(src || '');
  const match = path.match(/\/wallpaper-bank\/(?:full|thumbs)\/([^/.]+)/);
  return match ? match[1] : null;
}

function mediaTypeOf(hydrated, src) {
  if (hydrated?.mediaType === 'video') return 'video';
  if (/\.(mp4|webm|ogg)(\?|$)/i.test(src || '')) return 'video';
  return 'image';
}

function readAll(store) {
  return new Promise((resolve, reject) => {
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function listHomepagePersonalWallpapers(userId) {
  if (!userId || typeof indexedDB === 'undefined') return [];
  const db = await openHomepageImagesDatabase();
  try {
    const tx = db.transaction(STORE_HOMEPAGE_IMAGES, 'readonly');
    const rows = await readAll(tx.objectStore(STORE_HOMEPAGE_IMAGES));
    const scoped = homepageScopeType(userId);
    return rows
      .filter((row) => row && row.type === scoped && !row.hidden)
      .map((row, index) => {
        const hydrated = hydrateHomepageImageFromDbItem(row, index);
        const src = typeof hydrated === 'string' ? hydrated : hydrated?.full;
        if (!src) return null;
        const bankId = bankIdFromRef(row.imageId || hydrated?.id, src);
        const id = bankId || `hp:${row.id}`;
        return {
          id,
          aliases: [row.id, row.imageId, hydrated?.id].filter(Boolean),
          label: hydrated?.name || (bankId ? `Fond accueil ${bankId}` : 'Fond personnel'),
          type: mediaTypeOf(hydrated, src),
          src,
          thumb: hydrated?.thumbnail || src,
          theme: 'Mes fonds',
          source: 'homepage-personal',
          homepageRecordId: row.id,
          reusedBankId: bankId || null
        };
      })
      .filter(Boolean);
  } finally {
    try {
      db.close();
    } catch {
      /* ignore */
    }
  }
}

export async function listLockOnlyPersonalWallpapers(userId) {
  if (!userId) return [];
  try {
    const record = await getAppLockRecord(userId);
    const items = Array.isArray(record?.lockBackgroundItems) ? record.lockBackgroundItems : [];
    return items
      .map((item, index) => {
        const src = typeof item === 'string' ? item : item?.dataUrl;
        if (!src) return null;
        return {
          id: `lock:${userId}:${index}`,
          aliases: [],
          label: `Fond verrou ${index + 1}`,
          type: 'image',
          src,
          thumb: src,
          theme: 'Mes fonds',
          source: 'lock-personal',
          reusedBankId: null
        };
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

export async function listPersonalWallpaperItems(userId) {
  const [home, lock] = await Promise.all([
    listHomepagePersonalWallpapers(userId).catch(() => []),
    listLockOnlyPersonalWallpapers(userId).catch(() => [])
  ]);
  return [...home, ...lock];
}
