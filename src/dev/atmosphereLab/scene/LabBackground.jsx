/**
 * Fond de scène Lab (image / vidéo / cover / animé).
 * Extrait de AtmosphereLabRoot.jsx (R026 MOD-01) — rendu pur.
 * R034 : détection LFS / média non décodable, fallback honnête, sans écraser les fichiers.
 */

import React, { useEffect, useState } from 'react';
import AnimatedBackground from '../../../components/ui/AnimatedBackground';

const FALLBACK_BG = {
  id: 'w201',
  label: 'Alchimie nocturne',
  type: 'image',
  src: '/wallpaper-bank/full/w201.png'
};

export { FALLBACK_BG };

/** Valeurs absentes = rendu historique. Un zéro explicite reste un zéro. */
export function resolveBackgroundAppearance(background = {}) {
  const src = background && typeof background === 'object' ? background : {};
  const zoom = src.zoom == null ? 1 : Number(src.zoom);
  const blur = src.blur == null ? 0 : Number(src.blur);
  const dim = src.dim == null ? 0 : Number(src.dim);
  const fit = src.fit === 'contain' ? 'contain' : 'cover';
  const opacity = src.opacity == null ? 1 : Number(src.opacity);
  return {
    zoom: Number.isFinite(zoom) ? zoom : 1,
    blur: Number.isFinite(blur) ? Math.max(0, blur) : 0,
    dim: Number.isFinite(dim) ? Math.min(1, Math.max(0, dim)) : 0,
    fit,
    opacity: Number.isFinite(opacity) ? Math.min(1, Math.max(0, opacity)) : 1
  };
}

function appearanceStyle(appearance) {
  const look = resolveBackgroundAppearance(appearance);
  const style = {
    '--atm-bg-zoom': String(look.zoom),
    '--atm-bg-blur': `${look.blur}px`,
    '--atm-bg-dim': String(look.dim),
    '--atm-bg-fit': look.fit
  };
  if (appearance && appearance.opacity != null) style.opacity = look.opacity;
  return style;
}

function appearanceProbe(appearance) {
  const look = resolveBackgroundAppearance(appearance);
  return {
    'data-bg-fit': look.fit,
    'data-bg-zoom': String(look.zoom),
    'data-bg-blur': String(look.blur),
    'data-bg-dim': String(look.dim)
  };
}

function VideoWallpaper({
  bg,
  cls,
  probe,
  clickable,
  onBgClick,
  motionProfile,
  pageVisible,
  appearance
}) {
  const [fallback, setFallback] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const src = bg?.src;
    if (!src) {
      setFallback('src-absent');
      return undefined;
    }
    setFallback(null);
    (async () => {
      try {
        const res = await fetch(src, { method: 'HEAD' });
        const len = Number(res.headers.get('content-length') || 0);
        const type = String(res.headers.get('content-type') || '');
        if (!cancelled && len > 0 && len < 500) {
          setFallback('lfs-pointer');
          return;
        }
        if (!cancelled && type && !type.includes('video') && !type.includes('octet-stream') && len < 2000) {
          setFallback('not-video');
        }
      } catch {
        /* HEAD peut échouer en preview ; le décodage vidéo tranchera. */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [bg?.src]);

  if (fallback) {
    return (
      <div
        className={cls}
        {...probe}
        data-video-fallback={fallback}
        onClick={clickable ? onBgClick : undefined}
        style={{ backgroundImage: `url(${FALLBACK_BG.src})`, ...appearanceStyle(appearance) }}
        title="Vidéo indisponible (LFS non matérialisé ou décodage impossible). Fallback image."
      />
    );
  }

  return (
    <div
      className={cls}
      {...probe}
      onClick={clickable ? onBgClick : undefined}
      style={appearanceStyle(appearance)}
    >
      <video
        src={bg.src}
        autoPlay={pageVisible && motionProfile !== 'economy'}
        muted
        loop
        playsInline
        data-video-profile={motionProfile}
        onError={() => setFallback('decode-error')}
        onLoadedData={(e) => {
          const el = e.currentTarget;
          if (!el.videoWidth || !el.videoHeight) setFallback('no-frame');
        }}
        ref={(el) => {
          if (!el) return;
          if (!pageVisible || motionProfile === 'economy') {
            el.pause();
          } else if (el.paused) {
            el.play().catch(() => {});
          }
        }}
      />
    </div>
  );
}

export default function LabBackground({
  bg,
  coverUrl,
  fading,
  crossfading,
  onBgClick,
  motionProfile = 'balanced',
  pageVisible = true,
  appearance = {}
}) {
  const cls = `atm-bg${fading ? ' is-fading' : ''}${crossfading ? ' is-crossfading' : ''}`;
  const clickable = Boolean(onBgClick);
  const look = appearanceStyle(appearance);
  const probe = {
    'data-bg-id': bg?.id || '',
    'data-bg-phase': bg?.phase || 'habitual',
    'data-bg-authorized': bg?.authorized === false ? '0' : '1',
    'data-motion-profile': motionProfile || 'balanced',
    'data-testid': 'atm-wallpaper',
    ...appearanceProbe(appearance)
  };
  if (!bg || bg.type === 'animated' || bg.type === 'generative') {
    return (
      <div
        className={cls}
        {...probe}
        onClick={clickable ? onBgClick : undefined}
        role={clickable ? 'presentation' : undefined}
        style={look}
      >
        {motionProfile === 'economy' ? (
          <div className="atm-bg-economy-fallback" aria-hidden="true" />
        ) : (
          <AnimatedBackground />
        )}
      </div>
    );
  }
  if (bg.type === 'video') {
    return (
      <VideoWallpaper
        bg={bg}
        cls={cls}
        probe={probe}
        clickable={clickable}
        onBgClick={onBgClick}
        motionProfile={motionProfile}
        pageVisible={pageVisible}
        appearance={appearance}
      />
    );
  }
  if (bg.type === 'cover') {
    return (
      <div
        className={`${cls} atm-bg-cover`}
        {...probe}
        onClick={clickable ? onBgClick : undefined}
        style={{
          backgroundImage: `linear-gradient(145deg, color-mix(in oklab, var(--atm-accent) 40%, transparent), oklch(0.1 0.03 40)), url(${coverUrl || '/wallpaper-bank/thumbs/w264.webp'})`,
          ...look
        }}
      />
    );
  }
  return (
    <div
      className={cls}
      {...probe}
      onClick={clickable ? onBgClick : undefined}
      style={{ backgroundImage: `url(${bg.src || FALLBACK_BG.src})`, ...look }}
    />
  );
}
