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
  },
  {
    id: 'editorial-serif',
    label: 'Editorial Serif',
    blurb: 'Composition magazine, ancrage stable',
    font: 'Newsreader, Instrument Serif, serif',
    sample: 'Les mots posés comme un titre'
  },
  {
    id: 'fisheye',
    label: 'Fisheye',
    blurb: 'Courbure optique contrôlée',
    font: 'Space Grotesk, sans-serif',
    sample: 'Perspective douce'
  },
  {
    id: 'neon',
    label: 'Neon',
    blurb: 'Lueur concentrée, contraste local',
    font: 'Archivo Black, sans-serif',
    sample: 'NÉON'
  },
  {
    id: 'chromatic',
    label: 'Chromatic',
    blurb: 'Décalage chromatique subtil',
    font: 'Inter Tight, sans-serif',
    sample: 'Spectre'
  },
  {
    id: 'floating-words',
    label: 'Floating Words',
    blurb: 'Mots flottants (timings ligne uniquement)',
    font: 'Manrope, sans-serif',
    sample: 'mots en apesanteur'
  }
];

export const LYRIC_FONT_OPTIONS = [
  { value: 'Inter Tight, Instrument Sans, sans-serif', label: 'Inter Tight' },
  { value: 'Instrument Sans, sans-serif', label: 'Instrument Sans' },
  { value: 'Inter, Manrope, sans-serif', label: 'Inter' },
  { value: 'Manrope, sans-serif', label: 'Manrope' },
  { value: 'DM Sans, sans-serif', label: 'DM Sans' },
  { value: 'Space Grotesk, sans-serif', label: 'Space Grotesk' },
  { value: 'Barlow Condensed, sans-serif', label: 'Barlow Condensed' },
  { value: 'Oswald, sans-serif', label: 'Oswald' },
  { value: 'Archivo Black, sans-serif', label: 'Archivo Black' },
  { value: 'Bricolage Grotesque, sans-serif', label: 'Bricolage Grotesque' },
  { value: 'Newsreader, serif', label: 'Newsreader' },
  { value: 'Bodoni Moda, serif', label: 'Bodoni Moda' },
  { value: 'Cormorant Garamond, serif', label: 'Cormorant Garamond' },
  { value: 'Instrument Serif, serif', label: 'Instrument Serif' },
  { value: 'IBM Plex Mono, ui-monospace, monospace', label: 'IBM Plex Mono' },
  { value: 'Noto Naskh Arabic, serif', label: 'Noto Naskh Arabic' },
  { value: 'Noto Sans Arabic, sans-serif', label: 'Noto Sans Arabic' }
];

/** Sécurité lisibilité : texte clair + voile (évite noir illisible sur fond complexe). */
export const SAFE_LYRIC_TEXT = 'oklch(0.96 0.015 95)';
export const SAFE_LYRIC_SECONDARY = 'oklch(0.82 0.02 95)';
export const SAFE_LYRIC_SURFACE = 'oklch(0.12 0.02 40)';

/**
 * @param {object|null|undefined} props
 * @param {string} model
 */
export function getStylePrefs(props, model) {
  const all = props?.stylePrefs || {};
  const cur = all[model] || {};
  const meta = LYRIC_STYLE_META.find((m) => m.id === model);
  return {
    fontFamily: cur.fontFamily || meta?.font || 'Instrument Sans, sans-serif',
    fontWeight: cur.fontWeight ?? 600,
    fitMode: cur.fitMode || 'auto',
    opacityActive: cur.opacityActive ?? 1,
    opacitySecondary: cur.opacitySecondary ?? 0.55,
    blurSecondary: cur.blurSecondary ?? 0.4,
    align: cur.align || 'center',
    lineCount: cur.lineCount,
    showPrevNext: cur.showPrevNext,
    contrastMode: cur.contrastMode,
    colorActive: cur.colorActive,
    colorSecondary: cur.colorSecondary,
    surfaceOpacity: cur.surfaceOpacity,
    surfaceBlur: cur.surfaceBlur,
    surfaceColor: cur.surfaceColor,
    surfaceRadius: cur.surfaceRadius,
    lineHeight: cur.lineHeight,
    letterSpacing: cur.letterSpacing,
    ...cur
  };
}

export function setStylePrefs(props, model, partial) {
  const stylePrefs = { ...(props?.stylePrefs || {}) };
  stylePrefs[model] = { ...(stylePrefs[model] || {}), ...partial };
  return { ...props, stylePrefs, model };
}

/**
 * Résout couleurs texte / surface selon le mode de contraste.
 * Ne renvoie jamais un noir « orphelin » hors mode manual explicite.
 */
export function resolveLyricsAppearance({
  contrastMode = 'adaptive',
  color = null,
  colorActive = null,
  colorSecondary = null,
  surfaceColor = null,
  surfaceOpacity = null,
  surfaceBlur = null,
  surfaceRadius = null,
  palette = null
} = {}) {
  const mode = contrastMode || 'adaptive';
  const palText = palette?.text || SAFE_LYRIC_TEXT;
  const palMuted = palette?.lyricsPrevious || palette?.textMuted || SAFE_LYRIC_SECONDARY;
  const palLum = palette?.lyricsActive || palette?.luminous || SAFE_LYRIC_TEXT;
  const palSurface = palette?.surface || SAFE_LYRIC_SURFACE;
  const palHighlight = palette?.lyricsHighlight || null;
  const palShadow = palette?.lyricsShadow || null;
  const palNext = palette?.lyricsNext || palMuted;

  let active = colorActive || color || null;
  let secondary = colorSecondary || null;
  let surface = surfaceColor || null;
  let cssContrast = mode;

  if (mode === 'manual') {
    active = colorActive || color || SAFE_LYRIC_TEXT;
    secondary = colorSecondary || SAFE_LYRIC_SECONDARY;
    surface = surfaceColor ?? SAFE_LYRIC_SURFACE;
  } else if (mode === 'palette') {
    active = colorActive || palLum;
    secondary = colorSecondary || palMuted;
    surface = surfaceColor || palSurface;
    cssContrast = 'palette';
  } else if (mode === 'bw' || mode === 'white-black') {
    active = colorActive || 'oklch(0.98 0.01 95)';
    secondary = colorSecondary || 'oklch(0.72 0.01 95)';
    surface = surfaceColor ?? 'oklch(0.12 0.01 260 / 0.55)';
    cssContrast = 'bw';
  } else if (mode === 'none') {
    active = colorActive || color || palText || SAFE_LYRIC_TEXT;
    secondary = colorSecondary || palMuted;
    cssContrast = 'none';
  } else {
    // adaptive | veil | shadow | outline — privilégier texte clair + aides locales
    const looksDark =
      typeof active === 'string' &&
      (/#0{3,6}\b/i.test(active) ||
        /oklch\(\s*0?\.(0|1|2)\d*/i.test(active) ||
        /rgb\(\s*0\s*,\s*0\s*,\s*0/i.test(active));
    if (!active || looksDark) active = SAFE_LYRIC_TEXT;
    if (!secondary) secondary = SAFE_LYRIC_SECONDARY;
    if (surface == null) surface = SAFE_LYRIC_SURFACE;
    if (mode === 'adaptive') cssContrast = 'adaptive';
  }

  const op = surfaceOpacity == null ? (mode === 'none' ? 0 : 0.42) : Number(surfaceOpacity);
  const blur = surfaceBlur == null ? (mode === 'none' ? 0 : 14) : Number(surfaceBlur);
  const radius = surfaceRadius == null ? 18 : Number(surfaceRadius);

  return {
    activeColor: active,
    secondaryColor: secondary,
    nextColor: palNext,
    highlightColor: palHighlight,
    shadowColor: palShadow,
    surfaceColor: surface,
    surfaceOpacity: Math.max(0, Math.min(1, Number.isFinite(op) ? op : 0.42)),
    surfaceBlur: Math.max(0, Number.isFinite(blur) ? blur : 14),
    surfaceRadius: Math.max(0, Number.isFinite(radius) ? radius : 18),
    cssContrast
  };
}

/** Libellés utilisateur pour l’état paroles (inspecteur). */
export function lyricsStatusLabel({ status, kind, hasMedia, candidateCount = 0 } = {}) {
  if (!hasMedia) return 'Connexion musicale indisponible';
  if (status === 'searching') return 'Recherche en cours';
  if (status === 'synced' || kind === 'synced') return 'Paroles synchronisées';
  if (status === 'plain' || kind === 'plain') return 'Paroles non synchronisées';
  if (status === 'local') return kind === 'synced' ? 'Paroles synchronisées (LRC)' : 'Paroles locales';
  if (status === 'rejected' || (candidateCount > 1 && (status === 'empty' || status === 'rejected'))) {
    return 'Plusieurs versions possibles';
  }
  if (status === 'empty' || status === 'error') return 'Paroles indisponibles';
  if (status === 'idle') return 'En attente';
  return status || '—';
}
