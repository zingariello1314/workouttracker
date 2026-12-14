import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { dateTypoFromBox } from './widgetSizing';

const FORMATS = {
  long: { weekday: 'long', day: 'numeric', month: 'long' },
  short: { day: 'numeric', month: 'long' },
  numeric: { day: '2-digit', month: '2-digit', year: 'numeric' },
  weekday: { weekday: 'long' },
  day: { day: 'numeric' },
  editorial: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
};

/**
 * Date — typographie indépendante de la géométrie (IAE-01).
 * typographyMode: auto (fit box) | manual (fontPx fixe, géométrie libre).
 */
export default function DateFace({
  format = 'long',
  fontPx = null,
  fontFamily = null,
  fontWeight = null,
  letterSpacing = null,
  lineHeight = null,
  typographyMode = 'auto',
  opacity = 1,
  color = null,
  align = 'center',
  uppercase = true,
  fillBox = true,
  wrapMode = 'nowrap',
  customPattern = null
}) {
  const rootRef = useRef(null);
  const [now, setNow] = useState(() => new Date());
  const [autoPx, setAutoPx] = useState(18);
  const manual = typographyMode === 'manual' || fontPx != null;

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useLayoutEffect(() => {
    if (manual || !fillBox) return undefined;
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (!cr) return;
      const { fontPx: px } = dateTypoFromBox(cr.width, cr.height);
      setAutoPx((prev) => (Math.abs(prev - px) < 1 ? prev : px));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fillBox, manual]);

  let label;
  if (customPattern) {
    label = customPattern
      .replace(/\{weekday\}/gi, now.toLocaleDateString('fr-FR', { weekday: 'long' }))
      .replace(/\{day\}/gi, String(now.getDate()))
      .replace(/\{month\}/gi, now.toLocaleDateString('fr-FR', { month: 'long' }))
      .replace(/\{year\}/gi, String(now.getFullYear()));
  } else if (format === 'vertical') {
    label = [
      now.toLocaleDateString('fr-FR', { weekday: 'short' }),
      String(now.getDate()),
      now.toLocaleDateString('fr-FR', { month: 'short' })
    ].join('\n');
  } else {
    const opts = FORMATS[format] || FORMATS.long;
    label = now.toLocaleDateString('fr-FR', opts);
  }
  if (uppercase && format !== 'numeric') label = label.toUpperCase();

  const size = manual && fontPx != null ? fontPx : autoPx;
  // Trois comportements : single | wrap | fixed (taille fixe + retour naturel)
  const mode =
    wrapMode === 'single' || wrapMode === 'nowrap'
      ? 'single'
      : wrapMode === 'fixed'
        ? 'fixed'
        : 'wrap';
  const whiteSpace =
    format === 'vertical' || mode === 'wrap' || mode === 'fixed' ? 'pre-line' : 'nowrap';

  return (
    <div
      ref={rootRef}
      className="atm-date"
      data-format={format}
      data-align={align}
      data-typo={manual ? 'manual' : 'auto'}
      data-wrap={mode}
      data-testid="atm-date-face"
      style={{
        fontSize: size,
        fontFamily: fontFamily || undefined,
        fontWeight: fontWeight || undefined,
        letterSpacing: letterSpacing != null ? `${letterSpacing}em` : undefined,
        lineHeight: lineHeight != null ? String(lineHeight) : mode === 'single' ? '1.1' : '1.25',
        opacity,
        color: color || undefined,
        textAlign: align,
        whiteSpace,
        overflowWrap: mode === 'single' ? 'normal' : 'break-word',
        wordBreak: mode === 'single' ? 'keep-all' : 'normal',
        hyphens: mode === 'single' ? 'none' : 'auto'
      }}
      aria-label={label.replace(/\n/g, ' ')}
    >
      {label}
    </div>
  );
}

export const DATE_FORMAT_OPTIONS = [
  { id: 'long', label: 'Samedi 12 décembre' },
  { id: 'short', label: '12 décembre' },
  { id: 'numeric', label: '12/12/2026' },
  { id: 'weekday', label: 'Samedi' },
  { id: 'day', label: '12' },
  { id: 'editorial', label: 'Éditoriale (jour + année)' },
  { id: 'vertical', label: 'Verticale (jour / date / mois)' }
];

export const DATE_FONT_OPTIONS = [
  { id: 'Instrument Sans, sans-serif', label: 'Instrument Sans' },
  { id: 'Fraunces, serif', label: 'Fraunces' },
  { id: 'IBM Plex Sans, sans-serif', label: 'IBM Plex Sans' },
  { id: 'Space Grotesk, sans-serif', label: 'Space Grotesk' },
  { id: 'Georgia, serif', label: 'Georgia' }
];
