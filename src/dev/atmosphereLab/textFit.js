/**
 * Text Fit Engine A2C — mesure typographique bornée (pas de coupe silencieuse).
 * Dichotomie de font-size dans [minPx, maxPx] pour tenir dans (maxW, maxH).
 */

const measureCache = new Map();
const CACHE_MAX = 200;

function cacheKey(parts) {
  return parts.join('|');
}

export function createMeasureNode() {
  if (typeof document === 'undefined') return null;
  let el = document.getElementById('atm-text-measure');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'atm-text-measure';
  el.setAttribute('aria-hidden', 'true');
  Object.assign(el.style, {
    position: 'absolute',
    left: '-99999px',
    top: '0',
    visibility: 'hidden',
    pointerEvents: 'none',
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
    wordBreak: 'break-word',
    zIndex: '-1'
  });
  document.body.appendChild(el);
  return el;
}

/**
 * @returns {{ fontPx: number, lines: number, fits: boolean, truncatedSecondary: boolean }}
 */
export function fitTextToBox(text, {
  maxW,
  maxH,
  fontFamily = 'Instrument Sans, system-ui, sans-serif',
  fontWeight = 600,
  lineHeight = 1.25,
  minPx = 14,
  maxPx = 48,
  padding = 8
} = {}) {
  if (!text || maxW <= 0 || maxH <= 0) {
    return { fontPx: minPx, lines: 0, fits: true, truncatedSecondary: false };
  }
  const key = cacheKey([
    text,
    Math.round(maxW),
    Math.round(maxH),
    fontFamily,
    fontWeight,
    lineHeight,
    minPx,
    maxPx
  ]);
  if (measureCache.has(key)) return measureCache.get(key);

  const el = createMeasureNode();
  if (!el) {
    return { fontPx: Math.min(maxPx, 28), lines: 1, fits: true, truncatedSecondary: false };
  }

  const boxW = Math.max(20, maxW - padding * 2);
  const boxH = Math.max(20, maxH - padding * 2);
  el.style.width = `${boxW}px`;
  el.style.fontFamily = fontFamily;
  el.style.fontWeight = String(fontWeight);
  el.style.lineHeight = String(lineHeight);

  let lo = minPx;
  let hi = maxPx;
  let best = minPx;
  let bestLines = 1;

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    el.style.fontSize = `${mid}px`;
    el.textContent = text;
    const h = el.scrollHeight;
    const fits = h <= boxH + 1;
    if (fits) {
      best = mid;
      bestLines = Math.max(1, Math.round(h / (mid * lineHeight)));
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  el.style.fontSize = `${best}px`;
  el.textContent = text;
  const finalH = el.scrollHeight;
  const result = {
    fontPx: best,
    lines: Math.max(1, Math.round(finalH / (best * lineHeight))),
    fits: finalH <= boxH + 2,
    truncatedSecondary: false
  };

  if (measureCache.size >= CACHE_MAX) {
    const first = measureCache.keys().next().value;
    measureCache.delete(first);
  }
  measureCache.set(key, result);
  return result;
}

export function clearTextFitCache() {
  measureCache.clear();
}

/**
 * Politique de priorité : phrase active d'abord, secondaires ensuite.
 */
export function resolveLyricsFitPolicy({
  activeText,
  secondaryTexts = [],
  boxW,
  boxH,
  mode = 'auto', // fixed | auto | max | flow
  fixedPx = 28,
  minPx = 14,
  maxPx = 52,
  fontFamily,
  fontWeight
}) {
  if (mode === 'fixed') {
    return {
      activePx: fixedPx,
      showSecondary: secondaryTexts.length > 0,
      secondaryPx: Math.max(12, Math.round(fixedPx * 0.55)),
      warnTight: false
    };
  }
  const maxUse = mode === 'max' ? maxPx : mode === 'flow' ? Math.min(maxPx, 36) : maxPx;
  const fit = fitTextToBox(activeText || ' ', {
    maxW: boxW,
    maxH: boxH * (secondaryTexts.length ? 0.7 : 0.95),
    minPx,
    maxPx: maxUse,
    fontFamily,
    fontWeight
  });
  let showSecondary = secondaryTexts.length > 0 && fit.fits && fit.fontPx >= minPx + 2;
  if (!fit.fits) showSecondary = false;
  return {
    activePx: fit.fontPx,
    showSecondary,
    secondaryPx: Math.max(11, Math.round(fit.fontPx * 0.52)),
    warnTight: !fit.fits,
    fit
  };
}
