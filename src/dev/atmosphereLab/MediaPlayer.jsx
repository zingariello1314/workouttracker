import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { extrapolatePosition } from './mediaBridgeClient';
import { resolveAdaptiveLayout } from './widgetSizing.js';

function fmtMs(ms) {
  if (ms == null || !Number.isFinite(ms)) return '–:––';
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function densityFromBox(w, h, layout) {
  const adaptive = resolveAdaptiveLayout('player', layout || 'floating', { w, h });
  if (layout === 'vertical' || h > w * 1.15) return 'tall';
  if (adaptive.density === 'compact') return 'compact';
  if (adaptive.density === 'extended' || (w > 520 && h > 120)) return 'wide';
  return 'standard';
}

/**
 * Contrat états musicaux — selected peut être null (MEDIA-07).
 * Pas de faux titre / fausse durée pour masquer l'indisponibilité.
 */
export default function MediaPlayer({
  layout = 'floating',
  selected = null,
  bridgeMode = 'unavailable',
  controlAllowed = false,
  onCommand,
  onRequestConsent,
  hidden = false,
  timeline: timelineProp = null,
  onSeek = null,
  layoutMode = 'auto',
  onOpenConnection = null,
  lastCommandError = null
}) {
  const rootRef = useRef(null);
  const [tick, setTick] = useState(0);
  const [density, setDensity] = useState('standard');
  const [seekPreviewMs, setSeekPreviewMs] = useState(null);
  const seekDragRef = useRef(null);

  useEffect(() => {
    if (timelineProp) return undefined;
    if (!selected?.timelineReliable || selected?.state !== 'playing') return undefined;
    const id = window.setInterval(() => setTick((t) => t + 1), 250);
    return () => window.clearInterval(id);
  }, [selected?.timelineReliable, selected?.state, selected?.positionMs, timelineProp]);

  useLayoutEffect(() => {
    if (layoutMode === 'fixed') return undefined;
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (!cr) return;
      const next = densityFromBox(cr.width, cr.height, layout);
      setDensity((prev) => (prev === next ? prev : next));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [layout, layoutMode]);

  const timeline = useMemo(() => {
    if (timelineProp) return timelineProp;
    if (!selected) return { positionMs: 0, durationMs: 0, reliable: false };
    return extrapolatePosition(selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, tick, timelineProp]);

  if (hidden) return null;

  const playbackState = selected?.state || 'paused';
  const empty = !selected || (!selected.title && !selected.artist && !selected.sourceAppId);
  const controls = selected?.controls || {};
  const live = bridgeMode === 'live' || bridgeMode === 'live-poll';
  const can = (key) => Boolean(controlAllowed && controls[key] && live);
  const seekEnabled = Boolean(can('seek') && onSeek && timeline?.durationMs);
  const displayPos =
    seekPreviewMs != null && Number.isFinite(seekPreviewMs) ? seekPreviewMs : timeline.positionMs;
  const progress =
    !empty && timeline?.reliable && timeline.durationMs
      ? Math.min(100, (100 * displayPos) / timeline.durationMs)
      : null;

  const msFromClientX = (clientX, el) => {
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
    return Math.round(ratio * timeline.durationMs);
  };

  const beginSeekPointer = (e) => {
    if (!seekEnabled || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const bar = e.currentTarget;
    const ms = msFromClientX(e.clientX, bar);
    seekDragRef.current = { active: true, bar };
    setSeekPreviewMs(ms);
    try {
      bar.setPointerCapture?.(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const moveSeekPointer = (e) => {
    if (!seekDragRef.current?.active) return;
    setSeekPreviewMs(msFromClientX(e.clientX, e.currentTarget));
  };

  const endSeekPointer = (e) => {
    if (!seekDragRef.current?.active) return;
    const ms = msFromClientX(e.clientX, e.currentTarget);
    seekDragRef.current = null;
    setSeekPreviewMs(null);
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      /* ignore */
    }
    onSeek?.(ms);
  };

  const artStyle = selected?.thumbnailDataUrl
    ? { backgroundImage: `url(${selected.thumbnailDataUrl})` }
    : undefined;

  const playDisabled = !(can('play') || can('pause'));
  const needsConsent = live && !controlAllowed;
  const showArt = density !== 'compact' || layout === 'cover' || layout === 'vertical';
  const showProgress = !empty && (density !== 'compact' || layout === 'minimal');
  const showSecondaryBtns = density !== 'compact' && layout !== 'minimal';
  const noMeta = Boolean(selected && !selected.title && !selected.artist);

  // Vertical : contain (intégrité) par défaut ; ambient = fond flouté + image entière
  const artFit =
    layout === 'vertical' || density === 'tall'
      ? selected?.thumbnailDataUrl
        ? 'ambient'
        : 'contain'
      : 'cover';

  return (
    <div
      ref={rootRef}
      className="atm-player"
      data-layout={layout}
      data-density={density}
      data-art-fit={artFit}
      data-mode={bridgeMode}
      data-timeline={progress == null ? 'none' : 'ok'}
      data-empty={empty || noMeta ? '1' : '0'}
      data-testid="atmosphere-lab-player"
    >
      {showArt ? (
        <div className="atm-player-art" style={artStyle} aria-hidden>
          {!selected?.thumbnailDataUrl ? (
            <span className="atm-player-art-empty">{noMeta || empty ? '?' : ''}</span>
          ) : null}
        </div>
      ) : null}
      <div className="atm-player-meta">
        <strong className="atm-player-title">
          {empty
            ? 'Aucun lecteur connecté'
            : noMeta
              ? 'Métadonnées indisponibles'
              : selected.title || 'Sans titre'}
        </strong>
        <span className="atm-player-artist">
          {empty
            ? 'Ouvrir Connexion musicale'
            : noMeta
              ? 'Choisir Spotify ou actualiser la source'
              : `${selected.artist || 'Artiste inconnu'}${
                  density !== 'compact' && selected.album ? ` · ${selected.album}` : ''
                }`}
        </span>
        {(empty || noMeta) && onOpenConnection ? (
          <button type="button" className="atm-chip" onClick={() => onOpenConnection()}>
            Connexion musicale
          </button>
        ) : null}
        {showProgress ? (
          <div className="atm-player-progress">
            <div
              className="atm-player-bar"
              data-unknown={progress == null ? '1' : '0'}
              data-seek={seekEnabled ? '1' : '0'}
              data-position-ms={String(Math.round(displayPos || 0))}
              data-testid="atm-player-seek"
              role={seekEnabled ? 'slider' : undefined}
              aria-valuemin={0}
              aria-valuemax={timeline.durationMs || 0}
              aria-valuenow={seekEnabled ? Math.round(displayPos || 0) : undefined}
              aria-label={
                seekEnabled
                  ? 'Position de lecture'
                  : controls.seek
                    ? 'Seek indisponible (consentement ou session)'
                    : 'Seek non exposé par le lecteur'
              }
              title={
                seekEnabled
                  ? 'Glisser pour prévisualiser, relâcher pour seek'
                  : !controls.seek
                    ? 'Ce lecteur n’expose pas le seek'
                    : 'Seek non disponible'
              }
              onPointerDown={seekEnabled ? beginSeekPointer : undefined}
              onPointerMove={seekEnabled ? moveSeekPointer : undefined}
              onPointerUp={seekEnabled ? endSeekPointer : undefined}
              onPointerCancel={() => {
                seekDragRef.current = null;
                setSeekPreviewMs(null);
              }}
              onKeyDown={
                seekEnabled
                  ? (e) => {
                      const step = e.shiftKey ? 10000 : 5000;
                      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                        e.preventDefault();
                        onSeek?.(Math.min(timeline.durationMs, (timeline.positionMs || 0) + step));
                      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                        e.preventDefault();
                        onSeek?.(Math.max(0, (timeline.positionMs || 0) - step));
                      }
                    }
                  : undefined
              }
              tabIndex={seekEnabled ? 0 : undefined}
            >
              {progress != null ? <i style={{ width: `${progress}%` }} /> : <i className="is-unknown" />}
            </div>
            <div className="atm-player-times">
              {progress != null ? (
                <>
                  <span>{fmtMs(displayPos)}</span>
                  <span>{fmtMs(timeline.durationMs)}</span>
                </>
              ) : (
                <span className="atm-player-times-na">Progression indisponible</span>
              )}
            </div>
            {lastCommandError ? (
              <small className="atm-player-cmd-error" data-testid="atm-player-cmd-error">
                {lastCommandError}
              </small>
            ) : null}
          </div>
        ) : null}
      </div>
      {layout !== 'minimal' ? (
        <div className="atm-player-btns">
          {showSecondaryBtns ? (
            <button
              type="button"
              disabled={!can('previous')}
              onClick={() => onCommand?.('previous')}
              title={can('previous') ? 'Précédent' : 'Non disponible'}
              aria-label="Précédent"
            >
              ⏮
            </button>
          ) : null}
          <button
            type="button"
            disabled={playDisabled && !needsConsent}
            onClick={() => {
              if (needsConsent) {
                onRequestConsent?.();
                return;
              }
              if (!selected) {
                onOpenConnection?.();
                return;
              }
              onCommand?.(playbackState === 'playing' ? 'pause' : 'play');
            }}
            title={
              needsConsent
                ? 'Consentement commandes musicales requis (distinct du déverrouillage App Lock)'
                : !selected
                  ? 'Connexion musicale'
                  : 'Lecture / pause'
            }
            data-needs-consent={needsConsent ? '1' : '0'}
            data-role={needsConsent ? 'media-consent' : 'playback'}
            aria-label={
              needsConsent
                ? 'Autoriser les commandes musicales'
                : !selected
                  ? 'Ouvrir Connexion musicale'
                  : 'Lecture ou pause'
            }
          >
            {needsConsent ? 'Cmd' : playbackState === 'playing' ? '⏸' : '▶'}
          </button>
          {showSecondaryBtns ? (
            <button
              type="button"
              disabled={!can('next')}
              onClick={() => onCommand?.('next')}
              title={can('next') ? 'Suivant' : 'Non disponible'}
              aria-label="Suivant"
            >
              ⏭
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
