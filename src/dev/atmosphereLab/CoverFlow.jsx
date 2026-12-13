import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

const FALLBACK_COVER = '/wallpaper-bank/thumbs/w264.webp';

/**
 * Cover Flow — historique local de pochettes observées (pas la file Spotify).
 * R019 : taille centrale / latéraux proportionnels au cadre (pas une file Spotify).
 */
export default function CoverFlow({ items = [], activeHash = null, onSelect, mode = 'flow', fitMode = 'cover' }) {
  const fit = fitMode === 'contain' ? 'contain' : 'cover';
  const rootRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [display, setDisplay] = useState(0);
  const [box, setBox] = useState({ w: 320, h: 180 });
  const [broken, setBroken] = useState(() => new Set());
  const n = Array.isArray(items) ? items.length : 0;
  const targetRef = useRef(0);

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (!cr) return;
      setBox((p) =>
        Math.abs(p.w - cr.width) < 4 && Math.abs(p.h - cr.height) < 4
          ? p
          : { w: cr.width, h: cr.height }
      );
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (n === 0) {
      setIndex(0);
      setDisplay(0);
      targetRef.current = 0;
      return;
    }
    setIndex((i) => {
      const next = ((i % n) + n) % n;
      targetRef.current = next;
      return next;
    });
  }, [n]);

  useEffect(() => {
    if (n === 0) return undefined;
    let raf = 0;
    const tick = () => {
      const t = targetRef.current;
      setDisplay((d) => {
        const delta = t - d;
        if (Math.abs(delta) < 0.002) return t;
        return d + delta * 0.18;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [n]);

  const move = useCallback(
    (delta) => {
      if (n === 0) return;
      setIndex((i) => {
        const next = i + delta;
        targetRef.current = next;
        return next;
      });
    },
    [n]
  );

  // Sync index when active track changes
  useEffect(() => {
    if (!activeHash || n === 0) return;
    const found = items.findIndex((x) => x.hash === activeHash);
    if (found >= 0) {
      setIndex(found);
      targetRef.current = found;
    }
  }, [activeHash, items, n]);

  if (n === 0) return null;

  const coverKey = (item, i) => item?.hash || item?.url || String(i);
  const isFallback = (item, i) =>
    Boolean(item?.fallback) || !item?.url || broken.has(coverKey(item, i));
  const srcOf = (item, i) => (isFallback(item, i) ? FALLBACK_COVER : item.url);
  const markBroken = (item, i) => {
    const key = coverKey(item, i);
    setBroken((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  };

  const coverPx = Math.max(
    72,
    Math.min(220, Math.floor(Math.min(box.w * 0.42, box.h * 0.78)))
  );
  const sideStep = Math.max(56, Math.floor(coverPx * 0.72));
  const sideCount = box.w < 220 ? 1 : box.w < 360 ? 2 : 3;

  if (mode === 'solo' || (n === 1 && mode !== 'flow' && mode !== 'history')) {
    const only = items[Math.max(0, Math.min(n - 1, index))] || items[0];
    return (
      <div
        ref={rootRef}
        className="atm-coverflow atm-coverflow-solo"
        data-count={String(n)}
        data-mode="solo"
        data-fit={fit}
        data-perspective="1200"
        style={{ '--atm-cover-size': `${coverPx}px`, '--atm-cover-fit': fit }}
        aria-label="Pochette"
      >
        <div
          className="atm-coverflow-item is-solo"
          data-active="1"
          data-fallback={isFallback(only, 0) ? '1' : '0'}
          style={{ width: coverPx, height: coverPx, transform: 'rotateY(-18deg)' }}
        >
          <img
            src={srcOf(only, 0)}
            alt=""
            draggable={false}
            data-fallback={isFallback(only, 0) ? '1' : '0'}
            onError={() => markBroken(only, 0)}
          />
        </div>
        <div className="atm-coverflow-meta" data-testid="coverflow-meta">
          <strong>{only.title || 'Sans titre'}</strong>
          {only.artist ? <span>{only.artist}</span> : null}
        </div>
      </div>
    );
  }

  const safeIndex = ((index % n) + n) % n;
  const center = display;

  return (
    <div
      ref={rootRef}
      className="atm-coverflow"
      data-count={String(Math.min(n, 9))}
      data-side={String(sideCount)}
      data-perspective="1200"
      data-fit={fit}
      data-mode={mode === 'history' ? 'history' : 'flow'}
      style={{ '--atm-cover-size': `${coverPx}px`, '--atm-cover-fit': fit }}
      tabIndex={0}
      role="listbox"
      aria-label="Historique local de pochettes"
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          move(-1);
        }
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          move(1);
        }
      }}
      onWheel={(e) => {
        if (Math.abs(e.deltaY) < 8 && Math.abs(e.deltaX) < 8) return;
        e.preventDefault();
        move(e.deltaY > 0 || e.deltaX > 0 ? 1 : -1);
      }}
    >
      <div className="atm-coverflow-stage">
        {items.map((item, i) => {
          const offset = i - center;
          const abs = Math.abs(offset);
          if (abs > sideCount + 0.6) return null;
          const z = 40 - abs * 28;
          const scale = Math.max(0.42, 1 - abs * 0.22);
          const rot = n === 1 ? -18 : offset * -38;
          const x = offset * sideStep;
          const y = abs * Math.max(4, coverPx * 0.03);
          return (
            <button
              key={item.hash || item.url || i}
              type="button"
              className="atm-coverflow-item"
              data-active={item.hash && item.hash === activeHash ? '1' : '0'}
              data-fallback={isFallback(item, i) ? '1' : '0'}
              data-rot={rot.toFixed(1)}
              role="option"
              aria-selected={i === safeIndex}
              style={{
                width: coverPx,
                height: coverPx,
                transform: `translate3d(${x}px, ${y}px, ${z}px) rotateY(${rot}deg) scale(${scale})`,
                zIndex: Math.round(100 - abs * 10),
                opacity: Math.max(0.25, 1 - abs * 0.28)
              }}
              onClick={() => {
                setIndex(i);
                targetRef.current = i;
                onSelect?.(item);
              }}
              title={item.title || 'Pochette (historique local)'}
            >
              <img
                src={srcOf(item, i)}
                alt=""
                draggable={false}
                data-fallback={isFallback(item, i) ? '1' : '0'}
                onError={() => markBroken(item, i)}
              />
              <span className="atm-coverflow-reflect" aria-hidden style={{ backgroundImage: `url(${srcOf(item, i)})` }} />
            </button>
          );
        })}
      </div>
      <div className="atm-coverflow-meta" data-testid="coverflow-meta">
        <strong>{(items[safeIndex] || items[0])?.title || 'Sans titre'}</strong>
        {(items[safeIndex] || items[0])?.artist ? <span>{(items[safeIndex] || items[0]).artist}</span> : null}
      </div>
      <div className="atm-coverflow-hint" aria-hidden={n < 2}>
        {n > 1 ? `Historique · ${n} · ← →` : null}
      </div>
    </div>
  );
}
