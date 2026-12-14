/**
 * Material Engine IAE-01 — jetons réutilisables (identité réelle, pas un seul blur).
 */

export const MATERIAL_PRESETS = {
  'crystal-glass': {
    id: 'crystal-glass',
    label: 'Crystal Glass',
    cssVar: 'crystal-glass',
    surface: 'oklch(0.96 0.02 95 / 0.28)',
    blur: 18,
    border: 'oklch(1 0 0 / 0.35)',
    shadow: '0 12px 40px oklch(0.2 0.04 260 / 0.35)',
    highlight: 'oklch(1 0 0 / 0.45)',
    roughness: 0.15
  },
  'frosted-glass': {
    id: 'frosted-glass',
    label: 'Frosted Glass',
    cssVar: 'frosted-glass',
    surface: 'oklch(0.92 0.02 95 / 0.42)',
    blur: 28,
    border: 'oklch(1 0 0 / 0.22)',
    shadow: '0 10px 32px oklch(0.15 0.03 260 / 0.4)',
    highlight: 'oklch(1 0 0 / 0.2)',
    roughness: 0.55
  },
  'smoked-glass': {
    id: 'smoked-glass',
    label: 'Smoked Glass',
    cssVar: 'smoked-glass',
    surface: 'oklch(0.28 0.02 260 / 0.55)',
    blur: 22,
    border: 'oklch(1 0 0 / 0.12)',
    shadow: '0 16px 48px oklch(0.1 0.02 260 / 0.55)',
    highlight: 'oklch(1 0 0 / 0.08)',
    roughness: 0.4
  },
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian',
    cssVar: 'obsidian',
    surface: 'oklch(0.18 0.02 260 / 0.92)',
    blur: 0,
    border: 'oklch(0.55 0.04 260 / 0.35)',
    shadow: '0 20px 50px oklch(0.05 0.02 260 / 0.7)',
    highlight: 'oklch(0.7 0.05 85 / 0.15)',
    roughness: 0.25
  },
  pearl: {
    id: 'pearl',
    label: 'Pearl',
    cssVar: 'pearl',
    surface: 'oklch(0.95 0.03 85 / 0.78)',
    blur: 8,
    border: 'oklch(0.85 0.04 85 / 0.5)',
    shadow: '0 8px 28px oklch(0.4 0.04 85 / 0.25)',
    highlight: 'oklch(1 0.02 95 / 0.55)',
    roughness: 0.35
  },
  'brushed-metal': {
    id: 'brushed-metal',
    label: 'Brushed Metal',
    cssVar: 'brushed-metal',
    surface: 'linear-gradient(145deg, oklch(0.55 0.02 260), oklch(0.35 0.02 260))',
    blur: 0,
    border: 'oklch(0.7 0.02 260 / 0.55)',
    shadow: '0 10px 30px oklch(0.2 0.02 260 / 0.45), inset 0 1px 0 oklch(1 0 0 / 0.25)',
    highlight: 'oklch(0.85 0.02 95 / 0.35)',
    roughness: 0.7
  },
  matte: {
    id: 'matte',
    label: 'Surface mate',
    cssVar: 'matte',
    surface: 'oklch(0.22 0.02 95 / 0.88)',
    blur: 0,
    border: 'oklch(1 0 0 / 0.08)',
    shadow: '0 6px 20px oklch(0.1 0.02 260 / 0.35)',
    highlight: 'transparent',
    roughness: 0.95
  },
  transparent: {
    id: 'transparent',
    label: 'Transparent',
    cssVar: 'transparent',
    surface: 'transparent',
    blur: 0,
    border: 'oklch(1 0 0 / 0.12)',
    shadow: 'none',
    highlight: 'transparent',
    roughness: 0
  }
};

export function materialStyleVars(materialId) {
  const m = MATERIAL_PRESETS[materialId] || MATERIAL_PRESETS['frosted-glass'];
  return {
    ['--atm-mat-surface']: m.surface,
    ['--atm-mat-blur']: `${m.blur}px`,
    ['--atm-mat-border']: m.border,
    ['--atm-mat-shadow']: m.shadow,
    ['--atm-mat-highlight']: m.highlight,
    ['--atm-mat-rough']: String(m.roughness)
  };
}

export const PLAYER_LAYOUT_META = {
  floating: { label: 'Floating Capsule', material: 'frosted-glass' },
  'liquid-glass': { label: 'Liquid Glass', material: 'crystal-glass' },
  editorial: { label: 'Editorial', material: 'matte' },
  showcase: { label: 'Showcase', material: 'obsidian' },
  vinyl: { label: 'Vinyl', material: 'obsidian' },
  hifi: { label: 'Hi-Fi', material: 'brushed-metal' },
  minimal: { label: 'Minimal', material: 'transparent' },
  vertical: { label: 'Vertical', material: 'smoked-glass' },
  compact: { label: 'Compact', material: 'frosted-glass' }
};
