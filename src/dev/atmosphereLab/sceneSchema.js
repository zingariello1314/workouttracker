/**
 * Scene schema A2 — configurations complètes, versionnées, migrables.
 * Aucun secret / consentement / donnée sportive.
 */

export const SCENE_SCHEMA_VERSION = 6;

export const WIDGET_TYPES = {
  clock: {
    id: 'clock',
    label: 'Horloge',
    capabilities: ['visual', 'time'],
    defaultSize: { w: 0.36, h: 0.28 },
    variants: [
      'monumental',
      'apple',
      'editorial',
      'editorial-serif',
      'swiss-editorial',
      'vertical',
      'vertical-architectural',
      'vertical-rotated',
      'analog-precision',
      'flip',
      'outline',
      'ultra-condensed',
      'minimal',
      'glass',
      'monochrome',
      'momentum'
    ]
  },
  date: {
    id: 'date',
    label: 'Date',
    capabilities: ['visual', 'time'],
    defaultSize: { w: 0.28, h: 0.08 },
    variants: ['long', 'short', 'numeric', 'weekday', 'day', 'editorial', 'vertical']
  },
  player: {
    id: 'player',
    label: 'Lecteur',
    capabilities: ['media', 'controls'],
    defaultSize: { w: 0.42, h: 0.14 },
    variants: [
      'floating',
      'cover',
      'minimal',
      'compact',
      'vertical',
      'liquid-glass',
      'editorial',
      'showcase',
      'vinyl',
      'hifi'
    ]
  },
  lyrics: {
    id: 'lyrics',
    label: 'Paroles',
    capabilities: ['media', 'lyrics'],
    defaultSize: { w: 0.55, h: 0.28 },
    variants: [
      'monumental',
      'flow',
      'scroll',
      'cinema',
      'editorial',
      'editorial-serif',
      'echo',
      'karaoke',
      'spread',
      'typewriter',
      'minimal',
      'compact',
      'fisheye',
      'neon',
      'chromatic',
      'floating-words'
    ]
  },
  coverFlow: {
    id: 'coverFlow',
    label: 'Cover Flow',
    capabilities: ['media', 'visual'],
    defaultSize: { w: 0.28, h: 0.22 },
    variants: ['solo', 'history', 'flow', 'gallery', 'stack', 'floating', 'editorial']
  },
  edge: {
    id: 'edge',
    label: 'Edge Lighting',
    capabilities: ['fx', 'audio-reactive'],
    defaultSize: { w: 1, h: 1 },
    variants: [
      'ambient',
      'ambient-cinematic',
      'liquid',
      'liquid-wave',
      'pulse',
      'aurora',
      'aurora-volumetric',
      'nebula',
      'ember',
      'filaments',
      'prismatic',
      'spectrum',
      'minimal'
    ]
  },
  background: {
    id: 'background',
    label: 'Fond',
    capabilities: ['background'],
    defaultSize: { w: 1, h: 1 },
    variants: ['image', 'video', 'animated', 'cover']
  },
  // A3 — fixtures isolées (branchements métier sensibles conditionnés aux portes)
  calendar: {
    id: 'calendar',
    label: 'Calendrier',
    capabilities: ['sport', 'read'],
    defaultSize: { w: 0.32, h: 0.4 },
    variants: ['heatmap', 'month', 'stats'],
    demoOnly: false
  },
  sessionToday: {
    id: 'sessionToday',
    label: "Séance d'aujourd'hui",
    capabilities: ['sport', 'mutate-fixture'],
    defaultSize: { w: 0.3, h: 0.36 },
    variants: ['compact', 'standard', 'extended'],
    demoOnly: false
  },
  challenges: {
    id: 'challenges',
    label: 'Défis',
    capabilities: ['sport', 'mutate-fixture'],
    defaultSize: { w: 0.28, h: 0.28 },
    variants: ['compact', 'standard', 'extended'],
    demoOnly: false
  },
  gtg: {
    id: 'gtg',
    label: 'GTG',
    capabilities: ['sport', 'mutate-fixture'],
    defaultSize: { w: 0.28, h: 0.24 },
    variants: ['compact', 'standard', 'extended'],
    demoOnly: false
  },
  unlockButton: {
    id: 'unlockButton',
    label: 'Déverrouiller',
    capabilities: ['shell', 'unlock-appearance'],
    defaultSize: { w: 0.22, h: 0.08 },
    variants: ['U01', 'U02', 'U03', 'U04', 'U05', 'U06', 'U07', 'U08', 'U09', 'U10'],
    demoOnly: false
  }
};

/** Position relative 0..1 + ancrage */
export function defaultItem(type, overrides = {}) {
  const meta = WIDGET_TYPES[type] || { defaultSize: { w: 0.2, h: 0.2 }, variants: ['default'] };
  const id = overrides.id || `${type}-${Math.random().toString(36).slice(2, 9)}`;
  return {
    id,
    type,
    visible: true,
    locked: false,
    zIndex: 10,
    anchor: { x: 'center', y: 'center' }, // left|center|right · top|center|bottom
    // logical box: center-relative coords in 0..1 of stage
    x: 0.5,
    y: 0.5,
    w: meta.defaultSize.w,
    h: meta.defaultSize.h,
    minW: 0.08,
    minH: 0.06,
    maxW: 0.95,
    maxH: 0.9,
    rotation: 0,
    props: {},
    ...overrides
  };
}

export function createDefaultScene(preset = 'music') {
  const base = {
    schemaVersion: SCENE_SCHEMA_VERSION,
    id: `scene-${preset}-${Date.now().toString(36)}`,
    name: presetLabel(preset),
    preset,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    background: {
      mode: 'fixed',
      rotationSec: 0,
      shuffle: false,
      mediaIds: ['w201'],
      musicPolicy: 'keep',
      pausePolicy: 'keep',
      returnDelaySec: 0,
      associations: []
    },
    colors: {
      mode: 'adaptive',
      lockedRoles: [],
      manualAccent: null
    },
    motion: {
      reduced: false,
      profile: 'balanced'
    },
    rules: {
      launchSceneId: null,
      onPlaySceneId: null,
      returnPrevious: true,
      timeRanges: [],
      manualOverridesAuto: true
    },
    items: []
  };

  if (preset === 'ambient') {
    base.background.mediaIds = ['w237'];
    base.items = [
      defaultItem('background', { id: 'bg', zIndex: 0, x: 0.5, y: 0.5, w: 1, h: 1 }),
      defaultItem('edge', {
        id: 'edge',
        zIndex: 1,
        x: 0.5,
        y: 0.5,
        w: 1,
        h: 1,
        props: { style: 'minimal', intensity: 0.28 }
      }),
      defaultItem('clock', {
        id: 'clock',
        zIndex: 20,
        x: 0.5,
        y: 0.4,
        w: 0.5,
        h: 0.26,
        anchor: { x: 'center', y: 'center' },
        props: { model: 'editorial', sizingMode: 'auto', showDate: false }
      }),
      defaultItem('date', {
        id: 'date',
        zIndex: 21,
        x: 0.5,
        y: 0.58,
        w: 0.36,
        h: 0.06,
        anchor: { x: 'center', y: 'center' },
        props: { format: 'long', uppercase: true, opacity: 0.78 }
      })
    ];
  } else if (preset === 'lyrics-focus') {
    base.background.mediaIds = ['w217'];
    base.items = [
      defaultItem('background', { id: 'bg', zIndex: 0, x: 0.5, y: 0.5, w: 1, h: 1 }),
      defaultItem('edge', {
        id: 'edge',
        zIndex: 1,
        x: 0.5,
        y: 0.5,
        w: 1,
        h: 1,
        props: { style: 'minimal', intensity: 0.32 }
      }),
      defaultItem('clock', {
        id: 'clock',
        zIndex: 15,
        x: 0.05,
        y: 0.06,
        w: 0.18,
        h: 0.1,
        anchor: { x: 'left', y: 'top' },
        props: { model: 'apple', sizingMode: 'auto', showDate: false }
      }),
      defaultItem('date', {
        id: 'date',
        zIndex: 16,
        x: 0.95,
        y: 0.07,
        w: 0.2,
        h: 0.05,
        anchor: { x: 'right', y: 'top' },
        props: { format: 'short', uppercase: true, align: 'right' }
      }),
      defaultItem('lyrics', {
        id: 'lyrics',
        zIndex: 30,
        x: 0.5,
        y: 0.48,
        w: 0.76,
        h: 0.4,
        props: { model: 'monumental', emptyMode: 'quiet', showPrevNext: true, maxLines: 5 }
      }),
      defaultItem('player', {
        id: 'player',
        zIndex: 40,
        x: 0.5,
        y: 0.93,
        w: 0.32,
        h: 0.08,
        anchor: { x: 'center', y: 'bottom' },
        props: { layout: 'minimal' }
      })
    ];
    base.background.musicPolicy = 'cover';
  } else if (preset === 'cover-focus') {
    base.background.mediaIds = ['w202'];
    base.items = [
      defaultItem('background', { id: 'bg', zIndex: 0, x: 0.5, y: 0.5, w: 1, h: 1 }),
      defaultItem('edge', {
        id: 'edge',
        zIndex: 1,
        x: 0.5,
        y: 0.5,
        w: 1,
        h: 1,
        props: { style: 'aurora', intensity: 0.55 }
      }),
      defaultItem('coverFlow', {
        id: 'cf',
        zIndex: 25,
        x: 0.5,
        y: 0.4,
        w: 0.48,
        h: 0.4,
        props: { mode: 'solo' }
      }),
      defaultItem('player', {
        id: 'player',
        zIndex: 40,
        x: 0.5,
        y: 0.86,
        w: 0.32,
        h: 0.18,
        props: { layout: 'cover' }
      }),
      defaultItem('clock', {
        id: 'clock',
        zIndex: 20,
        x: 0.05,
        y: 0.07,
        w: 0.18,
        h: 0.1,
        anchor: { x: 'left', y: 'top' },
        props: { model: 'minimal', sizingMode: 'auto', showDate: false }
      })
    ];
    base.background.musicPolicy = 'cover';
  } else if (preset === 'training' || preset === 'analytics') {
    base.background.mediaIds = [preset === 'training' ? 'w264' : 'w259'];
    const training = preset === 'training';
    base.items = [
      defaultItem('background', { id: 'bg', zIndex: 0, x: 0.5, y: 0.5, w: 1, h: 1 }),
      defaultItem('edge', {
        id: 'edge',
        zIndex: 1,
        x: 0.5,
        y: 0.5,
        w: 1,
        h: 1,
        props: { style: 'ambient', intensity: 0.36 }
      }),
      defaultItem('clock', {
        id: 'clock',
        zIndex: 20,
        x: 0.05,
        y: 0.06,
        w: 0.22,
        h: 0.12,
        anchor: { x: 'left', y: 'top' },
        props: { model: 'apple', sizingMode: 'auto', showDate: false }
      }),
      defaultItem('player', {
        id: 'player',
        zIndex: 40,
        x: 0.84,
        y: 0.92,
        w: 0.26,
        h: 0.09,
        anchor: { x: 'center', y: 'bottom' },
        props: { layout: 'compact' }
      }),
      defaultItem('calendar', {
        id: 'cal',
        zIndex: 25,
        x: 0.76,
        y: 0.38,
        w: 0.36,
        h: 0.46,
        props: { view: training ? 'heatmap' : 'month', window: 'rolling-90', metric: 'reps', surface: 'glass' },
        visible: true
      }),
      defaultItem('sessionToday', {
        id: 'session',
        zIndex: 26,
        x: 0.24,
        y: 0.42,
        w: 0.34,
        h: 0.4,
        props: { surface: 'glass' },
        visible: training
      }),
      defaultItem('challenges', {
        id: 'challenges',
        zIndex: 27,
        x: 0.24,
        y: 0.8,
        w: 0.26,
        h: 0.22,
        props: { surface: 'glass' },
        visible: training
      }),
      defaultItem('gtg', {
        id: 'gtg',
        zIndex: 28,
        x: 0.52,
        y: 0.8,
        w: 0.22,
        h: 0.2,
        props: { surface: 'glass' },
        visible: training
      })
    ];
    base.name = training ? 'Training' : 'Analytics';
  } else if (preset === 'custom') {
    base.items = [
      defaultItem('background', { id: 'bg', zIndex: 0, x: 0.5, y: 0.5, w: 1, h: 1 }),
      defaultItem('clock', {
        id: 'clock',
        zIndex: 20,
        x: 0.5,
        y: 0.42,
        w: 0.42,
        h: 0.24,
        props: { model: 'monumental', sizingMode: 'auto' }
      })
    ];
  } else {
    // music — zones disjointes
    base.background.mediaIds = ['w201'];
    base.items = [
      defaultItem('background', { id: 'bg', zIndex: 0, x: 0.5, y: 0.5, w: 1, h: 1 }),
      defaultItem('edge', {
        id: 'edge',
        zIndex: 1,
        x: 0.5,
        y: 0.5,
        w: 1,
        h: 1,
        props: { style: 'ambient', intensity: 0.62 }
      }),
      defaultItem('clock', {
        id: 'clock',
        zIndex: 20,
        x: 0.05,
        y: 0.07,
        w: 0.28,
        h: 0.16,
        anchor: { x: 'left', y: 'top' },
        props: { model: 'monumental', sizingMode: 'auto', showDate: false }
      }),
      defaultItem('date', {
        id: 'date',
        zIndex: 21,
        x: 0.05,
        y: 0.24,
        w: 0.24,
        h: 0.05,
        anchor: { x: 'left', y: 'top' },
        props: { format: 'long', uppercase: true }
      }),
      defaultItem('lyrics', {
        id: 'lyrics',
        zIndex: 30,
        x: 0.46,
        y: 0.5,
        w: 0.5,
        h: 0.24,
        anchor: { x: 'center', y: 'center' },
        props: {
          model: 'flow',
          userOffsetMs: 0,
          emptyMode: 'hide',
          showPrevNext: true,
          maxLines: 3
        }
      }),
      defaultItem('coverFlow', {
        id: 'cf',
        zIndex: 25,
        x: 0.84,
        y: 0.38,
        w: 0.22,
        h: 0.22,
        anchor: { x: 'center', y: 'center' },
        visible: true,
        props: { hideWhenSingle: true }
      }),
      defaultItem('player', {
        id: 'player',
        zIndex: 40,
        x: 0.5,
        y: 0.91,
        w: 0.4,
        h: 0.1,
        anchor: { x: 'center', y: 'bottom' },
        props: { layout: 'floating' }
      })
    ];
    base.background.musicPolicy = 'keep';
  }
  return base;
}

export function presetLabel(p) {
  return (
    {
      ambient: 'Ambient',
      music: 'Music',
      'lyrics-focus': 'Lyrics Focus',
      'cover-focus': 'Cover Focus',
      training: 'Training',
      analytics: 'Analytics',
      custom: 'Personnalisé'
    }[p] || 'Scène'
  );
}

/**
 * Répare UNIQUEMENT les anciennes scènes Music « pile centrale z10 » (A2C).
 * Idempotent : ignore si `_layoutRepairedAt` déjà posé ou si preset custom modifié.
 * Ne réécrit pas une composition personnalisée volontairement collante.
 */
export function repairCollidingMusicLayout(scene) {
  if (!scene?.items?.length) return scene;
  if (scene._layoutRepairedAt) return scene;
  if (scene.preset === 'custom' && scene._userEdited) return scene;
  const clock = scene.items.find((i) => i.type === 'clock');
  const lyrics = scene.items.find((i) => i.type === 'lyrics');
  if (!clock || !lyrics) return scene;
  const hits = detectCollisions(scene.items);
  const clockLyricsHit = hits.some(
    ([, , ta, tb]) =>
      (ta === 'clock' && tb === 'lyrics') || (ta === 'lyrics' && tb === 'clock')
  );
  // Signature stricte de l'ancien preset Music défaillant
  const legacySignature =
    (clock.zIndex || 10) === 10 &&
    (lyrics.zIndex || 10) === 10 &&
    Math.abs((clock.x ?? 0.5) - 0.5) < 0.12 &&
    Math.abs((lyrics.x ?? 0.5) - 0.5) < 0.12 &&
    Math.abs((clock.y ?? 0.5) - (lyrics.y ?? 0.5)) < 0.22;
  if (!clockLyricsHit || !legacySignature) return scene;

  const template = createDefaultScene('music');
  const byType = Object.fromEntries(template.items.map((i) => [i.type, i]));
  const nextItems = scene.items.map((it) => {
    const t = byType[it.type];
    if (!t) return it;
    if (it.type === 'clock' || it.type === 'lyrics' || it.type === 'coverFlow' || it.type === 'player') {
      return {
        ...it,
        x: t.x,
        y: t.y,
        w: t.w,
        h: t.h,
        zIndex: t.zIndex,
        anchor: t.anchor,
        props: { ...t.props, ...it.props }
      };
    }
    if (it.type === 'edge' || it.type === 'background') {
      return { ...it, zIndex: t.zIndex, x: t.x, y: t.y, w: t.w, h: t.h };
    }
    return it;
  });
  return {
    ...scene,
    items: nextItems,
    _layoutRepairedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

/**
 * Migre prefs lab v1/v2 → pack scènes v3.
 */
export function migratePrefsToScenes(raw) {
  const prefs = raw && typeof raw === 'object' ? raw : {};
  const version = Number(prefs.version || prefs.schemaVersion || 1);
  const scene = createDefaultScene(
    prefs.composition === 'minimal' ? 'ambient' : prefs.composition === 'momentum' ? 'custom' : 'music'
  );
  const clock = scene.items.find((i) => i.type === 'clock');
  const player = scene.items.find((i) => i.type === 'player');
  const lyrics = scene.items.find((i) => i.type === 'lyrics');
  const edge = scene.items.find((i) => i.type === 'edge');
  const cf = scene.items.find((i) => i.type === 'coverFlow');

  if (clock) {
    clock.visible = prefs.showClock !== false;
    clock.props = {
      ...clock.props,
      model: prefs.clockModel || clock.props.model,
      fontPx: prefs.fontPx ?? clock.props.fontPx,
      scaleX: prefs.scaleX,
      scaleY: prefs.scaleY
    };
  }
  if (player) {
    player.visible = prefs.showPlayer !== false;
    player.props = { ...player.props, layout: prefs.playerLayout || 'floating' };
  }
  if (lyrics) {
    lyrics.visible = Boolean(prefs.showLyrics);
    lyrics.props = {
      ...lyrics.props,
      allowLrclib: Boolean(prefs.allowLrclib),
      emptyMode: prefs.lyricsEmptyMode || 'hide',
      localLrcText: prefs.localLrcText || '',
      userOffsetMs: prefs.lyricsOffsetMs || 0,
      model: prefs.lyricsModel || 'monumental'
    };
  }
  if (edge) {
    edge.visible = prefs.showEdge !== false;
    edge.props = {
      ...edge.props,
      style: prefs.edgeStyle || 'ambient',
      intensity: prefs.edgeIntensity,
      speed: prefs.edgeSpeed,
      width: prefs.edgeWidth
    };
  }
  if (cf) cf.visible = prefs.showCoverFlow !== false;

  scene.background = {
    ...scene.background,
    mode: prefs.wallpaperMode || 'fixed',
    rotationSec: prefs.wallpaperRotationSec ?? Math.round((prefs.wallpaperRotationMs || 0) / 1000),
    musicPolicy: prefs.musicBgPolicy || 'keep',
    pausePolicy: prefs.pauseBgPolicy || 'keep'
  };
  scene.colors = { ...scene.colors, mode: prefs.colorMode || 'adaptive' };
  scene.motion = { reduced: Boolean(prefs.reducedMotion), profile: 'balanced' };

  return {
    schemaVersion: SCENE_SCHEMA_VERSION,
    activeSceneId: scene.id,
    launchSceneId: scene.id,
    scenes: [scene],
    migratedFrom: version,
    labFlags: {
      forceMock: Boolean(prefs.forceMock),
      simAudio: Boolean(prefs.simAudio),
      showAudioDiag: Boolean(prefs.showAudioDiag),
      showLyricsDiag: Boolean(prefs.showLyricsDiag)
    }
  };
}

/**
 * Migration A3 idempotente : extrait la date embarquée de l'horloge
 * vers un widget `date` indépendant, sans doublon.
 */
/**
 * IAE-03 — defaults non destructifs (zones, harmony, lyrics secondary).
 */
export function migrateIae03Defaults(scene) {
  if (!scene || !Array.isArray(scene.items)) return scene;
  if (scene._iae03Migrated) return scene;
  const items = scene.items.map((it) => {
    if (!it || typeof it !== 'object') return it;
    const props = { ...(it.props || {}) };
    if (it.type === 'edge' && props.zoneMask == null) props.zoneMask = 'full';
    if (it.type === 'lyrics') {
      if (props.opacitySecondary == null) props.opacitySecondary = 0.48;
      if (props.colorSecondary == null) props.colorSecondary = null;
    }
    if (it.type === 'date' && props.wrapMode === 'nowrap') props.wrapMode = 'single';
    return { ...it, props };
  });
  const colors = { ...(scene.colors || {}) };
  if (colors.harmony == null) colors.harmony = 'natural';
  return { ...scene, items, colors, _iae03Migrated: true, schemaVersion: SCENE_SCHEMA_VERSION };
}

function sanitizeFiniteProp(props, key, fallback, { min = -Infinity, max = Infinity } = {}) {
  const v = props[key];
  if (v == null) return;
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) {
    if (fallback !== undefined) props[key] = fallback;
    else delete props[key];
    return;
  }
  props[key] = Math.min(max, Math.max(min, n));
}

/**
 * IAE-FINAL — defaults non destructifs + purge NaN sur props numériques connues.
 * Idempotent ; ne réinitialise pas une scène entière.
 */
export function migrateIaeFinalDefaults(scene) {
  if (!scene || !Array.isArray(scene.items)) return scene;
  if (scene._iaeFinalMigrated) return scene;
  const items = scene.items.map((it) => {
    if (!it || typeof it !== 'object') return it;
    const props = { ...(it.props || {}) };
    if (it.type === 'edge') {
      if (props.geometryMode == null) props.geometryMode = 'scene-perimeter';
      if (props.layerPlacement == null) props.layerPlacement = 'behind';
      sanitizeFiniteProp(props, 'intensity', 0.62, { min: 0, max: 1 });
      sanitizeFiniteProp(props, 'depth', 0.55, { min: 0, max: 1 });
      sanitizeFiniteProp(props, 'width', 48, { min: 4, max: 200 });
      sanitizeFiniteProp(props, 'diffusion', 0.55, { min: 0, max: 1 });
      sanitizeFiniteProp(props, 'musicalSensitivity', 0.75, { min: 0, max: 1 });
      sanitizeFiniteProp(props, 'speed', 1, { min: 0.05, max: 4 });
      sanitizeFiniteProp(props, 'spatial', 0.45, { min: 0, max: 1 });
    }
    if (it.type === 'lyrics') {
      sanitizeFiniteProp(props, 'opacitySecondary', 0.55, { min: 0, max: 1 });
      sanitizeFiniteProp(props, 'opacityActive', 1, { min: 0, max: 1 });
      sanitizeFiniteProp(props, 'fontSize', undefined, { min: 8, max: 120 });
      if (props.opacitySecondary == null) props.opacitySecondary = 0.55;
      if (props.secondaryScale == null) props.secondaryScale = 0.82;
      if (props.prevOpacity == null) props.prevOpacity = props.opacitySecondary;
      if (props.nextOpacity == null) props.nextOpacity = Math.min(0.7, (props.opacitySecondary || 0.55) + 0.08);
    }
    if (it.type === 'player') {
      if (props.artFitMode == null) props.artFitMode = 'auto';
    }
    sanitizeFiniteProp(it, 'x', 0.1, { min: -1, max: 2 });
    sanitizeFiniteProp(it, 'y', 0.1, { min: -1, max: 2 });
    sanitizeFiniteProp(it, 'w', 0.2, { min: 0.02, max: 2 });
    sanitizeFiniteProp(it, 'h', 0.2, { min: 0.02, max: 2 });
    sanitizeFiniteProp(it, 'zIndex', 10, { min: 0, max: 9999 });
    return { ...it, props };
  });
  return { ...scene, items, _iaeFinalMigrated: true, schemaVersion: SCENE_SCHEMA_VERSION };
}

/**
 * IAE-02 — defaults non destructifs (cover modes, clock models, materials).
 * Idempotent ; ne fusionne / ne déduplique pas les calques.
 */
export function migrateIae02Defaults(scene) {
  if (!scene || !Array.isArray(scene.items)) return scene;
  if (scene._iae02Migrated) return scene;
  const items = scene.items.map((it) => {
    if (!it || typeof it !== 'object') return it;
    const props = { ...(it.props || {}) };
    if (it.type === 'coverFlow' && props.mode == null) props.mode = 'flow';
    if (it.type === 'player' && props.material == null) {
      const map = {
        vinyl: 'obsidian',
        hifi: 'brushed-metal',
        editorial: 'matte',
        showcase: 'obsidian',
        'liquid-glass': 'crystal-glass',
        floating: 'frosted-glass',
        vertical: 'smoked-glass',
        minimal: 'transparent'
      };
      props.material = map[props.layout] || 'frosted-glass';
    }
    if (it.type === 'edge' && props.zoneMask == null) props.zoneMask = 'full';
    return { ...it, props };
  });
  return { ...scene, items, _iae02Migrated: true, schemaVersion: SCENE_SCHEMA_VERSION };
}

/**
 * IAE-01 — defaults non destructifs pour nouvelles props (edge/date/player).
 * Idempotent ; ne touche pas aux valeurs déjà définies ; ne fusionne pas les calques.
 */
export function migrateIae01Defaults(scene) {
  if (!scene || !Array.isArray(scene.items)) return scene;
  if (scene._iae01Migrated) return scene;
  const items = scene.items.map((it) => {
    if (!it || typeof it !== 'object') return it;
    const props = { ...(it.props || {}) };
    if (it.type === 'edge') {
      if (props.depth == null) props.depth = 0.55;
      if (props.musicalSensitivity == null) props.musicalSensitivity = 0.75;
      if (props.width == null) props.width = 48;
    }
    if (it.type === 'date') {
      if (props.typographyMode == null) props.typographyMode = 'auto';
      if (props.wrapMode == null) props.wrapMode = 'nowrap';
    }
    if (it.type === 'player') {
      if (props.layout == null) props.layout = 'floating';
    }
    return { ...it, props };
  });
  return { ...scene, items, _iae01Migrated: true, schemaVersion: SCENE_SCHEMA_VERSION };
}

export function migrateClockDateSplit(scene) {
  if (!scene || !Array.isArray(scene.items)) return scene;
  if (scene._a3DateSplit) return scene;
  const hasDate = scene.items.some((i) => i.type === 'date');
  const clock = scene.items.find((i) => i.type === 'clock');
  if (!clock) {
    return { ...scene, _a3DateSplit: true };
  }
  const showDate = clock.props?.showDate !== false && clock.props?.embeddedDate !== false;
  let items = scene.items.map((it) => {
    if (it.type !== 'clock') return it;
    return {
      ...it,
      props: {
        ...it.props,
        showDate: false,
        sizingMode: it.props?.sizingMode || (it.props?.fontPx ? 'manual' : 'auto')
      }
    };
  });
  if (!hasDate && showDate) {
    const dateItem = defaultItem('date', {
      id: `${clock.id}-date`,
      zIndex: (clock.zIndex || 20) + 1,
      x: clock.x,
      y: Math.min(0.95, clock.y + (clock.h || 0.2) * 0.55),
      w: Math.min(0.5, Math.max(0.16, (clock.w || 0.3) * 0.9)),
      h: 0.06,
      anchor: clock.anchor || { x: 'center', y: 'center' },
      visible: clock.visible !== false,
      props: {
        format: 'long',
        uppercase: true,
        color: clock.props?.color || null,
        opacity: clock.props?.opacity ?? 1
      }
    });
    items = [...items, dateItem];
  }
  return { ...scene, items, _a3DateSplit: true };
}

export function validateScenePack(pack) {
  if (!pack || typeof pack !== 'object') return { ok: false, error: 'pack_invalid' };
  if (!Array.isArray(pack.scenes) || pack.scenes.length === 0) {
    return { ok: false, error: 'no_scenes' };
  }
  for (const s of pack.scenes) {
    if (!s.id || !Array.isArray(s.items)) return { ok: false, error: 'scene_malformed' };
    for (const it of s.items) {
      if (!it.id || !it.type) return { ok: false, error: 'item_malformed' };
      if (typeof it.x !== 'number' || typeof it.y !== 'number') return { ok: false, error: 'item_coords' };
    }
  }
  return { ok: true };
}

/** Convert logical item → CSS for stage (percent-based). */
export function itemToStyle(item) {
  const w = Math.min(item.maxW ?? 1, Math.max(item.minW ?? 0.05, item.w)) * 100;
  const h = Math.min(item.maxH ?? 1, Math.max(item.minH ?? 0.05, item.h)) * 100;
  const left = item.x * 100;
  const top = item.y * 100;
  const ax = item.anchor?.x === 'left' ? '0' : item.anchor?.x === 'right' ? '100%' : '50%';
  const ay = item.anchor?.y === 'top' ? '0' : item.anchor?.y === 'bottom' ? '100%' : '50%';
  const tx = ax === '0' ? '0%' : ax === '100%' ? '-100%' : '-50%';
  const ty = ay === '0' ? '0%' : ay === '100%' ? '-100%' : '-50%';
  return {
    position: 'absolute',
    left: `${left}%`,
    top: `${top}%`,
    width: `${w}%`,
    height: `${h}%`,
    transform: `translate(${tx}, ${ty})`,
    zIndex: item.zIndex ?? 10,
    visibility: item.visible === false ? 'hidden' : 'visible',
    overflow:
      item.type === 'edge' || item.type === 'background'
        ? 'visible'
        : item.type === 'lyrics'
          ? 'hidden'
          : 'hidden',
    boxSizing: 'border-box',
    contain: item.type === 'lyrics' || item.type === 'clock' ? 'layout paint' : undefined
  };
}

/** Libellés humains pour collisions (UI). */
export function describeCollision([idA, idB, typeA, typeB]) {
  const label = (t) =>
    ({
      clock: 'horloge',
      date: 'date',
      lyrics: 'paroles',
      player: 'lecteur',
      coverFlow: 'Cover Flow',
      edge: 'lumières',
      background: 'fond',
      calendar: 'calendrier',
      sessionToday: 'séance',
      challenges: 'défis',
      gtg: 'GTG'
    })[t] || t;
  return {
    ids: [idA, idB],
    types: [typeA, typeB],
    message: `Les ${label(typeA)} et ${label(typeB) === 'Cover Flow' ? 'le Cover Flow' : `les ${label(typeB)}`} occupent partiellement le même espace.`
  };
}

/**
 * Bounding boxes 0..1 pour collisions.
 * R022 : inset « contenu » pour cadres translucides trop grands (lyrics / coverFlow / player)
 * afin d’éviter les fausses collisions cadre vs contenu réellement occupé.
 */
export function itemBounds(item, { useContentInset = true } = {}) {
  let w = item.w;
  let h = item.h;
  const ax = item.anchor?.x === 'left' ? 0 : item.anchor?.x === 'right' ? 1 : 0.5;
  const ay = item.anchor?.y === 'top' ? 0 : item.anchor?.y === 'bottom' ? 1 : 0.5;
  let left = item.x - w * ax;
  let top = item.y - h * ay;
  if (useContentInset) {
    const inset =
      typeof item.props?.contentInset === 'number'
        ? item.props.contentInset
        : item.type === 'lyrics'
          ? 0.08
          : item.type === 'coverFlow'
            ? 0.06
            : item.type === 'player'
              ? 0.04
              : 0;
    if (inset > 0) {
      left += w * inset;
      top += h * inset;
      w *= 1 - inset * 2;
      h *= 1 - inset * 2;
    }
  }
  return { left, top, right: left + w, bottom: top + h, id: item.id, type: item.type };
}

export function collisionPairKey(idA, idB) {
  return [idA, idB].sort().join('::');
}

export function detectCollisions(
  items,
  { ignoreTypes = ['background', 'edge'], ignoredPairs = null } = {}
) {
  const ignored = ignoredPairs instanceof Set ? ignoredPairs : new Set(ignoredPairs || []);
  const boxes = items
    .filter((i) => i.visible !== false && !ignoreTypes.includes(i.type) && !i.ignoreCollisions)
    .map(itemBounds);
  const hits = [];
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i];
      const b = boxes[j];
      if (ignored.has(collisionPairKey(a.id, b.id))) continue;
      const overlap =
        a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      if (overlap) hits.push([a.id, b.id, a.type, b.type]);
    }
  }
  return hits;
}

export function exportSceneSafe(scene) {
  const clone = JSON.parse(JSON.stringify(scene));
  // Strip any accidental secrets / large LRC blobs optional
  for (const it of clone.items || []) {
    if (it.props?.localLrcText && it.props.localLrcText.length > 20000) {
      it.props.localLrcText = '';
      it.props.localLrcOmitted = true;
    }
  }
  delete clone._token;
  return clone;
}

/**
 * Import historique — migrations idempotentes, conserve les zéros et les ids d’items.
 * N’applique pas repairCollidingMusicLayout (évite de réécrire une composition volontaire).
 */
export function migrateImportedScene(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.items)) {
    throw new Error('fichier sans items');
  }
  let scene = JSON.parse(JSON.stringify(raw));
  scene = migrateClockDateSplit(scene);
  scene = migrateIae01Defaults(scene);
  scene = migrateIae02Defaults(scene);
  scene = migrateIae03Defaults(scene);
  scene = migrateIaeFinalDefaults(scene);
  if (!scene.background || typeof scene.background !== 'object') {
    scene.background = {
      mode: 'fixed',
      rotationSec: 0,
      shuffle: false,
      mediaIds: ['w201'],
      musicPolicy: 'keep',
      pausePolicy: 'keep',
      returnDelaySec: 0,
      associations: []
    };
  } else if (!Array.isArray(scene.background.mediaIds) || scene.background.mediaIds.length === 0) {
    scene.background = { ...scene.background, mediaIds: ['w201'] };
  }
  scene.schemaVersion = SCENE_SCHEMA_VERSION;
  return exportSceneSafe(scene);
}
