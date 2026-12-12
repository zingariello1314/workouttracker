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
 * Date indépendante de l'horloge — même source temporelle locale.
 */
export default function DateFace({
  format = 'long',
  fontPx = null,
  opacity = 1,
  color = null,
  align = 'center',
  uppercase = true,
  fillBox = true,
  customPattern = null
}) {
  const rootRef = useRef(null);
  const [now, setNow] = useState(() => new Date());
  const [autoPx, setAutoPx] = useState(18);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useLayoutEffect(() => {
    if (!fillBox || fontPx != null) return undefined;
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
  }, [fillBox, fontPx]);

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

  const size = fontPx != null ? fontPx : autoPx;

  return (
    <div
      ref={rootRef}
      className="atm-date"
      data-format={format}
      data-align={align}
      style={{
        fontSize: size,
        opacity,
        color: color || undefined,
        textAlign: align,
        whiteSpace: format === 'vertical' ? 'pre-line' : 'nowrap'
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
  { id: 'editorial', label: 'Éditoriale' },
  { id: 'vertical', label: 'Verticale' }
];
