/**
 * IAE-02/03 — rôles chromatiques + harmonies.
 */

export const COLOR_HARMONIES = [
  { id: 'cover', label: 'Fidèle à la pochette' },
  { id: 'natural', label: 'Naturelle' },
  { id: 'mono', label: 'Monochrome' },
  { id: 'warm', label: 'Chaude' },
  { id: 'cool', label: 'Froide' },
  { id: 'contrast', label: 'Contrastée' },
  { id: 'manual', label: 'Manuelle' }
];

function mixHint(base, toward, amount = 0.25) {
  // Hint CSS color-mix — consommable tel quel
  return `color-mix(in oklab, ${base} ${Math.round((1 - amount) * 100)}%, ${toward})`;
}

export function resolveColorRoles(
  palette = {},
  { materialId = 'frosted-glass', harmony = 'natural', localBg = null } = {}
) {
  const accentIn = palette.accent || palette.luminous || 'oklch(0.75 0.14 85)';
  const luminousIn = palette.luminous || accentIn;
  let accent = accentIn;
  let luminous = luminousIn;

  if (harmony === 'warm') {
    accent = mixHint(accentIn, 'oklch(0.72 0.14 55)', 0.35);
    luminous = mixHint(luminousIn, 'oklch(0.8 0.12 70)', 0.3);
  } else if (harmony === 'cool') {
    accent = mixHint(accentIn, 'oklch(0.7 0.12 240)', 0.35);
    luminous = mixHint(luminousIn, 'oklch(0.78 0.1 220)', 0.3);
  } else if (harmony === 'mono') {
    accent = 'oklch(0.85 0.02 95)';
    luminous = 'oklch(0.92 0.01 95)';
  } else if (harmony === 'contrast') {
    accent = mixHint(accentIn, 'oklch(0.95 0.02 95)', 0.2);
    luminous = mixHint(luminousIn, 'oklch(0.98 0.02 95)', 0.25);
  } else if (harmony === 'cover') {
    accent = accentIn;
    luminous = luminousIn;
  } else if (harmony === 'manual') {
    accent = palette.manualAccent || accentIn;
    luminous = palette.manualLuminous || luminousIn;
  }

  const surface =
    palette.surface ||
    (materialId === 'obsidian' || materialId === 'smoked-glass'
      ? 'oklch(0.2 0.02 260 / 0.72)'
      : 'oklch(0.95 0.02 95 / 0.35)');
  const text = palette.text || palette.fg || 'oklch(0.98 0.01 95)';
  // Contraste local : si fond clair détecté, texte plus sombre
  const textLocal =
    localBg === 'light' ? palette.textOnLight || 'oklch(0.18 0.02 260)' : text;
  const textMuted =
    localBg === 'light'
      ? palette.textMutedOnLight || 'oklch(0.35 0.02 260 / 0.75)'
      : palette.textMuted || 'oklch(0.85 0.02 95 / 0.72)';
  const halo = palette.halo || luminous;
  const core = palette.core || luminous;
  const reflect = palette.reflect || 'oklch(1 0 0 / 0.35)';
  const shadow = palette.shadow || 'oklch(0.15 0.03 260 / 0.55)';
  const lyricsActive = palette.lyricsActive || luminous || accent;
  const lyricsSecondary =
    palette.lyricsSecondary ||
    (localBg === 'light'
      ? 'oklch(0.28 0.02 260 / 0.62)'
      : mixHint(textMuted, lyricsActive, 0.25));

  return {
    surface,
    text: textLocal,
    textMuted,
    accent,
    core,
    halo,
    reflect,
    shadow,
    luminous,
    lyricsActive,
    lyricsSecondary,
    harmony,
    cssVars: {
      '--atm-role-surface': surface,
      '--atm-role-text': textLocal,
      '--atm-role-text-muted': textMuted,
      '--atm-role-accent': accent,
      '--atm-role-core': core,
      '--atm-role-halo': halo,
      '--atm-role-reflect': reflect,
      '--atm-role-shadow': shadow,
      '--atm-lyrics-active': lyricsActive,
      '--atm-lyrics-secondary': lyricsSecondary
    }
  };
}
