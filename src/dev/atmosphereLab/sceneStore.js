import {
  SCENE_SCHEMA_VERSION,
  createDefaultScene,
  exportSceneSafe,
  migrateClockDateSplit,
  migrateIae01Defaults,
  migrateIae02Defaults,
  migrateIae03Defaults,
  migrateIaeFinalDefaults,
  migratePrefsToScenes,
  repairCollidingMusicLayout,
  validateScenePack
} from './sceneSchema';

const PACK_KEY = 'momentum.atmosphere.scenes.v3';
const LEGACY_V2 = 'momentum.atmosphere.lab.prefs.v2';
const LEGACY_V1 = 'momentum.atmosphere.lab.prefs.v1';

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

export function loadScenePack() {
  try {
    const raw = localStorage.getItem(PACK_KEY);
    if (raw) {
      const pack = JSON.parse(raw);
      const v = validateScenePack(pack);
      if (v.ok) {
        const next = normalizePack(pack);
        // Persist repair once so Studio layers show correct z
        if (JSON.stringify(next.scenes) !== JSON.stringify(pack.scenes)) {
          try {
            saveScenePack(next);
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
  // migrate
  for (const key of [LEGACY_V2, LEGACY_V1]) {
    try {
      const legacy = JSON.parse(localStorage.getItem(key) || 'null');
      if (legacy) {
        const pack = migratePrefsToScenes(legacy);
        saveScenePack(pack);
        return pack;
      }
    } catch {
      /* continue */
    }
  }
  const music = createDefaultScene('music');
  const ambient = createDefaultScene('ambient');
  const training = createDefaultScene('training');
  const analytics = createDefaultScene('analytics');
  const pack = {
    schemaVersion: SCENE_SCHEMA_VERSION,
    activeSceneId: music.id,
    launchSceneId: music.id,
    scenes: [music, ambient, training, analytics],
    labFlags: { forceMock: false, simAudio: false, showAudioDiag: false, showLyricsDiag: false }
  };
  saveScenePack(pack);
  return pack;
}

export function saveScenePack(pack) {
  const v = validateScenePack(pack);
  if (!v.ok) throw new Error(v.error || 'invalid_pack');
  const next = { ...pack, schemaVersion: SCENE_SCHEMA_VERSION, savedAt: new Date().toISOString() };
  localStorage.setItem(PACK_KEY, JSON.stringify(next));
  return next;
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
    data = {
      ...data,
      id: data.id || `imp-${Date.now().toString(36)}`,
      schemaVersion: SCENE_SCHEMA_VERSION
    };
    const safe = exportSceneSafe(data);
    // strip executable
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
