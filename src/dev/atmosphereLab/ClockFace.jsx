import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { clockTypoFromBox } from './widgetSizing';

function pad2(n) {
  return String(n).padStart(2, '0');
}

/**
 * Horloge IAE-02 — compositions graphiques distinctes (pas seulement des polices).
 * Module Date reste séparé.
 */
export default function ClockFace({
  model = 'monumental',
  fontPx = null,
  fontFamily = null,
  fontWeight = null,
  letterSpacing = null,
  scaleX = null,
  scaleY = null,
  showDate = false,
  showSeconds = false,
  hour12 = false,
  opacity = 1,
  color = null,
  fillBox = true,
  sizingMode = 'auto',
  dateLabel = null
}) {
  const rootRef = useRef(null);
  const [now, setNow] = useState(() => new Date());
  const [boxTypo, setBoxTypo] = useState({ fontPx: 96, scaleX: 0.78, scaleY: 1.2 });
  const [flipKey, setFlipKey] = useState('');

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
  const minuteKey = `${hh}:${mm}`;

  useEffect(() => {
    setFlipKey(minuteKey);
  }, [minuteKey]);

  const isVertical = model === 'vertical' || model === 'vertical-architectural';
  const isRotated = model === 'vertical-rotated';
  const useManual = sizingMode === 'manual' || !fillBox;
  let resolvedFont = useManual && fontPx != null ? fontPx : boxTypo.fontPx;
  let resolvedSx = scaleX != null ? scaleX : useManual ? 0.78 : boxTypo.scaleX;
  let resolvedSy = scaleY != null ? scaleY : useManual ? 1.2 : boxTypo.scaleY;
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

  const styleVars = {
    fontSize: resolvedFont,
    fontFamily: fontFamily || undefined,
    fontWeight: fontWeight || undefined,
    letterSpacing: letterSpacing != null ? `${letterSpacing}em` : undefined,
    ['--atm-clock-sx']: resolvedSx,
    ['--atm-clock-sy']: resolvedSy,
    opacity,
    color: color || undefined
  };

  // Analog Precision
  if (model === 'analog' || model === 'analog-precision') {
    const secAngle = (now.getSeconds() / 60) * 360;
    const minAngle = ((now.getMinutes() + now.getSeconds() / 60) / 60) * 360;
    const hourAngle = (((h % 12) + now.getMinutes() / 60) / 12) * 360;
    return (
      <div
        ref={rootRef}
        className="atm-clock atm-clock-analog"
        data-model="analog-precision"
        data-testid="atm-clock-face"
        style={styleVars}
      >
        <div className="atm-analog-face" aria-label={`${hh}:${mm}`}>
          <span className="atm-analog-tick" aria-hidden />
          <i className="atm-analog-hand atm-analog-hour" style={{ transform: `rotate(${hourAngle}deg)` }} />
          <i className="atm-analog-hand atm-analog-min" style={{ transform: `rotate(${minAngle}deg)` }} />
          {showSeconds ? (
            <i className="atm-analog-hand atm-analog-sec" style={{ transform: `rotate(${secAngle}deg)` }} />
          ) : null}
          <span className="atm-analog-hub" aria-hidden />
        </div>
      </div>
    );
  }

  // Flip Clock
  if (model === 'flip' || model === 'flip-clock') {
    return (
      <div
        ref={rootRef}
        className="atm-clock atm-clock-flip"
        data-model="flip"
        data-testid="atm-clock-face"
        style={styleVars}
      >
        <div className="atm-flip-row" aria-label={`${hh}:${mm}`} key={flipKey}>
          <span className="atm-flip-card">{hh}</span>
          <span className="atm-flip-colon" aria-hidden>
            :
          </span>
          <span className="atm-flip-card">{mm}</span>
          {showSeconds ? (
            <>
              <span className="atm-flip-colon" aria-hidden>
                :
              </span>
              <span className="atm-flip-card atm-flip-ss">{ss}</span>
            </>
          ) : null}
        </div>
      </div>
    );
  }

  const digitalModels = new Set([
    'monumental',
    'apple',
    'editorial',
    'editorial-serif',
    'swiss',
    'swiss-editorial',
    'outline',
    'ultra-condensed',
    'minimal',
    'glass',
    'monochrome',
    'momentum',
    'vertical',
    'vertical-architectural',
    'vertical-rotated'
  ]);
  const resolvedModel = digitalModels.has(model) ? model : 'monumental';

  return (
    <div
      ref={rootRef}
      className="atm-clock"
      data-model={isRotated ? 'vertical-rotated' : resolvedModel}
      data-hour12={hour12 ? '1' : '0'}
      data-fill={fillBox ? '1' : '0'}
      data-sizing={sizingMode}
      data-clip-warn={clipWarn ? '1' : '0'}
      data-testid="atm-clock-face"
      title={clipWarn ? 'Taille manuelle réduite pour tenir dans la boîte' : undefined}
      style={styleVars}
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
