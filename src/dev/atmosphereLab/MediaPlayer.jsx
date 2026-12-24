import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { extrapolatePosition } from './mediaBridgeClient';
import { PLAYER_LAYOUT_META } from './materials/materialTokens.js';
import { motionPresence, subscribeAtmosphereMotion } from './motion/atmosphereMotion';
import { planPlayerComposition } from './player/playerComposition.js';

function fmtMs(ms) {
  if (ms == null || !Number.isFinite(ms)) return '–:––';
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

/**
 * Lecteurs premium IAE-02 — constructions graphiques distinctes par layout.
 * Commandes / timer restent canoniques (Playback Clock).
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
  lastCommandError = null,
  audioLevel = 0,
  audioBands = null,
  material = null
}) {
  const rootRef = useRef(null);
  const [tick, setTick] = useState(0);
  const [plan, setPlan] = useState(() => planPlayerComposition(layout, 400, 120));
  const [seekPreviewMs, setSeekPreviewMs] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [motionFactor, setMotionFactor] = useState(1);
  const seekDragRef = useRef(null);

  useEffect(() => subscribeAtmosphereMotion((s) => setMotionFactor(motionPresence(s))), []);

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
      const next = planPlayerComposition(layout, cr.width, cr.height);
      setPlan((prev) =>
        prev.aspect === next.aspect &&
        prev.grid === next.grid &&
        prev.density === next.density &&
        prev.showArt === next.showArt &&
        prev.controls === next.controls
          ? prev
          : next
      );
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [layout, layoutMode]);

  const density = plan?.density || 'standard';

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
  const noMeta = Boolean(selected && !selected.title && !selected.artist);
  const materialId =
    material || PLAYER_LAYOUT_META[layout]?.material || 'frosted-glass';

  const titleText = empty
    ? 'Aucun lecteur connecté'
    : noMeta
      ? 'Métadonnées indisponibles'
      : selected.title || 'Sans titre';
  const artistText = empty
    ? 'Ouvrir Connexion musicale'
    : noMeta
      ? 'Choisir Spotify ou actualiser la source'
      : `${selected.artist || 'Artiste inconnu'}${
          density !== 'compact' && selected.album ? ` · ${selected.album}` : ''
        }`;

  const onPlayClick = () => {
    if (needsConsent) {
      onRequestConsent?.();
      return;
    }
    if (!selected) {
      onOpenConnection?.();
      return;
    }
    onCommand?.(playbackState === 'playing' ? 'pause' : 'play');
  };

  const progressBlock = (showProgress = true) =>
    showProgress ? (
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
          onPointerDown={seekEnabled ? beginSeekPointer : undefined}
          onPointerMove={seekEnabled ? moveSeekPointer : undefined}
          onPointerUp={seekEnabled ? endSeekPointer : undefined}
          onPointerCancel={() => {
            seekDragRef.current = null;
            setSeekPreviewMs(null);
          }}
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
    ) : null;

  const transport = ({ secondary = true, labelPlay = true } = {}) => (
    <div className="atm-player-btns">
      {secondary ? (
        <button
          type="button"
          disabled={!can('previous')}
          onClick={() => onCommand?.('previous')}
          aria-label="Précédent"
        >
          ⏮
        </button>
      ) : null}
      <button
        type="button"
        disabled={playDisabled && !needsConsent}
        onClick={onPlayClick}
        data-needs-consent={needsConsent ? '1' : '0'}
        aria-label={needsConsent ? 'Autoriser les commandes' : 'Lecture ou pause'}
      >
        {needsConsent ? 'Cmd' : playbackState === 'playing' ? '⏸' : '▶'}
        {labelPlay && layout === 'editorial' ? (
          <span className="atm-player-btn-label">{playbackState === 'playing' ? 'Pause' : 'Play'}</span>
        ) : null}
      </button>
      {secondary ? (
        <button type="button" disabled={!can('next')} onClick={() => onCommand?.('next')} aria-label="Suivant">
          ⏭
        </button>
      ) : null}
    </div>
  );

  const vuLevel = Math.min(1, Math.max(0, Number(audioLevel) || 0));
  const bands = Array.isArray(audioBands) ? audioBands : null;
  const vuL = bands ? Math.min(1, (bands[0] || 0) * 1.1) : vuLevel * 0.85;
  const vuR = bands ? Math.min(1, (bands[bands.length - 1] || 0) * 1.1) : vuLevel;

  const artFit =
    layout === 'vertical' || density === 'tall'
      ? selected?.thumbnailDataUrl
        ? 'ambient'
        : 'contain'
      : 'cover';

  // ——— Constructions distinctes ———
  const commonData = {
    'data-layout': layout,
    'data-material': materialId,
    'data-density': density,
    'data-aspect': plan.aspect,
    'data-grid': plan.grid,
    'data-composition': `${plan.aspect}/${plan.grid}/${plan.density}`,
    'data-show-art': plan.showArt ? '1' : '0',
    'data-state': playbackState,
    'data-empty': empty || noMeta ? '1' : '0',
    'data-motion': motionFactor.toFixed(2),
    'data-testid': 'atmosphere-lab-player'
  };

  if (layout === 'vinyl') {
    return (
      <div
        ref={rootRef}
        className="atm-player atm-material atm-player-vinyl"
        {...commonData}
        style={{ ['--atm-art-weight']: plan.artWeight, ['--atm-meta-weight']: plan.metaWeight }}
      >
        <div className="atm-vinyl-platter" data-spin={playbackState === 'playing' ? '1' : '0'}>
          <div className="atm-vinyl-disc" style={artStyle}>
            <span className="atm-vinyl-grooves" aria-hidden />
            <span className="atm-vinyl-label" style={artStyle} />
          </div>
          <span className="atm-vinyl-arm" data-down={playbackState === 'playing' ? '1' : '0'} aria-hidden />
        </div>
        <div className="atm-player-meta">
          <strong className="atm-player-title">{titleText}</strong>
          <span className="atm-player-artist">{artistText}</span>
          {progressBlock(density !== 'compact')}
        </div>
        {transport({ secondary: density !== 'compact' })}
      </div>
    );
  }

  if (layout === 'hifi') {
    return (
      <div
        ref={rootRef}
        className="atm-player atm-material atm-player-hifi"
        {...commonData}
        style={{ ['--atm-art-weight']: plan.artWeight, ['--atm-meta-weight']: plan.metaWeight }}
      >
        <div className="atm-hifi-face">
          <div className="atm-hifi-vu" aria-hidden>
            <i style={{ height: `${Math.round(vuL * 100)}%` }} data-ch="l" />
            <i style={{ height: `${Math.round(vuR * 100)}%` }} data-ch="r" />
          </div>
          <div className="atm-player-meta">
            <strong className="atm-player-title">{titleText}</strong>
            <span className="atm-player-artist">{artistText}</span>
          </div>
          {showArtBlock(artStyle, empty, noMeta, selected)}
        </div>
        {progressBlock(true)}
        {transport({ secondary: true })}
      </div>
    );
  }

  if (layout === 'editorial') {
    return (
      <div
        ref={rootRef}
        className="atm-player atm-material atm-player-editorial"
        {...commonData}
        data-art-fit={artFit === 'cover' ? 'contain' : artFit}
        style={{
          ['--atm-art-weight']: plan.artWeight,
          ['--atm-meta-weight']: plan.metaWeight
        }}
      >
        <div className="atm-player-art atm-editorial-art" style={artStyle} aria-hidden>
          {!selected?.thumbnailDataUrl ? <span className="atm-player-art-empty">?</span> : null}
        </div>
        <div className="atm-editorial-copy">
          <span className="atm-editorial-kicker">{selected?.album || 'Now playing'}</span>
          <strong className="atm-player-title">{titleText}</strong>
          <span className="atm-player-artist">{artistText}</span>
          {progressBlock(density !== 'compact')}
          {transport({ secondary: density !== 'compact', labelPlay: true })}
        </div>
      </div>
    );
  }

  if (layout === 'showcase' || layout === 'cover') {
    return (
      <div
        ref={rootRef}
        className="atm-player atm-material atm-player-showcase"
        {...commonData}
        data-art-fit={plan.aspect === 'vertical' || plan.aspect === 'square' ? 'contain' : 'cover'}
        style={{ ['--atm-art-weight']: plan.artWeight, ['--atm-meta-weight']: plan.metaWeight }}
      >
        <div className="atm-player-art atm-showcase-art" style={artStyle} aria-hidden>
          {!selected?.thumbnailDataUrl ? <span className="atm-player-art-empty">?</span> : null}
          <div className="atm-showcase-overlay">
            <strong className="atm-player-title">{titleText}</strong>
            <span className="atm-player-artist">{artistText}</span>
            {progressBlock(true)}
            {transport({ secondary: density !== 'compact' })}
          </div>
        </div>
      </div>
    );
  }

  if (layout === 'floating') {
    return (
      <div
        ref={rootRef}
        className="atm-player atm-material atm-player-capsule"
        {...commonData}
        data-expanded={expanded || density === 'wide' ? '1' : '0'}
        data-art-fit="contain"
        style={{ ['--atm-art-weight']: plan.artWeight, ['--atm-meta-weight']: plan.metaWeight }}
        onMouseEnter={() => setExpanded(true)}
        onMouseLeave={() => setExpanded(false)}
        onFocus={() => setExpanded(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setExpanded(false);
        }}
      >
        {density !== 'compact' ? showArtBlock(artStyle, empty, noMeta, selected) : null}
        <div className="atm-player-meta">
          <strong className="atm-player-title">{titleText}</strong>
          <span className="atm-player-artist">{artistText}</span>
          {(expanded || density === 'wide') && progressBlock(true)}
        </div>
        {transport({ secondary: expanded || density !== 'compact' })}
      </div>
    );
  }

  // liquid-glass, minimal, vertical, compact — composition adaptative
  const showArt = plan.showArt;
  const showProgress = !empty && plan.progress;
  const showSecondaryBtns = plan.controls === 'full';

  return (
    <div
      ref={rootRef}
      className={`atm-player atm-material${layout === 'liquid-glass' ? ' atm-player-liquid' : ''}`}
      {...commonData}
      data-art-fit={artFit}
      data-mode={bridgeMode}
      data-timeline={progress == null ? 'none' : 'ok'}
      style={{ ['--atm-art-weight']: plan.artWeight, ['--atm-meta-weight']: plan.metaWeight }}
    >
      {showArt ? showArtBlock(artStyle, empty, noMeta, selected) : null}
      <div className="atm-player-meta">
        <strong className="atm-player-title">{titleText}</strong>
        <span className="atm-player-artist">{artistText}</span>
        {(empty || noMeta) && onOpenConnection ? (
          <button type="button" className="atm-chip" onClick={() => onOpenConnection()}>
            Connexion musicale
          </button>
        ) : null}
        {progressBlock(showProgress)}
      </div>
      {plan.controls !== 'hidden' ? transport({ secondary: showSecondaryBtns }) : null}
    </div>
  );
}

function showArtBlock(artStyle, empty, noMeta, selected) {
  return (
    <div className="atm-player-art" style={artStyle} aria-hidden>
      {!selected?.thumbnailDataUrl ? (
        <span className="atm-player-art-empty">{noMeta || empty ? '?' : ''}</span>
      ) : null}
    </div>
  );
}
