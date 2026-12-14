import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motionPresence, subscribeAtmosphereMotion } from './motion/atmosphereMotion';

const FALLBACK_COVER = '/wallpaper-bank/thumbs/w264.webp';

/**
 * Cover Flow IAE-02 — galerie immersive (historique local, pas file Spotify).
 * Modes : flow | gallery | stack | floating | editorial | solo | history
 */
export default function CoverFlow({
  items = [],
  activeHash = null,
  onSelect,
  mode = 'flow',
  fitMode = 'cover',
  motionProfile = 'balanced'
}) {
  const fit = fitMode === 'contain' ? 'contain' : 'cover';
  const rootRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [display, setDisplay] = useState(0);
  const [box, setBox] = useState({ w: 320, h: 180 });
  const [broken, setBroken] = useState(() => new Set());
  const n = Array.isArray(items) ? items.length : 0;
  const targetRef = useRef(0);
  const velocityRef = useRef(0);
  const [presence, setPresence] = useState(1);
  useEffect(() => subscribeAtmosphereMotion((s) => setPresence(motionPresence(s))), []);
  const lerp =
    motionProfile === 'economy' ? 0.32 : motionProfile === 'quality' ? 0.12 : 0.16;
  const idleStop = motionProfile !== 'quality' || presence < 0.35;
  const presentation = ['gallery', 'stack', 'floating', 'editorial'].includes(mode)
    ? mode
    : mode === 'history'
      ? 'flow'
      : mode === 'solo'
        ? 'solo'
        : 'flow';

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
    let running = true;
    const tick = () => {
      if (!running) return;
      const t = targetRef.current;
      setDisplay((d) => {
        let next = d + (t - d) * lerp;
        // Inertie légère
        velocityRef.current = (next - d) * 0.85;
        next += velocityRef.current * 0.15;
        if (Math.abs(t - next) < 0.002) {
          if (idleStop) {
            running = false;
            return t;
          }
          return t;
        }
        return next;
      });
      if (running) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
    };
  }, [n, lerp, idleStop, index]);

  const move = useCallback(
    (delta) => {
      if (n === 0) return;
      setIndex((i) => {
        const next = i + delta;
        targetRef.current = next;
        velocityRef.current = delta * 0.35;
        return next;
      });
    },
    [n]
  );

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
    Math.min(presentation === 'editorial' ? 280 : 220, Math.floor(Math.min(box.w * 0.42, box.h * 0.78)))
  );
  const sideStep =
    presentation === 'gallery'
      ? Math.max(coverPx * 1.05, Math.floor(box.w / Math.min(n, 5)))
      : Math.max(56, Math.floor(coverPx * (presentation === 'floating' ? 0.55 : 0.72)));
  const sideCount =
    presentation === 'stack' ? 2 : box.w < 220 ? 1 : box.w < 360 ? 2 : presentation === 'gallery' ? 4 : 3;

  const safeIndex = ((index % n) + n) % n;
  const center = display;
  const active = items[safeIndex] || items[0];

  const navProps = {
    tabIndex: 0,
    role: 'listbox',
    'aria-label': 'Historique local de pochettes',
    onKeyDown: (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        move(-1);
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        move(1);
      }
    },
    onWheel: (e) => {
      if (Math.abs(e.deltaY) < 8 && Math.abs(e.deltaX) < 8) return;
      e.preventDefault();
      move(e.deltaY > 0 || e.deltaX > 0 ? 1 : -1);
    }
  };

  if (presentation === 'solo' || (n === 1 && presentation !== 'flow' && presentation !== 'gallery')) {
    return (
      <div
        ref={rootRef}
        className="atm-coverflow atm-coverflow-solo"
        data-count={String(n)}
        data-mode="solo"
        data-fit={fit}
        style={{ '--atm-cover-size': `${coverPx}px`, '--atm-cover-fit': fit }}
      >
        <div
          className="atm-coverflow-item is-solo"
          data-active="1"
          style={{ width: coverPx, height: coverPx, transform: 'rotateY(-14deg)' }}
        >
          <img src={srcOf(active, 0)} alt="" draggable={false} onError={() => markBroken(active, 0)} />
          <span className="atm-coverflow-reflect" aria-hidden style={{ backgroundImage: `url(${srcOf(active, 0)})` }} />
        </div>
        <div className="atm-coverflow-meta" data-testid="coverflow-meta">
          <strong>{active.title || 'Sans titre'}</strong>
          {active.artist ? <span>{active.artist}</span> : null}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className="atm-coverflow"
      data-count={String(Math.min(n, 12))}
      data-side={String(sideCount)}
      data-perspective={presentation === 'floating' ? '1600' : '1200'}
      data-fit={fit}
      data-mode={presentation}
      style={{ '--atm-cover-size': `${coverPx}px`, '--atm-cover-fit': fit }}
      {...navProps}
    >
      <div className={`atm-coverflow-stage atm-coverflow-stage-${presentation}`}>
        {items.map((item, i) => {
          const offset = i - center;
          const abs = Math.abs(offset);
          if (presentation !== 'gallery' && abs > sideCount + 0.6) return null;
          if (presentation === 'gallery' && abs > sideCount + 0.2) return null;

          let transform;
          let opacity = Math.max(0.22, 1 - abs * 0.28);
          let zIndex = Math.round(100 - abs * 10);

          if (presentation === 'stack') {
            const stackY = abs * 10;
            const stackScale = Math.max(0.82, 1 - abs * 0.06);
            transform = `translate3d(${offset * 8}px, ${stackY}px, ${-abs * 20}px) rotateZ(${offset * 3}deg) scale(${stackScale})`;
            opacity = Math.max(0.35, 1 - abs * 0.2);
          } else if (presentation === 'floating') {
            const y = Math.sin(offset * 0.9) * 18 + abs * 6;
            const rot = offset * -28;
            const scale = Math.max(0.48, 1 - abs * 0.18);
            transform = `translate3d(${offset * sideStep}px, ${y}px, ${40 - abs * 30}px) rotateY(${rot}deg) scale(${scale})`;
          } else if (presentation === 'editorial') {
            const x = offset * (coverPx * 0.92);
            transform = `translate3d(${x}px, 0, 0) scale(${abs < 0.5 ? 1 : 0.88})`;
            opacity = abs < 0.5 ? 1 : 0.45;
            zIndex = abs < 0.5 ? 120 : 40;
          } else if (presentation === 'gallery') {
            transform = `translate3d(${offset * sideStep}px, 0, 0) scale(${abs < 0.4 ? 1 : 0.92})`;
            opacity = abs < 0.4 ? 1 : 0.55;
          } else {
            const z = 40 - abs * 28;
            const scale = Math.max(0.42, 1 - abs * 0.22);
            const rot = n === 1 ? -18 : offset * -38;
            const x = offset * sideStep;
            const y = abs * Math.max(4, coverPx * 0.03);
            transform = `translate3d(${x}px, ${y}px, ${z}px) rotateY(${rot}deg) scale(${scale})`;
          }

          return (
            <button
              key={item.hash || item.url || i}
              type="button"
              className="atm-coverflow-item"
              data-active={item.hash && item.hash === activeHash ? '1' : '0'}
              data-fallback={isFallback(item, i) ? '1' : '0'}
              role="option"
              aria-selected={i === safeIndex}
              style={{
                width: coverPx,
                height: coverPx,
                transform,
                zIndex,
                opacity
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
              <span
                className="atm-coverflow-reflect"
                aria-hidden
                style={{ backgroundImage: `url(${srcOf(item, i)})` }}
              />
            </button>
          );
        })}
      </div>
      <div className="atm-coverflow-meta" data-testid="coverflow-meta">
        <strong>{active?.title || 'Sans titre'}</strong>
        {active?.artist ? <span>{active.artist}</span> : null}
        <small className="atm-coverflow-provenance">Historique local · pas une file Spotify</small>
      </div>
      <div className="atm-coverflow-hint" aria-hidden={n < 2}>
        {n > 1 ? `${presentation} · ${n} · ← →` : null}
      </div>
    </div>
  );
}
