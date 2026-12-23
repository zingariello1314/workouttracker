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

function VideoWallpaper({ bg, cls, probe, clickable, onBgClick, motionProfile, pageVisible }) {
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
        style={{ backgroundImage: `url(${FALLBACK_BG.src})` }}
        title="Vidéo indisponible (LFS non matérialisé ou décodage impossible). Fallback image."
      />
    );
  }

  return (
    <div className={cls} {...probe} onClick={clickable ? onBgClick : undefined}>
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
  pageVisible = true
}) {
  const cls = `atm-bg${fading ? ' is-fading' : ''}${crossfading ? ' is-crossfading' : ''}`;
  const clickable = Boolean(onBgClick);
  const probe = {
    'data-bg-id': bg?.id || '',
    'data-bg-phase': bg?.phase || 'habitual',
    'data-bg-authorized': bg?.authorized === false ? '0' : '1',
    'data-motion-profile': motionProfile || 'balanced',
    'data-testid': 'atm-wallpaper'
  };
  if (!bg || bg.type === 'animated' || bg.type === 'generative') {
    return (
      <div
        className={cls}
        {...probe}
        onClick={clickable ? onBgClick : undefined}
        role={clickable ? 'presentation' : undefined}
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
          backgroundImage: `linear-gradient(145deg, color-mix(in oklab, var(--atm-accent) 40%, transparent), oklch(0.1 0.03 40)), url(${coverUrl || '/wallpaper-bank/thumbs/w264.webp'})`
        }}
      />
    );
  }
  return (
    <div
      className={cls}
      {...probe}
      onClick={clickable ? onBgClick : undefined}
      style={{ backgroundImage: `url(${bg.src || FALLBACK_BG.src})` }}
    />
  );
}
