/**
 * IAE-03 / R035 — compositions immersives duplicables.
 * Chaque modèle est une composition complète (géométrie + matières + fond catalogue).
 * Ne remplace jamais la scène active personnelle : duplication uniquement.
 */
import { createDefaultScene, defaultItem } from '../sceneSchema.js';

function sceneShell(id) {
  const scene = createDefaultScene('music');
  scene.id = `comp-${id}-${Date.now().toString(36)}`;
  scene.name = COMPOSITION_META[id]?.label || id;
  scene.preset = 'custom';
  scene._compositionId = id;
  scene._builtIn = true;
  return scene;
}

function item(type, spec) {
  return defaultItem(type, spec);
}

export const COMPOSITION_META = {
  nocturne: {
    id: 'nocturne',
    label: 'Nocturne',
    blurb: 'Horloge discrète, paroles cinéma, capsule fumée'
  },
  cinema: {
    id: 'cinema',
    label: 'Cinema',
    blurb: 'Paroles larges, lecteur showcase, marge basse'
  },
  'album-gallery': {
    id: 'album-gallery',
    label: 'Album Gallery',
    blurb: 'Cover Flow gallery, lecteur éditorial'
  },
  'lyrics-focus': {
    id: 'lyrics-focus',
    label: 'Lyrics Focus',
    blurb: 'Paroles monumentales, chrome minimal'
  },
  'midnight-vinyl': {
    id: 'midnight-vinyl',
    label: 'Midnight Vinyl',
    blurb: 'Vinyle à gauche, paroles à droite, filaments'
  },
  'ambient-room': {
    id: 'ambient-room',
    label: 'Ambient Room',
    blurb: 'Horloge Swiss, verre liquide, air autour'
  },
  'hifi-lounge': {
    id: 'hifi-lounge',
    label: 'Hi-Fi Lounge',
    blurb: 'Platine Hi-Fi, stack de pochettes, pulse'
  }
};

const LAYOUTS = {
  nocturne: {
    mediaIds: ['w201'],
    items: [
      item('background', { id: 'bg', zIndex: 0, x: 0.5, y: 0.5, w: 1, h: 1 }),
      item('edge', {
        id: 'edge',
        zIndex: 1,
        x: 0.5,
        y: 0.5,
        w: 1,
        h: 1,
        props: { style: 'ambient', intensity: 0.48, depth: 0.72, diffusion: 0.7 }
      }),
      item('clock', {
        id: 'clock',
        zIndex: 20,
        x: 0.05,
        y: 0.07,
        w: 0.26,
        h: 0.14,
        anchor: { x: 'left', y: 'top' },
        props: { model: 'glass', sizingMode: 'auto', showDate: false, opacity: 0.92 }
      }),
      item('date', {
        id: 'date',
        zIndex: 21,
        x: 0.05,
        y: 0.22,
        w: 0.24,
        h: 0.05,
        anchor: { x: 'left', y: 'top' },
        props: { format: 'long', uppercase: true, opacity: 0.7 }
      }),
      item('lyrics', {
        id: 'lyrics',
        zIndex: 30,
        x: 0.5,
        y: 0.5,
        w: 0.62,
        h: 0.28,
        props: { model: 'cinema', opacitySecondary: 0.4, emptyMode: 'quiet', maxLines: 3 }
      }),
      item('player', {
        id: 'player',
        zIndex: 40,
        x: 0.5,
        y: 0.91,
        w: 0.38,
        h: 0.1,
        anchor: { x: 'center', y: 'bottom' },
        props: { layout: 'floating', material: 'smoked-glass' }
      })
    ]
  },
  cinema: {
    mediaIds: ['w259'],
    items: [
      item('background', { id: 'bg', zIndex: 0, x: 0.5, y: 0.5, w: 1, h: 1 }),
      item('edge', {
        id: 'edge',
        zIndex: 1,
        x: 0.5,
        y: 0.5,
        w: 1,
        h: 1,
        props: { style: 'ambient', intensity: 0.4, width: 64 }
      }),
      item('clock', {
        id: 'clock',
        zIndex: 20,
        x: 0.06,
        y: 0.08,
        w: 0.18,
        h: 0.1,
        anchor: { x: 'left', y: 'top' },
        props: { model: 'minimal', sizingMode: 'auto', showDate: false }
      }),
      item('lyrics', {
        id: 'lyrics',
        zIndex: 30,
        x: 0.5,
        y: 0.46,
        w: 0.78,
        h: 0.36,
        props: { model: 'cinema', emptyMode: 'quiet', showPrevNext: true, maxLines: 4 }
      }),
      item('player', {
        id: 'player',
        zIndex: 40,
        x: 0.5,
        y: 0.9,
        w: 0.46,
        h: 0.12,
        anchor: { x: 'center', y: 'bottom' },
        props: { layout: 'showcase', material: 'obsidian' }
      })
    ]
  },
  'album-gallery': {
    mediaIds: ['w202'],
    items: [
      item('background', { id: 'bg', zIndex: 0, x: 0.5, y: 0.5, w: 1, h: 1 }),
      item('edge', {
        id: 'edge',
        zIndex: 1,
        x: 0.5,
        y: 0.5,
        w: 1,
        h: 1,
        props: { style: 'aurora', intensity: 0.58 }
      }),
      item('clock', {
        id: 'clock',
        zIndex: 20,
        x: 0.05,
        y: 0.06,
        w: 0.2,
        h: 0.1,
        anchor: { x: 'left', y: 'top' },
        props: { model: 'editorial', sizingMode: 'auto', showDate: false }
      }),
      item('coverFlow', {
        id: 'cf',
        zIndex: 25,
        x: 0.5,
        y: 0.42,
        w: 0.7,
        h: 0.4,
        props: { mode: 'gallery', hideWhenSingle: false }
      }),
      item('player', {
        id: 'player',
        zIndex: 40,
        x: 0.5,
        y: 0.9,
        w: 0.42,
        h: 0.12,
        anchor: { x: 'center', y: 'bottom' },
        props: { layout: 'editorial', material: 'matte' }
      })
    ]
  },
  'lyrics-focus': {
    mediaIds: ['w217'],
    items: [
      item('background', { id: 'bg', zIndex: 0, x: 0.5, y: 0.5, w: 1, h: 1 }),
      item('edge', {
        id: 'edge',
        zIndex: 1,
        x: 0.5,
        y: 0.5,
        w: 1,
        h: 1,
        props: { style: 'minimal', intensity: 0.3 }
      }),
      item('clock', {
        id: 'clock',
        zIndex: 18,
        x: 0.05,
        y: 0.06,
        w: 0.18,
        h: 0.1,
        anchor: { x: 'left', y: 'top' },
        props: { model: 'apple', sizingMode: 'auto', showDate: false }
      }),
      item('date', {
        id: 'date',
        zIndex: 19,
        x: 0.95,
        y: 0.07,
        w: 0.22,
        h: 0.05,
        anchor: { x: 'right', y: 'top' },
        props: { format: 'short', uppercase: true, align: 'right' }
      }),
      item('lyrics', {
        id: 'lyrics',
        zIndex: 30,
        x: 0.5,
        y: 0.48,
        w: 0.76,
        h: 0.42,
        props: { model: 'monumental', opacitySecondary: 0.46, emptyMode: 'quiet', maxLines: 5 }
      }),
      item('player', {
        id: 'player',
        zIndex: 40,
        x: 0.5,
        y: 0.93,
        w: 0.32,
        h: 0.08,
        anchor: { x: 'center', y: 'bottom' },
        props: { layout: 'minimal' }
      })
    ]
  },
  'midnight-vinyl': {
    mediaIds: ['w281'],
    items: [
      item('background', { id: 'bg', zIndex: 0, x: 0.5, y: 0.5, w: 1, h: 1 }),
      item('edge', {
        id: 'edge',
        zIndex: 1,
        x: 0.5,
        y: 0.5,
        w: 1,
        h: 1,
        props: { style: 'filaments', intensity: 0.7, musicalSensitivity: 0.88 }
      }),
      item('clock', {
        id: 'clock',
        zIndex: 20,
        x: 0.95,
        y: 0.08,
        w: 0.22,
        h: 0.1,
        anchor: { x: 'right', y: 'top' },
        props: { model: 'monochrome', sizingMode: 'auto', showDate: false }
      }),
      item('player', {
        id: 'player',
        zIndex: 40,
        x: 0.28,
        y: 0.52,
        w: 0.36,
        h: 0.52,
        props: { layout: 'vinyl', material: 'obsidian' }
      }),
      item('lyrics', {
        id: 'lyrics',
        zIndex: 30,
        x: 0.72,
        y: 0.5,
        w: 0.4,
        h: 0.36,
        props: { model: 'editorial', emptyMode: 'quiet', maxLines: 4 }
      })
    ]
  },
  'ambient-room': {
    mediaIds: ['w237'],
    items: [
      item('background', { id: 'bg', zIndex: 0, x: 0.5, y: 0.5, w: 1, h: 1 }),
      item('edge', {
        id: 'edge',
        zIndex: 1,
        x: 0.5,
        y: 0.5,
        w: 1,
        h: 1,
        props: { style: 'ambient', intensity: 0.52, depth: 0.8 }
      }),
      item('clock', {
        id: 'clock',
        zIndex: 20,
        x: 0.5,
        y: 0.28,
        w: 0.48,
        h: 0.22,
        props: { model: 'swiss-editorial', sizingMode: 'auto', showDate: false }
      }),
      item('date', {
        id: 'date',
        zIndex: 21,
        x: 0.5,
        y: 0.44,
        w: 0.34,
        h: 0.06,
        props: { format: 'long', uppercase: true, typographyMode: 'manual', fontPx: 16 }
      }),
      item('player', {
        id: 'player',
        zIndex: 40,
        x: 0.5,
        y: 0.86,
        w: 0.4,
        h: 0.12,
        anchor: { x: 'center', y: 'bottom' },
        props: { layout: 'liquid-glass', material: 'crystal-glass' }
      })
    ]
  },
  'hifi-lounge': {
    mediaIds: ['w257'],
    items: [
      item('background', { id: 'bg', zIndex: 0, x: 0.5, y: 0.5, w: 1, h: 1 }),
      item('edge', {
        id: 'edge',
        zIndex: 1,
        x: 0.5,
        y: 0.5,
        w: 1,
        h: 1,
        props: { style: 'pulse', intensity: 0.62 }
      }),
      item('clock', {
        id: 'clock',
        zIndex: 20,
        x: 0.06,
        y: 0.08,
        w: 0.22,
        h: 0.12,
        anchor: { x: 'left', y: 'top' },
        props: { model: 'editorial', sizingMode: 'auto', showDate: false }
      }),
      item('coverFlow', {
        id: 'cf',
        zIndex: 25,
        x: 0.78,
        y: 0.4,
        w: 0.28,
        h: 0.32,
        props: { mode: 'stack', hideWhenSingle: false }
      }),
      item('player', {
        id: 'player',
        zIndex: 40,
        x: 0.38,
        y: 0.78,
        w: 0.5,
        h: 0.28,
        props: { layout: 'hifi', material: 'brushed-metal' }
      })
    ]
  }
};

export function buildImmersiveComposition(id) {
  const scene = sceneShell(id);
  const layout = LAYOUTS[id] || LAYOUTS.nocturne;
  scene.items = layout.items.map((it) => ({ ...it, props: { ...(it.props || {}) } }));
  scene.background = {
    ...scene.background,
    mode: 'fixed',
    mediaIds: [...(layout.mediaIds || ['w201'])],
    musicPolicy: 'keep'
  };
  scene.colors = { ...(scene.colors || {}), mode: 'adaptive', harmony: 'natural' };
  return scene;
}

export function listImmersiveCompositions() {
  return Object.values(COMPOSITION_META);
}

/** Duplique une composition dans le pack sans écraser la scène active. */
export function duplicateCompositionIntoPack(pack, compositionId) {
  const scene = buildImmersiveComposition(compositionId);
  scene.items = (scene.items || []).map((it) => ({
    ...it,
    id: `${it.id || it.type}-${Math.random().toString(36).slice(2, 7)}`
  }));
  scene._builtIn = false;
  scene.name = `${scene.name} (copie)`;
  return {
    ...pack,
    scenes: [...(pack.scenes || []), scene],
    activeSceneId: scene.id
  };
}
