import {
  SCENE_SCHEMA_VERSION,
  createDefaultScene,
  exportSceneSafe,
  migrateClockDateSplit,
  migrateIae01Defaults,
  migrateIae02Defaults,
  migrateIae03Defaults,
  migrateIaeFinalDefaults,
  migrateImportedScene,
  migratePrefsToScenes,
  repairCollidingMusicLayout,
  validateScenePack
} from './sceneSchema.js';

export const PACK_KEY = 'momentum.atmosphere.scenes.v3';
const LEGACY_V2 = 'momentum.atmosphere.lab.prefs.v2';
const LEGACY_V1 = 'momentum.atmosphere.lab.prefs.v1';
const CLAIM_KEY = 'momentum.atmosphere.scenes.v3.claimedBy';
const BACKUP_PREFIX = 'momentum.atmosphere.scenes.v3.backup.';
const SCENES_EVENT = 'momentum:atmosphere-scenes';

let boundUserId = null;

export function scenePackUserKey(userId) {
  return userId ? `${PACK_KEY}.user.${userId}` : PACK_KEY;
}

export function bindScenePackUser(userId) {
  boundUserId = userId ? String(userId) : null;
  return boundUserId;
}

export function getBoundScenePackUser() {
  return boundUserId;
}

function notifyScenes(detail = {}) {
  try {
    window.dispatchEvent(new CustomEvent(SCENES_EVENT, { detail }));
  } catch {
    /* ignore */
  }
}

function backupRaw(label, raw) {
  if (!raw) return null;
  const key = `${BACKUP_PREFIX}${label}.${Date.now()}`;
  try {
    localStorage.setItem(key, raw);
    return key;
  } catch {
    return null;
  }
}

function readRaw(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function parseValidPack(raw) {
  if (!raw) return null;
  try {
    const pack = JSON.parse(raw);
    const v = validateScenePack(pack);
    if (!v.ok) return null;
    return normalizePack(pack);
  } catch {
    return null;
  }
}

function normalizePack(pack) {
  const scenes = (pack.scenes || []).map((s) =>
    migrateIaeFinalDefaults(
      migrateIae03Defaults(
        migrateIae02Defaults(migrateIae01Defaults(migrateClockDateSplit(repairCollidingMusicLayout(s))))
      )
    )
  );
  return { ...pack, schemaVersion: SCENE_SCHEMA_VERSION, scenes };
}

function createDefaultPack() {
  const music = createDefaultScene('music');
  const ambient = createDefaultScene('ambient');
  const training = createDefaultScene('training');
  const analytics = createDefaultScene('analytics');
  return {
    schemaVersion: SCENE_SCHEMA_VERSION,
    activeSceneId: music.id,
    launchSceneId: music.id,
    scenes: [music, ambient, training, analytics],
    labFlags: { forceMock: false, simAudio: false, showAudioDiag: false, showLyricsDiag: false }
  };
}

function persistRepairIfNeeded(pack, original, userId) {
  if (JSON.stringify(pack.scenes) !== JSON.stringify(original.scenes)) {
    try {
      saveScenePack(pack, { userId, silent: true });
    } catch {
      /* ignore */
    }
  }
}

/**
 * Charge le pack. Sans userId : clé historique (Lab / scripts).
 * Avec userId : pack du compte. Le premier compte qui trouve un pack global
 * non revendiqué le récupère (copie + sauvegarde) sans écraser un pack déjà présent.
 */
export function loadScenePack(opts = {}) {
  const userId = opts.userId != null ? String(opts.userId) : boundUserId;
  if (userId) bindScenePackUser(userId);

  if (userId) {
    const userKey = scenePackUserKey(userId);
    const userRaw = readRaw(userKey);
    const userPack = parseValidPack(userRaw);
    if (userPack) {
      persistRepairIfNeeded(userPack, JSON.parse(userRaw), userId);
      return userPack;
    }

    const claimedBy = readRaw(CLAIM_KEY);
    const globalRaw = readRaw(PACK_KEY);
    const globalPack = parseValidPack(globalRaw);
    if (globalPack && (!claimedBy || claimedBy === userId)) {
      backupRaw(`global-claim-${userId}`, globalRaw);
      try {
        localStorage.setItem(CLAIM_KEY, userId);
      } catch {
        /* ignore */
      }
      saveScenePack(globalPack, { userId, silent: true });
      return globalPack;
    }
  } else {
    try {
      const raw = localStorage.getItem(PACK_KEY);
      if (raw) {
        const pack = JSON.parse(raw);
        const v = validateScenePack(pack);
        if (v.ok) {
          const next = normalizePack(pack);
          if (JSON.stringify(next.scenes) !== JSON.stringify(pack.scenes)) {
            try {
              saveScenePack(next, { silent: true });
            } catch {
              /* ignore */
            }
          }
          return next;
        }
      }
    } catch {
      /* fall through */
    }
  }

  for (const key of [LEGACY_V2, LEGACY_V1]) {
    try {
      const legacy = JSON.parse(localStorage.getItem(key) || 'null');
      if (legacy) {
        const pack = migratePrefsToScenes(legacy);
        saveScenePack(pack, { userId, silent: true });
        return pack;
      }
    } catch {
      /* continue */
    }
  }

  const pack = createDefaultPack();
  saveScenePack(pack, { userId, silent: true });
  return pack;
}

export function saveScenePack(pack, opts = {}) {
  const v = validateScenePack(pack);
  if (!v.ok) throw new Error(v.error || 'invalid_pack');
  const userId = opts.userId != null ? String(opts.userId) : boundUserId;
  const next = { ...pack, schemaVersion: SCENE_SCHEMA_VERSION, savedAt: new Date().toISOString() };
  const key = scenePackUserKey(userId);
  const payload = JSON.stringify(next);
  localStorage.setItem(key, payload);
  const roundtrip = localStorage.getItem(key);
  if (roundtrip !== payload) throw new Error('persist_mismatch');
  if (!opts.silent) notifyScenes({ userId: userId || null, savedAt: next.savedAt });
  return next;
}

export function exportScenePackJson(userId = boundUserId) {
  const pack = loadScenePack({ userId });
  return JSON.stringify(pack, null, 2);
}

export function importScenePackForUser(userId, incoming, { overwrite = false } = {}) {
  if (!userId) throw new Error('user_required');
  const currentRaw = readRaw(scenePackUserKey(userId));
  const current = parseValidPack(currentRaw);
  const next = typeof incoming === 'string' ? JSON.parse(incoming) : incoming;
  const v = validateScenePack(next);
  if (!v.ok) throw new Error(v.error || 'invalid_pack');
  const normalized = normalizePack(next);
  if (current && !overwrite) {
    const currentEdited = (current.scenes || []).some((s) => s._userEdited);
    const incomingEdited = (normalized.scenes || []).some((s) => s._userEdited);
    if (currentEdited && incomingEdited) {
      const err = new Error('scene_conflict');
      err.code = 'scene_conflict';
      err.currentSavedAt = current.savedAt || null;
      throw err;
    }
  }
  if (currentRaw) backupRaw(`pre-import-${userId}`, currentRaw);
  return saveScenePack(normalized, { userId });
}

function sceneGeometryKey(scene) {
  return (scene?.items || [])
    .map((item) => `${item.id}:${item.type}:${item.x}:${item.y}:${item.w}:${item.h}`)
    .join('|');
}

export function sceneLooksPersonalized(scene) {
  if (!scene) return false;
  if (scene._userEdited) return true;
  if (scene.preset === 'custom') return true;
  try {
    const fresh = createDefaultScene(scene.preset || 'music');
    if (sceneGeometryKey(scene) !== sceneGeometryKey(fresh)) return true;
    if ((scene.background?.mediaIds || []).join() !== (fresh.background?.mediaIds || []).join()) return true;
  } catch {
    /* ignore */
  }
  return false;
}

export function packLooksPersonalized(pack) {
  return Boolean(pack && (pack.scenes || []).some((scene) => sceneLooksPersonalized(scene)));
}

function packFingerprint(pack) {
  if (!pack) return '';
  return JSON.stringify({
    activeSceneId: pack.activeSceneId || null,
    scenes: (pack.scenes || []).map((scene) => ({
      id: scene.id,
      name: scene.name,
      updatedAt: scene.updatedAt || null,
      items: (scene.items || []).map((item) => ({
        id: item.id,
        type: item.type,
        x: item.x,
        y: item.y,
        w: item.w,
        h: item.h
      })),
      mediaIds: scene.background?.mediaIds || []
    }))
  });
}

export function peekRecoverableGlobalPack(userId) {
  if (!userId) return null;
  const claimedBy = readRaw(CLAIM_KEY);
  if (claimedBy && claimedBy !== String(userId)) return null;
  const globalPack = parseValidPack(readRaw(PACK_KEY));
  if (!globalPack) return null;
  const userPack = parseValidPack(readRaw(scenePackUserKey(userId)));
  if (!packLooksPersonalized(globalPack)) return null;
  if (userPack && packLooksPersonalized(userPack)) return null;
  if (userPack && packFingerprint(userPack) === packFingerprint(globalPack)) return null;
  return globalPack;
}

export function listSceneRecoveryCandidates(userId) {
  if (!userId) return [];
  const candidates = [];
  const globalPack = peekRecoverableGlobalPack(userId);
  if (globalPack) {
    candidates.push({
      id: 'global',
      key: PACK_KEY,
      label: 'Composition historique de cet appareil',
      pack: globalPack
    });
  }
  const userPack = parseValidPack(readRaw(scenePackUserKey(userId)));
  if (userPack && packLooksPersonalized(userPack)) return candidates;
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith('momentum.atmosphere.scenes.v3.backup.')) continue;
      const pack = parseValidPack(readRaw(key));
      if (!packLooksPersonalized(pack)) continue;
      if (candidates.some((c) => packFingerprint(c.pack) === packFingerprint(pack))) continue;
      candidates.push({
        id: key,
        key,
        label: 'Sauvegarde locale conservée',
        pack
      });
    }
  } catch {
    /* ignore */
  }
  return candidates;
}

export function recoverScenePackFromKey(userId, key) {
  if (!userId) throw new Error('user_required');
  const pack = parseValidPack(readRaw(key));
  if (!pack) throw new Error('nothing_to_recover');
  const currentRaw = readRaw(scenePackUserKey(userId));
  const current = parseValidPack(currentRaw);
  if (current && packLooksPersonalized(current) && packFingerprint(current) !== packFingerprint(pack)) {
    const err = new Error('scene_conflict');
    err.code = 'scene_conflict';
    throw err;
  }
  if (currentRaw) backupRaw(`pre-recover-${userId}`, currentRaw);
  try {
    localStorage.setItem(CLAIM_KEY, String(userId));
  } catch {
    /* ignore */
  }
  return saveScenePack(pack, { userId });
}

export function recoverGlobalPackForUser(userId) {
  const pack = peekRecoverableGlobalPack(userId);
  if (!pack) throw new Error('nothing_to_recover');
  return recoverScenePackFromKey(userId, PACK_KEY);
}

export function describeScenePackLocation(userId = boundUserId) {
  return {
    origin: typeof window !== 'undefined' ? window.location.origin : null,
    packKey: scenePackUserKey(userId),
    globalKey: PACK_KEY,
    claimedBy: readRaw(CLAIM_KEY),
    schemaVersion: SCENE_SCHEMA_VERSION,
    userId: userId || null
  };
}

export function getActiveScene(pack) {
  return pack.scenes.find((s) => s.id === pack.activeSceneId) || pack.scenes[0];
}

export function updateActiveScene(pack, updater) {
  const id = pack.activeSceneId;
  const scenes = pack.scenes.map((s) => {
    if (s.id !== id) return s;
    const next = typeof updater === 'function' ? updater(s) : { ...s, ...updater };
    return { ...next, updatedAt: new Date().toISOString() };
  });
  return saveScenePack({ ...pack, scenes });
}

export function duplicateScene(pack, sceneId) {
  const src = pack.scenes.find((s) => s.id === sceneId);
  if (!src) return pack;
  const copy = {
    ...JSON.parse(JSON.stringify(src)),
    id: `scene-${Date.now().toString(36)}`,
    name: `${src.name} (copie)`,
    preset: 'custom',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  return saveScenePack({ ...pack, scenes: [...pack.scenes, copy], activeSceneId: copy.id });
}

export function deleteScene(pack, sceneId) {
  if (pack.scenes.length <= 1) return pack;
  const scenes = pack.scenes.filter((s) => s.id !== sceneId);
  const activeSceneId = pack.activeSceneId === sceneId ? scenes[0].id : pack.activeSceneId;
  const launchSceneId = pack.launchSceneId === sceneId ? scenes[0].id : pack.launchSceneId;
  return saveScenePack({ ...pack, scenes, activeSceneId, launchSceneId });
}

export function importSceneJson(pack, json) {
  let data = typeof json === 'string' ? JSON.parse(json) : json;
  if (data.items && !data.scenes) {
    // single scene
    const migrated = migrateImportedScene(data);
    const safe = {
      ...migrated,
      id: `imp-${Date.now().toString(36)}`,
      name: data.name || migrated.name || 'Import',
      preset: 'custom'
    };
    if (typeof safe !== 'object') throw new Error('invalid');
    return saveScenePack({
      ...pack,
      scenes: [...pack.scenes, safe],
      activeSceneId: safe.id
    });
  }
  throw new Error('format_non_supporte');
}

export function resolveAutoScene(pack, { playing, manualLock }) {
  if (manualLock || pack.labFlags?.manualSceneLock) {
    return { sceneId: pack.activeSceneId, reason: 'manual' };
  }
  const rules = getActiveScene(pack)?.rules || pack.scenes[0]?.rules;
  // rules live on pack level preferably — use pack fields
  if (playing && pack.onPlaySceneId) {
    return { sceneId: pack.onPlaySceneId, reason: 'on_play' };
  }
  if (!playing && pack.returnPreviousSceneId && rules?.returnPrevious !== false) {
    return { sceneId: pack.returnPreviousSceneId, reason: 'return_previous' };
  }
  return { sceneId: pack.activeSceneId, reason: 'active' };
}

/**
 * Undo stack helper.
 * coalesceKey : remplace la dernière entrée si même clé dans coalesceMs
 * (sliders artistiques — une transaction par geste, pas par pixel).
 */
export function createUndoStack(limit = 40, { coalesceMs = 450 } = {}) {
  const past = [];
  const future = [];
  let lastKey = null;
  let lastAt = 0;
  let gestureOpen = false;
  return {
    beginGesture(pack) {
      if (gestureOpen) return;
      past.push(JSON.stringify(pack));
      if (past.length > limit) past.shift();
      future.length = 0;
      lastKey = null;
      lastAt = Date.now();
      gestureOpen = true;
    },
    endGesture() {
      gestureOpen = false;
      lastKey = null;
    },
    push(pack, { coalesceKey = null } = {}) {
      const now = Date.now();
      if (gestureOpen) {
        lastAt = now;
        future.length = 0;
        return;
      }
      if (
        coalesceKey &&
        coalesceKey === lastKey &&
        now - lastAt <= coalesceMs &&
        past.length > 0
      ) {
        // Conserve le snapshot d’avant le geste (ne pas empiler chaque tick).
        lastAt = now;
        future.length = 0;
        return;
      }
      past.push(JSON.stringify(pack));
      if (past.length > limit) past.shift();
      future.length = 0;
      lastKey = coalesceKey;
      lastAt = now;
    },
    undo(current) {
      if (!past.length) return current;
      future.push(JSON.stringify(current));
      lastKey = null;
      return JSON.parse(past.pop());
    },
    redo(current) {
      if (!future.length) return current;
      past.push(JSON.stringify(current));
      lastKey = null;
      return JSON.parse(future.pop());
    },
    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0
  };
}
