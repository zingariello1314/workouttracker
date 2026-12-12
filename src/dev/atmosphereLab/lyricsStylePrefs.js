/**
 * Préférences par style de paroles — indépendantes du modèle actif.
 * Stockées dans item.props.stylePrefs[model].
 */

export const LYRIC_STYLE_META = [
  {
    id: 'monumental',
    label: 'Monumental',
    blurb: 'Phrase active dominante, sans-serif affirmée',
    font: 'Inter Tight, Instrument Sans, sans-serif',
    sample: 'La nuit avance sans bruit'
  },
  {
    id: 'flow',
    label: 'Flow',
    blurb: 'Défilement immersif, point focal stable',
    font: 'Inter, Manrope, sans-serif',
    sample: 'Les lignes glissent au rythme'
  },
  {
    id: 'cinema',
    label: 'Cinema',
    blurb: 'Sérif éditoriale, marges généreuses',
    font: 'Newsreader, Bodoni Moda, serif',
    sample: 'Un plan serré sur les mots'
  },
  {
    id: 'echo',
    label: 'Echo',
    blurb: 'Profondeur et fantômes contrôlés',
    font: 'Instrument Sans, sans-serif',
    sample: 'L’écho reste distinct'
  },
  {
    id: 'karaoke',
    label: 'Karaoke',
    blurb: 'Progression de ligne (pas mot-à-mot)',
    font: 'DM Sans, sans-serif',
    sample: 'Remplissage progressif'
  },
  {
    id: 'spread',
    label: 'Spread',
    blurb: 'Mots répartis dans la zone',
    font: 'Space Grotesk, sans-serif',
    sample: 'Mots libres bornés'
  },
  {
    id: 'typewriter',
    label: 'Typewriter',
    blurb: 'Mono, apparition courte',
    font: 'IBM Plex Mono, ui-monospace, monospace',
    sample: 'frappe_interruptible()'
  },
  {
    id: 'minimal',
    label: 'Minimal',
    blurb: 'Discret près du lecteur',
    font: 'DM Sans, Instrument Sans, sans-serif',
    sample: 'une ligne claire'
  }
];

export function getStylePrefs(props, model) {
  const all = props?.stylePrefs || {};
  const cur = all[model] || {};
  const meta = LYRIC_STYLE_META.find((m) => m.id === model);
  return {
    fontFamily: cur.fontFamily || meta?.font || 'Instrument Sans, sans-serif',
    fontWeight: cur.fontWeight ?? 600,
    fitMode: cur.fitMode || 'auto',
    opacitySecondary: cur.opacitySecondary,
    ...cur
  };
}

export function setStylePrefs(props, model, partial) {
  const stylePrefs = { ...(props?.stylePrefs || {}) };
  stylePrefs[model] = { ...(stylePrefs[model] || {}), ...partial };
  return { ...props, stylePrefs, model };
}
