/**
 * Palette calendrier générique (finance / dashboard / légendes non-sport) :
 * blanc (repos) → vert lisible → jaune → orange → rouge foncé.
 * @param {number} u Intensité normalisée dans [0, 1]
 * @returns {string} Couleur CSS `hsl(...)`
 */
const STOPS = [
  { u: 0, h: 0, s: 0, l: 100 },
  { u: 0.08, h: 124, s: 52, l: 88 },
  { u: 0.22, h: 118, s: 58, l: 76 },
  { u: 0.4, h: 100, s: 62, l: 64 },
  { u: 0.58, h: 52, s: 92, l: 54 },
  { u: 0.78, h: 22, s: 96, l: 46 },
  { u: 1, h: 0, s: 82, l: 32 }
];

/**
 * Palette Sport intensité : vert → jaune → orange → rouge (lisible au premier coup d’œil).
 * Plus de cyan / violet / rose sur l’échelle d’intensité.
 */
const SPORT_SCOREBOOK_STOPS = [
  { u: 0, L: 0.88, C: 0.13, H: 145 },
  { u: 0.16, L: 0.8, C: 0.16, H: 138 },
  { u: 0.32, L: 0.83, C: 0.17, H: 112 },
  { u: 0.48, L: 0.85, C: 0.18, H: 95 },
  { u: 0.64, L: 0.76, C: 0.18, H: 62 },
  { u: 0.8, L: 0.64, C: 0.2, H: 42 },
  { u: 1, L: 0.48, C: 0.21, H: 25 }
];

/** Jour avec données (Garmin / pas / kcal…) mais sans séance enregistrée. */
export const CALENDAR_SPORT_DATA_ONLY_COLOR = 'oklch(0.82 0.09 230)';

function lerp(a, b, w) {
  return a + (b - a) * w;
}

function sampleStops(stops, t, pick) {
  const u = Math.max(0, Math.min(1, Number(t) || 0));
  let i = 0;
  while (i < stops.length - 1 && u > stops[i + 1].u) {
    i += 1;
  }
  const a = stops[i];
  const b = stops[i + 1] || a;
  const span = b.u - a.u || 1;
  const w = Math.max(0, Math.min(1, (u - a.u) / span));
  return pick(a, b, w);
}

export function calendarHeatmapCompositeBackground(u) {
  return sampleStops(STOPS, u, (a, b, w) => {
    const h = lerp(a.h, b.h, w);
    const s = lerp(a.s, b.s, w);
    const lt = lerp(a.l, b.l, w);
    return `hsl(${Math.round(h)},${Math.round(s)}%,${Math.round(lt)}%)`;
  });
}

/** Fond des cases Sport (calendrier heatmap) — intensité verte → rouge. */
export function calendarSportScorebookBackground(u) {
  return sampleStops(SPORT_SCOREBOOK_STOPS, u, (a, b, w) => {
    const L = lerp(a.L, b.L, w);
    const C = lerp(a.C, b.C, w);
    const H = lerp(a.H, b.H, w);
    return `oklch(${L.toFixed(3)} ${C.toFixed(3)} ${H.toFixed(1)})`;
  });
}

/**
 * Numéro de jour lisible sur la teinte scorebook.
 * Vert / jaune clairs → encre sombre ; rouge foncé aussi sombre (contraste forcé côté UI).
 */
export function calendarSportScorebookUsesDarkNumber(u) {
  const t = Math.max(0, Math.min(1, Number(u) || 0));
  return t < 0.82;
}
