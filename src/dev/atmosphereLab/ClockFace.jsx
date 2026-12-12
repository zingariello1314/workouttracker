import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { clockTypoFromBox } from './widgetSizing';

function pad2(n) {
  return String(n).padStart(2, '0');
}

/**
 * Horloge isolée — tick 1 Hz local.
 * La date n'est plus embarquée (widget `date` séparé).
 * fillBox: typo dérivée des dimensions réelles du calque (pas un scale CSS universel).
 */
export default function ClockFace({
  model = 'monumental',
  fontPx = null,
  scaleX = null,
  scaleY = null,
  showDate = false,
  showSeconds = false,
  hour12 = false,
  opacity = 1,
  color = null,
  fillBox = true,
  sizingMode = 'auto', // auto | free | preserve | manual
  dateLabel = null
}) {
  const rootRef = useRef(null);
  const [now, setNow] = useState(() => new Date());
  const [boxTypo, setBoxTypo] = useState({ fontPx: 96, scaleX: 0.78, scaleY: 1.2 });

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useLayoutEffect(() => {
    if (!fillBox) return undefined;
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (!cr || cr.width < 4 || cr.height < 4) return;
      const next = clockTypoFromBox(cr.width, cr.height, {
        model,
        preserveRatio: sizingMode === 'preserve'
      });
      setBoxTypo((prev) =>
        Math.abs(prev.fontPx - next.fontPx) < 1 &&
        Math.abs(prev.scaleX - next.scaleX) < 0.02 &&
        Math.abs(prev.scaleY - next.scaleY) < 0.02
          ? prev
          : next
      );
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fillBox, sizingMode, model]);

  let h = now.getHours();
  const suffix = hour12 ? (h >= 12 ? 'PM' : 'AM') : '';
  if (hour12) {
    h = h % 12;
    if (h === 0) h = 12;
  }
  const hh = pad2(h);
  const mm = pad2(now.getMinutes());
  const ss = pad2(now.getSeconds());

  const isVertical = model === 'vertical';
  const isRotated = model === 'vertical-rotated';
  const useManual = sizingMode === 'manual' || !fillBox;
  let resolvedFont = useManual && fontPx != null ? fontPx : boxTypo.fontPx;
  let resolvedSx = scaleX != null ? scaleX : useManual ? 0.78 : boxTypo.scaleX;
  let resolvedSy = scaleY != null ? scaleY : useManual ? 1.2 : boxTypo.scaleY;
  // Mode manuel : si la boîte est trop petite, adapter (pas de rognage silencieux SIZE-06)
  let clipWarn = false;
  if (useManual && fillBox && boxTypo.fontPx > 0 && fontPx != null) {
    const maxFit = boxTypo.fontPx;
    if (fontPx > maxFit * 1.08) {
      resolvedFont = maxFit;
      resolvedSx = boxTypo.scaleX;
      resolvedSy = boxTypo.scaleY;
      clipWarn = true;
    }
  }

  return (
    <div
      ref={rootRef}
      className="atm-clock"
      data-model={isRotated ? 'vertical-rotated' : model}
      data-hour12={hour12 ? '1' : '0'}
      data-fill={fillBox ? '1' : '0'}
      data-sizing={sizingMode}
      data-clip-warn={clipWarn ? '1' : '0'}
      title={clipWarn ? 'Taille manuelle réduite pour tenir dans la boîte' : undefined}
      style={{
        fontSize: resolvedFont,
        ['--atm-clock-sx']: resolvedSx,
        ['--atm-clock-sy']: resolvedSy,
        opacity,
        color: color || undefined
      }}
    >
      {isVertical ? (
        <div className="atm-clock-stack" aria-label={`${hh} ${mm}`}>
          <span className="atm-clock-hh tabular">{hh}</span>
          <span className="atm-clock-sep" aria-hidden>
            ·
          </span>
          <span className="atm-clock-mm tabular">{mm}</span>
          {showSeconds ? <span className="atm-clock-ss tabular">{ss}</span> : null}
          {hour12 ? <span className="atm-clock-ampm">{suffix}</span> : null}
          {showDate && dateLabel ? (
            <div className="atm-clock-date atm-clock-date-stack">{dateLabel}</div>
          ) : null}
        </div>
      ) : (
        <>
          <div className="atm-clock-time" aria-label={`${hh}:${mm}${showSeconds ? `:${ss}` : ''}`}>
            <span className="atm-clock-hh tabular">{hh}</span>
            <span className="atm-clock-colon" aria-hidden>
              :
            </span>
            <span className="atm-clock-mm tabular">{mm}</span>
            {showSeconds ? (
              <>
                <span className="atm-clock-colon" aria-hidden>
                  :
                </span>
                <span className="atm-clock-ss tabular">{ss}</span>
              </>
            ) : null}
            {hour12 ? <span className="atm-clock-ampm">{suffix}</span> : null}
          </div>
          {showDate && dateLabel ? <div className="atm-clock-date">{dateLabel}</div> : null}
        </>
      )}
    </div>
  );
}
