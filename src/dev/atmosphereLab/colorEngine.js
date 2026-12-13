/** Color Engine A1 — multi-couleurs OKLCH depuis image (pochette / fond). */

function rgbToOklchApprox(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 40;
  let c = 0.06;
  if (d > 0.02) {
    c = Math.min(0.22, 0.04 + d * 0.34);
    switch (max) {
      case rn:
        h = ((gn - bn) / d) * 60;
        break;
      case gn:
        h = 120 + ((bn - rn) / d) * 60;
        break;
      default:
        h = 240 + ((rn - gn) / d) * 60;
    }
    if (h < 0) h += 360;
  }
  const L = Math.min(0.86, Math.max(0.22, 0.28 + l * 0.52));
  return { l: L, c, h: Math.round(h), css: `oklch(${L.toFixed(3)} ${c.toFixed(3)} ${Math.round(h)})`, r, g, b };
}

function contrastText(bgL) {
  return bgL > 0.55 ? 'oklch(0.22 0.02 40)' : 'oklch(0.96 0.015 95)';
}

function hueDist(a, b) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

/**
 * @param {string|null} url
 * @param {{ signal?: AbortSignal, mode?: 'adaptive'|'manual'|'mono', manualAccent?: string }} opts
 */
export async function extractPaletteFromUrl(url, { signal, mode = 'adaptive', manualAccent } = {}) {
  if (mode === 'manual' && manualAccent) {
    return {
      ...defaultPalette(),
      accent: manualAccent,
      luminous: manualAccent,
      mode: 'manual'
    };
  }

  return new Promise((resolve) => {
    if (!url) {
      resolve(defaultPalette());
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (signal?.aborted) return;
      try {
        const canvas = document.createElement('canvas');
        const size = 64;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        const buckets = new Map();
        let total = 0;
        for (let i = 0; i < data.length; i += 12) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 200) continue;
          const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          // Garder les saturés sombres (bleu électrique) et clairs (doré)
          if (lum < 8 || lum > 250) continue;
          const key = `${r >> 4},${g >> 4},${b >> 4}`;
          const prev = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0, sat: 0 };
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          prev.n += 1;
          prev.r += r;
          prev.g += g;
          prev.b += b;
          prev.sat += sat;
          buckets.set(key, prev);
          total += 1;
        }
        const ranked = [...buckets.values()]
          .map((b) => {
            const r = Math.round(b.r / b.n);
            const g = Math.round(b.g / b.n);
            const bl = Math.round(b.b / b.n);
            const sat = b.sat / b.n;
            const share = b.n / Math.max(1, total);
            return {
              n: b.n,
              r,
              g,
              b: bl,
              sat,
              share,
              score: b.n * (1 + sat / 55) * (0.65 + share)
            };
          })
          .sort((a, b) => b.score - a.score);

        if (!ranked.length) {
          resolve(defaultPalette());
          return;
        }

        // Sélection multi-rôles : dominant surface, accent saturé distinct, secondaire contraste
        const dominant = ranked[0];
        const domOk = rgbToOklchApprox(dominant.r, dominant.g, dominant.b);

        let accent = ranked.find((c) => {
          const ok = rgbToOklchApprox(c.r, c.g, c.b);
          return c.sat > 40 && hueDist(ok.h, domOk.h) > 35;
        });
        if (!accent) {
          accent = ranked.find((c) => c.sat > 36) || dominant;
        }
        const accOk = rgbToOklchApprox(accent.r, accent.g, accent.b);

        let secondary =
          ranked.find((c) => {
            const ok = rgbToOklchApprox(c.r, c.g, c.b);
            return hueDist(ok.h, accOk.h) > 40 && hueDist(ok.h, domOk.h) > 25;
          }) || ranked[1] || dominant;
        const secOk = rgbToOklchApprox(secondary.r, secondary.g, secondary.b);

        if (mode === 'mono') {
          resolve({
            dominant: domOk.css,
            secondary: domOk.css,
            accent: `oklch(${Math.min(0.9, domOk.l + 0.2).toFixed(3)} ${(domOk.c * 0.35).toFixed(3)} ${domOk.h})`,
            luminous: `oklch(${Math.min(0.92, domOk.l + 0.28).toFixed(3)} ${(domOk.c * 0.25).toFixed(3)} ${domOk.h})`,
            text: contrastText(domOk.l),
            textMuted: `oklch(${domOk.l > 0.55 ? 0.35 : 0.78} 0.02 ${domOk.h})`,
            surface: `oklch(${Math.max(0.1, domOk.l * 0.3).toFixed(3)} ${(domOk.c * 0.25).toFixed(3)} ${domOk.h} / 0.5)`,
            roles: { dominantShare: dominant.share, accentHue: domOk.h },
            mode: 'mono'
          });
          return;
        }

        const surfaceL = Math.max(0.1, Math.min(0.28, domOk.l * 0.38));
        const base = {
          dominant: domOk.css,
          secondary: secOk.css,
          accent: accOk.css,
          luminous: `oklch(${Math.min(0.9, accOk.l + 0.16).toFixed(3)} ${(accOk.c * 0.9).toFixed(3)} ${accOk.h})`,
          text: contrastText(domOk.l),
          textMuted: `oklch(${domOk.l > 0.55 ? 0.35 : 0.78} 0.03 ${domOk.h})`,
          surface: `oklch(${surfaceL.toFixed(3)} ${(domOk.c * 0.45).toFixed(3)} ${domOk.h} / 0.55)`,
          roles: {
            dominantShare: Number(dominant.share.toFixed(3)),
            accentHue: accOk.h,
            secondaryHue: secOk.h,
            hueSeparation: hueDist(accOk.h, secOk.h)
          },
          mode: 'from-image'
        };
        resolve(enrichLyricsTokens(base, { dominant: domOk, accent: accOk, secondary: secOk }));
      } catch {
        resolve(defaultPalette());
      }
    };
    img.onerror = () => resolve(defaultPalette());
    img.src = url;
  });
}

/** Tokens paroles distincts (surface / active / prev / next / highlight / shadow) — hors couleurs Sport. */
export function enrichLyricsTokens(palette, oklchParts = {}) {
  const acc = oklchParts.accent || { l: 0.78, c: 0.12, h: 85 };
  const dom = oklchParts.dominant || { l: 0.22, c: 0.04, h: 250 };
  const sec = oklchParts.secondary || { l: 0.35, c: 0.06, h: 40 };
  const active = palette.luminous || palette.accent;
  const previous = `oklch(${Math.max(0.45, Math.min(0.72, acc.l - 0.12)).toFixed(3)} ${(acc.c * 0.45).toFixed(3)} ${acc.h})`;
  const next = `oklch(${Math.max(0.4, Math.min(0.7, sec.l + 0.08)).toFixed(3)} ${(sec.c * 0.4).toFixed(3)} ${sec.h})`;
  const highlight = `oklch(${Math.min(0.92, acc.l + 0.08).toFixed(3)} ${(acc.c * 1.05).toFixed(3)} ${acc.h} / 0.35)`;
  const shadow = `oklch(${Math.max(0.08, dom.l * 0.35).toFixed(3)} ${(dom.c * 0.2).toFixed(3)} ${dom.h} / 0.55)`;
  return {
    ...palette,
    lyricsActive: active,
    lyricsPrevious: previous,
    lyricsNext: next,
    lyricsHighlight: highlight,
    lyricsShadow: shadow
  };
}

export function defaultPalette() {
  return enrichLyricsTokens({
    dominant: 'oklch(0.22 0.04 250)',
    secondary: 'oklch(0.35 0.06 40)',
    accent: 'oklch(0.78 0.12 85)',
    luminous: 'oklch(0.86 0.1 85)',
    text: 'oklch(0.96 0.015 95)',
    textMuted: 'oklch(0.78 0.03 95)',
    surface: 'oklch(0.18 0.03 280 / 0.5)',
    roles: null,
    mode: 'default'
  });
}

export function lerpPalette(a, b, t) {
  return t < 0.5 ? a : b;
}
