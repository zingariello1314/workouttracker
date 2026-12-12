import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Cover Flow A1 — historique local de pochettes observées (pas la file Spotify).
 * Hooks toujours appelés dans le même ordre (pas de return avant use*).
 * Scène de profondeur : centre dominant, latéraux orientés, inertie légère.
 */
export default function CoverFlow({ items = [], activeHash = null, onSelect, mode = 'flow' }) {
  const [index, setIndex] = useState(0);
  const [display, setDisplay] = useState(0);
  const n = Array.isArray(items) ? items.length : 0;
  const targetRef = useRef(0);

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
  if (n === 1 || mode === 'solo') {
    const only = items[Math.max(0, Math.min(n - 1, index))] || items[0];
    return (
      <div
        className="atm-coverflow atm-coverflow-solo"
        data-count={String(n)}
        data-mode="solo"
        aria-label="Pochette"
      >
        <div className="atm-coverflow-item is-solo" data-active="1">
          <img src={only.url} alt="" draggable={false} />
        </div>
      </div>
    );
  }

  const safeIndex = ((index % n) + n) % n;
  const center = display;

  return (
    <div
      className="atm-coverflow"
      data-count={String(Math.min(n, 9))}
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
          if (abs > 2.6) return null;
          const z = 40 - abs * 28;
          const scale = Math.max(0.42, 1 - abs * 0.22);
          const rot = offset * -42;
          const x = offset * 118;
          const y = abs * 6;
          return (
            <button
              key={item.hash || item.url || i}
              type="button"
              className="atm-coverflow-item"
              data-active={item.hash && item.hash === activeHash ? '1' : '0'}
              role="option"
              aria-selected={i === safeIndex}
              style={{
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
              <img src={item.url} alt="" draggable={false} />
              <span className="atm-coverflow-reflect" aria-hidden style={{ backgroundImage: `url(${item.url})` }} />
            </button>
          );
        })}
      </div>
      <div className="atm-coverflow-hint" aria-hidden={n < 2}>
        {n > 1 ? `Historique · ${n} · ← →` : null}
      </div>
    </div>
  );
}
