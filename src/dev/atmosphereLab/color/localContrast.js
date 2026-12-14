/**
 * IAE-FINAL — contraste local borné (pas de readback GPU frame-à-frame).
 * Stratégie : cache par zone + fond déclaré scène / matériau ; hystérésis.
 */

const cache = new Map();
const HYSTERESIS = 0.08;

function classifyLuminance(l) {
  if (l >= 0.62) return 'light';
  if (l <= 0.38) return 'dark';
  return 'mid';
}

/**
 * Estime un fond local à partir des données disponibles (pas d’échantillonnage GPU).
 * @returns {'light'|'dark'|'mid'|'unknown'}
 */
export function estimateLocalBg({
  widgetId,
  sceneBgKind = null,
  sceneBgLuminance = null,
  materialId = null,
  edgeIntensity = 0
} = {}) {
  const key = `${widgetId || 'w'}|${sceneBgKind}|${materialId}|${Math.round((edgeIntensity || 0) * 10)}`;
  const prev = cache.get(key);

  let lum = 0.22;
  if (typeof sceneBgLuminance === 'number' && Number.isFinite(sceneBgLuminance)) {
    lum = sceneBgLuminance;
  } else if (sceneBgKind === 'light' || sceneBgKind === 'bright') {
    lum = 0.78;
  } else if (sceneBgKind === 'video' || sceneBgKind === 'unknown') {
    /* Vidéo / non échantillonnable : protection honnête sans inventer */
    return prev?.label || 'unknown';
  } else if (materialId === 'crystal-glass' || materialId === 'frosted-glass' || materialId === 'pearl') {
    lum = 0.55;
  } else if (materialId === 'obsidian' || materialId === 'smoked-glass' || materialId === 'matte') {
    lum = 0.18;
  }

  /* Halo Edge fort → fond perçu un peu plus clair en périphérie */
  lum = Math.min(0.95, lum + (edgeIntensity || 0) * 0.12);

  let label = classifyLuminance(lum);
  if (prev && prev.label !== label) {
    if (Math.abs(lum - prev.lum) < HYSTERESIS) label = prev.label;
  }
  cache.set(key, { lum, label, t: Date.now() });
  if (cache.size > 64) {
    const oldest = [...cache.entries()].sort((a, b) => a[1].t - b[1].t)[0];
    if (oldest) cache.delete(oldest[0]);
  }
  return label;
}

export function clearLocalContrastCache() {
  cache.clear();
}
