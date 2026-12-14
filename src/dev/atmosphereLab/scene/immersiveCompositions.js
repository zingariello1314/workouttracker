/**
 * IAE-03 — compositions immersives duplicables (ne remplacent jamais la scène active).
 */
import { createDefaultScene } from '../sceneSchema.js';

function baseFrom(preset) {
  const scene = createDefaultScene(preset === 'training' ? 'training' : 'music');
  scene.id = `comp-${preset}-${Date.now().toString(36)}`;
  scene.name = COMPOSITION_META[preset]?.label || preset;
  scene.preset = 'custom';
  scene._compositionId = preset;
  return scene;
}

export const COMPOSITION_META = {
  nocturne: {
    id: 'nocturne',
    label: 'Nocturne',
    blurb: 'Lumière douce, paroles cinéma, lecteur capsule'
  },
  cinema: {
    id: 'cinema',
    label: 'Cinema',
    blurb: 'Paroles larges, edge ambient, showcase discret'
  },
  'album-gallery': {
    id: 'album-gallery',
    label: 'Album Gallery',
    blurb: 'Cover Flow gallery + lecteur editorial'
  },
  'lyrics-focus': {
    id: 'lyrics-focus',
    label: 'Lyrics Focus',
    blurb: 'Paroles monumentales, edge minimal'
  },
  'midnight-vinyl': {
    id: 'midnight-vinyl',
    label: 'Midnight Vinyl',
    blurb: 'Vinyl + filaments, ambiance sombre'
  },
  'ambient-room': {
    id: 'ambient-room',
    label: 'Ambient Room',
    blurb: 'Ambient cinematic, glass, horloge Swiss'
  },
  'hifi-lounge': {
    id: 'hifi-lounge',
    label: 'Hi-Fi Lounge',
    blurb: 'Lecteur Hi-Fi, edge pulse, cover stack'
  }
};

export function buildImmersiveComposition(id) {
  const scene = baseFrom(id);
  const byType = (t) => scene.items.find((i) => i.type === t);

  const edge = byType('edge');
  const player = byType('player');
  const lyrics = byType('lyrics');
  const clock = byType('clock');
  const date = byType('date');
  const cover = byType('coverFlow');

  if (id === 'nocturne') {
    if (edge) Object.assign(edge.props, { style: 'ambient', intensity: 0.55, depth: 0.7, diffusion: 0.7 });
    if (player) Object.assign(player.props, { layout: 'floating', material: 'smoked-glass' });
    if (lyrics) Object.assign(lyrics.props, { model: 'cinema', opacitySecondary: 0.42 });
    if (clock) Object.assign(clock.props, { model: 'glass' });
  } else if (id === 'cinema') {
    if (edge) Object.assign(edge.props, { style: 'ambient', intensity: 0.45, width: 64 });
    if (player) Object.assign(player.props, { layout: 'showcase', material: 'obsidian' });
    if (lyrics) {
      Object.assign(lyrics.props, { model: 'cinema' });
      lyrics.w = 0.62;
      lyrics.h = 0.34;
      lyrics.x = 0.19;
      lyrics.y = 0.55;
    }
  } else if (id === 'album-gallery') {
    if (cover) Object.assign(cover.props, { mode: 'gallery' });
    if (player) Object.assign(player.props, { layout: 'editorial', material: 'matte' });
    if (edge) Object.assign(edge.props, { style: 'aurora', intensity: 0.65 });
  } else if (id === 'lyrics-focus') {
    if (lyrics) {
      Object.assign(lyrics.props, { model: 'monumental', opacitySecondary: 0.5 });
      lyrics.w = 0.7;
      lyrics.h = 0.4;
      lyrics.x = 0.15;
      lyrics.y = 0.35;
    }
    if (edge) Object.assign(edge.props, { style: 'minimal', intensity: 0.35 });
    if (player) Object.assign(player.props, { layout: 'minimal' });
  } else if (id === 'midnight-vinyl') {
    if (player) Object.assign(player.props, { layout: 'vinyl', material: 'obsidian' });
    if (edge) Object.assign(edge.props, { style: 'filaments', intensity: 0.75, musicalSensitivity: 0.9 });
    if (clock) Object.assign(clock.props, { model: 'monochrome' });
  } else if (id === 'ambient-room') {
    if (edge) Object.assign(edge.props, { style: 'ambient', intensity: 0.6, depth: 0.8 });
    if (player) Object.assign(player.props, { layout: 'liquid-glass', material: 'crystal-glass' });
    if (clock) Object.assign(clock.props, { model: 'swiss-editorial' });
    if (date) Object.assign(date.props, { typographyMode: 'manual', fontPx: 16 });
  } else if (id === 'hifi-lounge') {
    if (player) Object.assign(player.props, { layout: 'hifi', material: 'brushed-metal' });
    if (edge) Object.assign(edge.props, { style: 'pulse', intensity: 0.7 });
    if (cover) Object.assign(cover.props, { mode: 'stack' });
  }

  // Fond personnel non imposé — on ne touche pas background.src
  scene.colors = { ...(scene.colors || {}), mode: scene.colors?.mode || 'adaptive', harmony: 'natural' };
  return scene;
}

export function listImmersiveCompositions() {
  return Object.values(COMPOSITION_META);
}

/** Duplique une composition dans le pack sans écraser la scène active. */
export function duplicateCompositionIntoPack(pack, compositionId) {
  const scene = buildImmersiveComposition(compositionId);
  // Ensure unique ids for items
  scene.items = (scene.items || []).map((it) => ({
    ...it,
    id: `${it.id || it.type}-${Math.random().toString(36).slice(2, 7)}`
  }));
  return {
    ...pack,
    scenes: [...(pack.scenes || []), scene],
    activeSceneId: scene.id
  };
}
