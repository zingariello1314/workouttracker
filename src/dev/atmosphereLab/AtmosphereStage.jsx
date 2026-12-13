import React, { useCallback, useRef, useState } from 'react';
import ClockFace from './ClockFace';
import DateFace from './DateFace';
import CoverFlow from './CoverFlow';
import EdgeLighting from './EdgeLighting';
import MediaPlayer from './MediaPlayer';
import LyricsPanel from './LyricsPanel';
import AtmosphereCalendarWidget from './widgets/AtmosphereCalendarWidget';
import AtmosphereSessionWidget from './widgets/AtmosphereSessionWidget';
import AtmosphereChallengesWidget from './widgets/AtmosphereChallengesWidget';
import AtmosphereGtgWidget from './widgets/AtmosphereGtgWidget';
import UnlockButton from './unlock/UnlockButton';
import WidgetErrorBoundary from './WidgetErrorBoundary';
import { itemToStyle } from './sceneSchema';
import { getStylePrefs } from './lyricsStylePrefs';
import { getSizingContract } from './widgetSizing';
import { resolveUnlockAppearance } from './unlock/unlockModels';
import {
  GUIDE_SNAP_VISUAL_PX,
  guideLineStyle,
  logicalSnapThreshold,
  snapMoveToGuides
} from './smartGuides.js';

const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
/** Seuil pixel : en dessous = clic (sélection), au-delà = drag (STUDIO-03). */
const DRAG_ACTIVATE_PX = 5;

/** Contrôles internes : pas de drag Scene Studio. */
function isStudioInteractiveTarget(target) {
  if (!target || typeof target.closest !== 'function') return false;
  return Boolean(
    target.closest(
      [
        'select',
        'option',
        'button:not(.atm-layer-drag-handle)',
        'input',
        'textarea',
        'a',
        'label',
        '.atm-sport-controls',
        '.atm-cal-nav-compact',
        '.atm-select',
        '.atm-chip',
        '.atm-btn',
        '.atm-session-check',
        '.atm-session-meta-btn',
        '.atm-resize-handles',
        '.atm-handle'
      ].join(', ')
    )
  );
}

/**
 * Rendu fidèle d'une scène (édition ou immersif).
 * STUDIO-03/04 : drag Canva-like, viewport logique fidèle par défaut.
 */
export default function AtmosphereStage({
  scene,
  stageRef,
  editMode = false,
  selectedItemId = null,
  onSelectItem,
  onMoveItem,
  onResizeItem,
  backgroundNode,
  selectedMedia,
  timeline,
  trackGeneration,
  bridgeMode,
  controlAllowed,
  onCommand,
  onRequestConsent,
  lastCommandError = null,
  coverHistory,
  audioLevel,
  audioBands,
  audioSourceLabel,
  pageVisible,
  palette,
  lyricsDiagSink,
  previewPlayback = null,
  sportFixture = null,
  onSportFixtureChange = null,
  sportBundle = null,
  sessionDateYmd = null,
  onSessionDateChange = null,
  onOpenMediaConnection = null,
  unlockAppearance = null,
  appLock = null,
  isAuthenticated = true,
  onRequireAuth = null,
  unlockPreviewOnly = false,
  unlockReady = true,
  unlockIntent = 'unlock',
  studioPreview = 'faithful',
  logicalViewport = null,
  stageScale = 1,
  snapEnabled = true,
  onItemPropsChange = null
}) {
  const dragRef = useRef(null);
  const rafRef = useRef(0);
  const pendingGeomRef = useRef(null);
  const [guides, setGuides] = useState([]);
  const items = [...(scene?.items || [])].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
  const mediaState = previewPlayback
    ? {
        ...(selectedMedia || {}),
        state: previewPlayback === 'stopped' ? 'paused' : previewPlayback,
        title: selectedMedia?.title || 'Aperçu démo',
        artist: selectedMedia?.artist || 'Scene Studio',
        controls: {}
      }
    : selectedMedia;

  const flushGeom = useCallback(() => {
    rafRef.current = 0;
    const p = pendingGeomRef.current;
    if (!p) return;
    pendingGeomRef.current = null;
    if (p.mode === 'move') onMoveItem?.(p.id, { x: p.x, y: p.y });
    else if (p.mode === 'resize') onResizeItem?.(p.id, { x: p.x, y: p.y, w: p.w, h: p.h });
  }, [onMoveItem, onResizeItem]);

  const scheduleGeom = useCallback(
    (payload) => {
      pendingGeomRef.current = payload;
      if (!rafRef.current) {
        rafRef.current = window.requestAnimationFrame(flushGeom);
      }
    },
    [flushGeom]
  );

  const beginPointerMove = useCallback(
    (e, item) => {
      if (!editMode || item.locked || item.type === 'edge' || item.type === 'background') return;
      if (e.button != null && e.button !== 0) return;
      if (isStudioInteractiveTarget(e.target)) {
        onSelectItem?.(item.id);
        return;
      }

      e.stopPropagation();
      onSelectItem?.(item.id);

      const canvas = stageRef?.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const threshold = logicalSnapThreshold(GUIDE_SNAP_VISUAL_PX, rect.width);

      const pointerId = e.pointerId;
      try {
        e.currentTarget?.setPointerCapture?.(pointerId);
      } catch {
        /* ignore */
      }

      dragRef.current = {
        mode: 'pending',
        id: item.id,
        pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origX: item.x,
        origY: item.y,
        w: Math.max(1, rect.width),
        h: Math.max(1, rect.height),
        threshold,
        item,
        moved: false
      };

      const onMove = (ev) => {
        const d = dragRef.current;
        if (!d || d.id !== item.id) return;
        const dist = Math.hypot(ev.clientX - d.startX, ev.clientY - d.startY);
        if (d.mode === 'pending') {
          if (dist < DRAG_ACTIVATE_PX) return;
          d.mode = 'move';
          d.moved = true;
          try {
            ev.preventDefault();
          } catch {
            /* ignore */
          }
        }
        if (d.mode !== 'move') return;

        const dx = (ev.clientX - d.startX) / d.w;
        const dy = (ev.clientY - d.startY) / d.h;
        let x = Math.min(1, Math.max(0, d.origX + dx));
        let y = Math.min(1, Math.max(0, d.origY + dy));
        const alt = Boolean(ev.altKey);
        const snapped = snapMoveToGuides({
          moving: d.item,
          nextX: x,
          nextY: y,
          others: scene?.items || [],
          threshold: d.threshold,
          enabled: snapEnabled && !alt
        });
        setGuides(snapped.guides || []);
        scheduleGeom({ mode: 'move', id: d.id, x: snapped.x, y: snapped.y });
      };

      const onUp = () => {
        const d = dragRef.current;
        dragRef.current = null;
        setGuides([]);
        if (rafRef.current) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = 0;
        }
        flushGeom();
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        void d;
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    [
      editMode,
      flushGeom,
      onSelectItem,
      scene?.items,
      scheduleGeom,
      snapEnabled,
      stageRef
    ]
  );

  const beginResize = useCallback(
    (e, item, handle) => {
      if (!editMode || item.locked) return;
      e.preventDefault();
      e.stopPropagation();
      // Priorité resize : annuler un pending move éventuel
      dragRef.current = null;
      const canvas = stageRef?.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const pointerId = e.pointerId;
      try {
        e.currentTarget?.setPointerCapture?.(pointerId);
      } catch {
        /* ignore */
      }
      const aspect = item.w > 0.001 ? item.h / item.w : 1;
      dragRef.current = {
        mode: 'resize',
        id: item.id,
        handle,
        pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origX: item.x,
        origY: item.y,
        origW: item.w,
        origH: item.h,
        aspect,
        minW: item.minW ?? 0.08,
        minH: item.minH ?? 0.06,
        maxW: item.maxW ?? 0.95,
        maxH: item.maxH ?? 0.9,
        // getBoundingClientRect = taille visuelle (après scale) → fractions logiques OK
        w: Math.max(1, rect.width),
        h: Math.max(1, rect.height)
      };
      const onMove = (ev) => {
        const d = dragRef.current;
        if (!d || d.mode !== 'resize' || d.id !== item.id) return;
        const dx = (ev.clientX - d.startX) / d.w;
        const dy = (ev.clientY - d.startY) / d.h;
        let { origX: x, origY: y, origW: w, origH: h } = d;
        const ax = item.anchor?.x === 'left' ? 0 : item.anchor?.x === 'right' ? 1 : 0.5;
        const ay = item.anchor?.y === 'top' ? 0 : item.anchor?.y === 'bottom' ? 1 : 0.5;
        let left = x - w * ax;
        let top = y - h * ay;
        let right = left + w;
        let bottom = top + h;
        if (handle.includes('e')) right = Math.min(1, Math.max(left + d.minW, right + dx));
        if (handle.includes('w')) left = Math.max(0, Math.min(right - d.minW, left + dx));
        if (handle.includes('s')) bottom = Math.min(1, Math.max(top + d.minH, bottom + dy));
        if (handle.includes('n')) top = Math.max(0, Math.min(bottom - d.minH, top + dy));
        w = Math.min(d.maxW, Math.max(d.minW, right - left));
        h = Math.min(d.maxH, Math.max(d.minH, bottom - top));
        // Maj : conserver les proportions (bord opposé fixe via left/top déjà figés)
        if (ev.shiftKey && d.aspect > 0) {
          if (handle === 'n' || handle === 's' || handle === 'e' || handle === 'w') {
            if (handle === 'e' || handle === 'w') h = Math.min(d.maxH, Math.max(d.minH, w * d.aspect));
            else w = Math.min(d.maxW, Math.max(d.minW, h / d.aspect));
          } else {
            const byW = w * d.aspect;
            if (Math.abs(dy) > Math.abs(dx)) {
              w = Math.min(d.maxW, Math.max(d.minW, h / d.aspect));
              h = Math.min(d.maxH, Math.max(d.minH, w * d.aspect));
            } else {
              h = Math.min(d.maxH, Math.max(d.minH, byW));
              w = Math.min(d.maxW, Math.max(d.minW, h / d.aspect));
            }
          }
          if (handle.includes('w')) left = right - w;
          if (handle.includes('n')) top = bottom - h;
          if (!handle.includes('w') && !handle.includes('e')) left = x - w * ax;
          if (!handle.includes('n') && !handle.includes('s')) top = y - h * ay;
          right = left + w;
          bottom = top + h;
        }
        x = left + w * ax;
        y = top + h * ay;
        scheduleGeom({ mode: 'resize', id: d.id, x, y, w, h });
      };
      const onUp = (ev) => {
        try {
          e.currentTarget?.releasePointerCapture?.(pointerId);
        } catch {
          /* ignore */
        }
        dragRef.current = null;
        if (rafRef.current) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = 0;
        }
        flushGeom();
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        void ev;
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    [editMode, flushGeom, scheduleGeom, stageRef]
  );

  const faithful = editMode && studioPreview === 'faithful' && logicalViewport?.w && logicalViewport?.h;

  const canvas = (
    <div
      className="atm-stage-canvas"
      ref={stageRef}
      data-edit={editMode ? '1' : '0'}
      data-preview={studioPreview}
      onPointerDown={(e) => {
        if (!editMode) return;
        if (e.target === e.currentTarget) onSelectItem?.(null);
      }}
    >
      {backgroundNode}
      {editMode && guides.length
        ? guides.map((g, i) => (
            <div
              key={`${g.axis}-${g.type}-${i}`}
              className="atm-smart-guide"
              data-axis={g.axis}
              data-type={g.type}
              style={guideLineStyle(g)}
            />
          ))
        : null}
      {items.map((item) => {
        if (item.visible === false && !editMode) return null;
        if (item.type === 'background') return null;
        const style = itemToStyle(item);
        const selected = selectedItemId === item.id;
        const layerKey = item.id;
        const common = {
          className: `atm-layer atm-layer-${item.type}${selected ? ' is-selected' : ''}${
            item.locked ? ' is-locked' : ''
          }${item.visible === false ? ' is-hidden' : ''}`,
          style,
          'data-item-id': item.id,
          'data-sizing': getSizingContract(item.type)?.resizePolicy || undefined,
          onPointerDown: (e) => {
            if (!editMode) return;
            beginPointerMove(e, item);
          }
        };

        const handles =
          editMode && selected && !item.locked && item.type !== 'edge' ? (
            <div className="atm-resize-handles" aria-hidden>
              {HANDLES.map((h) => (
                <span
                  key={h}
                  className={`atm-handle atm-handle-${h}`}
                  onPointerDown={(e) => beginResize(e, item, h)}
                />
              ))}
              <span className="atm-layer-size">
                {Math.round(item.w * 100)}×{Math.round(item.h * 100)}
              </span>
            </div>
          ) : null;

        const dragHandle = editMode && !item.locked && item.type !== 'edge' ? (
          <button
            type="button"
            className="atm-layer-drag-handle"
            aria-label="Déplacer"
            title="Déplacer"
            onPointerDown={(e) => beginPointerMove(e, item)}
          >
            ∷
          </button>
        ) : null;

        if (item.type === 'edge') {
          return (
            <div
              key={layerKey}
              {...common}
              style={{
                ...style,
                inset: 0,
                width: '100%',
                height: '100%',
                left: 0,
                top: 0,
                transform: 'none',
                overflow: 'visible'
              }}
            >
              <EdgeLighting
                enabled={item.visible !== false}
                style={item.props?.style || 'ambient'}
                intensity={item.props?.intensity ?? 0.8}
                speed={item.props?.speed ?? 1}
                width={item.props?.width ?? 48}
                color={palette?.luminous || palette?.accent}
                audioLevel={audioLevel}
                bands={audioBands}
                visible={pageVisible}
                reducedMotion={scene?.motion?.reduced}
                sourceLabel={audioSourceLabel}
                attackMs={item.props?.attackMs ?? 90}
                releaseMs={item.props?.releaseMs ?? 420}
                diffusion={item.props?.diffusion ?? 0.55}
                spatial={item.props?.spatial ?? 0.45}
                silenceThreshold={item.props?.silenceThreshold ?? 0.045}
              />
            </div>
          );
        }

        if (item.type === 'clock') {
          return (
            <div
              key={layerKey}
              {...common}
              className={`${common.className || ''} atm-layer-fill`.trim()}
              data-sizing={getSizingContract('clock').resizePolicy}
            >
              {dragHandle}
              <ClockFace
                model={item.props?.model || 'monumental'}
                fontPx={item.props?.fontPx ?? null}
                scaleX={item.props?.scaleX ?? null}
                scaleY={item.props?.scaleY ?? null}
                sizingMode={item.props?.sizingMode || 'auto'}
                fillBox={item.props?.fillBox !== false}
                showDate={false}
                showSeconds={Boolean(item.props?.showSeconds)}
                hour12={Boolean(item.props?.hour12)}
                opacity={item.props?.opacity ?? 1}
                color={item.props?.color || null}
              />
              {editMode && selected ? <span className="atm-layer-label">Horloge</span> : null}
              {handles}
            </div>
          );
        }

        if (item.type === 'date') {
          return (
            <div
              key={layerKey}
              {...common}
              className={`${common.className || ''} atm-layer-fill`.trim()}
              data-sizing={getSizingContract('date').resizePolicy}
            >
              {dragHandle}
              <DateFace
                format={item.props?.format || 'long'}
                fontPx={item.props?.fontPx ?? null}
                opacity={item.props?.opacity ?? 1}
                color={item.props?.color || null}
                align={item.props?.align || 'center'}
                uppercase={item.props?.uppercase !== false}
                fillBox={item.props?.fillBox !== false}
                customPattern={item.props?.customPattern || null}
              />
              {editMode && selected ? <span className="atm-layer-label">Date</span> : null}
              {handles}
            </div>
          );
        }

        if (item.type === 'player') {
          return (
            <div key={layerKey} {...common}>
              {dragHandle}
              <WidgetErrorBoundary label="Lecteur">
                <MediaPlayer
                  layout={item.props?.layout || 'floating'}
                  layoutMode={item.props?.layoutMode || 'auto'}
                  selected={mediaState || null}
                  bridgeMode={previewPlayback ? 'mock' : bridgeMode}
                  controlAllowed={editMode || previewPlayback ? false : controlAllowed}
                  onCommand={editMode || previewPlayback ? undefined : onCommand}
                  onRequestConsent={onRequestConsent}
                  timeline={timeline}
                  onSeek={editMode || previewPlayback ? null : (ms) => onCommand?.('seek', ms)}
                  lastCommandError={editMode ? null : lastCommandError}
                  onOpenConnection={onOpenMediaConnection}
                />
              </WidgetErrorBoundary>
              {editMode && selected ? <span className="atm-layer-label">Lecteur</span> : null}
              {handles}
            </div>
          );
        }

        if (item.type === 'lyrics') {
          const model = item.props?.model || 'flow';
          const sp = getStylePrefs(item.props, model);
          return (
            <div key={layerKey} {...common}>
              {dragHandle}
              <WidgetErrorBoundary label="Paroles">
                <LyricsPanel
                  model={model}
                  positionMs={timeline?.reliable ? timeline.positionMs : null}
                  timelineReliable={Boolean(timeline?.reliable)}
                  playing={mediaState?.state === 'playing'}
                  trackGeneration={trackGeneration}
                  title={mediaState?.title || ''}
                  artist={mediaState?.artist || ''}
                  album={mediaState?.album || ''}
                  durationMs={mediaState?.durationMs}
                  allowExternal={Boolean(item.props?.allowLrclib)}
                  autoSync={item.props?.autoSync !== false}
                  searchNonce={Number(item.props?.searchNonce) || 0}
                  localLrcText={item.props?.localLrcText || ''}
                  emptyMode={item.props?.emptyMode || 'hide'}
                  userOffsetMs={item.props?.userOffsetMs || 0}
                  showPrevNext={item.props?.showPrevNext ?? sp.showPrevNext ?? true}
                  lineCount={item.props?.maxLines || item.props?.lineCount || sp.lineCount || 5}
                  align={item.props?.align || sp.align || 'center'}
                  transitionMs={item.props?.transitionMs ?? 120}
                  reducedMotion={scene?.motion?.reduced}
                  visible={item.visible !== false}
                  onDiag={lyricsDiagSink}
                  color={item.props?.color || sp.color || null}
                  colorActive={item.props?.colorActive || sp.colorActive || null}
                  colorSecondary={item.props?.colorSecondary || sp.colorSecondary || null}
                  preferredCandidateId={item.props?.preferredCandidateId}
                  fitMode={item.props?.fitMode || sp.fitMode || 'auto'}
                  fontSizePx={item.props?.fontSizePx ?? sp.fontSizePx}
                  fontFamily={item.props?.fontFamily || sp.fontFamily}
                  fontWeight={item.props?.fontWeight ?? sp.fontWeight}
                  lineHeight={item.props?.lineHeight ?? sp.lineHeight}
                  letterSpacing={item.props?.letterSpacing ?? sp.letterSpacing}
                  contrastMode={item.props?.contrastMode || sp.contrastMode || 'adaptive'}
                  opacityActive={item.props?.opacityActive ?? sp.opacityActive ?? 1}
                  opacitySecondary={item.props?.opacitySecondary ?? sp.opacitySecondary ?? 0.38}
                  blurSecondary={item.props?.blurSecondary ?? sp.blurSecondary ?? 0.4}
                  surfaceOpacity={item.props?.surfaceOpacity ?? sp.surfaceOpacity}
                  surfaceBlur={item.props?.surfaceBlur ?? sp.surfaceBlur}
                  surfaceColor={item.props?.surfaceColor || sp.surfaceColor || null}
                  surfaceRadius={item.props?.surfaceRadius ?? sp.surfaceRadius}
                  palette={palette}
                />
              </WidgetErrorBoundary>
              {editMode && selected ? <span className="atm-layer-label">Paroles</span> : null}
              {handles}
            </div>
          );
        }

        if (item.type === 'coverFlow') {
          const hist = coverHistory || [];
          const liveCover =
            hist.length === 0 && (mediaState?.title || mediaState?.artist)
              ? [
                  {
                    url: mediaState.thumbnailDataUrl || '',
                    hash: mediaState.thumbnailHash || 'live-cover',
                    title: mediaState.title || '',
                    artist: mediaState.artist || '',
                    fallback: !mediaState.thumbnailDataUrl
                  }
                ]
              : hist;
          const flowMode = item.props?.mode === 'flow' || item.props?.mode === 'history';
          const hideSolo = item.props?.hideWhenSingle && liveCover.length <= 1 && !editMode && !flowMode;
          if (hideSolo) return null;
          return (
            <div key={layerKey} {...common}>
              {dragHandle}
              <CoverFlow
                items={liveCover}
                activeHash={mediaState?.thumbnailHash}
                mode={item.props?.mode || (liveCover.length <= 1 ? 'solo' : 'flow')}
                fitMode={item.props?.fitMode || 'cover'}
              />
              {editMode && selected ? <span className="atm-layer-label">Cover Flow</span> : null}
              {handles}
            </div>
          );
        }

        if (item.type === 'calendar') {
          return (
            <div key={layerKey} {...common}>
              {dragHandle}
              <WidgetErrorBoundary label="Calendrier">
                <AtmosphereCalendarWidget
                  sportBundle={sportBundle}
                  demoMode={Boolean(item.props?.demoMode)}
                  view={item.props?.view || 'sport'}
                  monthCount={item.props?.monthCount || 1}
                  surface={item.props?.surface || 'glass'}
                  statsMode={item.props?.statsMode || 'sessions'}
                  emptyPolicy={item.props?.emptyPolicy || 'compact'}
                  headerMode={item.props?.headerMode || 'standard'}
                  onMonthCountChange={
                    editMode ? (n) => onItemPropsChange?.(item.id, { monthCount: n }) : null
                  }
                  onHeaderModeChange={
                    editMode ? (m) => onItemPropsChange?.(item.id, { headerMode: m }) : null
                  }
                />
              </WidgetErrorBoundary>
              {editMode && selected ? <span className="atm-layer-label">Calendrier</span> : null}
              {handles}
            </div>
          );
        }

        if (item.type === 'sessionToday') {
          const session = sportBundle?.session || (item.props?.demoMode ? sportFixture?.session : null);
          const auth = sportBundle?.auth || { canMutate: false, allowPersist: false };
          return (
            <div key={layerKey} {...common}>
              {dragHandle}
              <WidgetErrorBoundary label="Séance">
                <AtmosphereSessionWidget
                  session={session}
                  auth={auth}
                  sportBundle={sportBundle}
                  availability={sportBundle?.availability}
                  emptyPolicy={item.props?.emptyPolicy || 'compact'}
                  surface={item.props?.surface || 'glass'}
                  detail={item.props?.detail || 'auto'}
                  sessionDate={
                    sessionDateYmd || sportBundle?.session?.date || item.props?.sessionDate || null
                  }
                  onSessionDateChange={onSessionDateChange}
                  isSessionDraftDirty={Boolean(sportFixture?.session?.status === 'modified' || sportFixture?.session?.status === 'draft')}
                  onChange={(nextSession) =>
                    onSportFixtureChange?.({ ...(sportFixture || {}), session: nextSession })
                  }
                />
              </WidgetErrorBoundary>
              {editMode && selected ? <span className="atm-layer-label">Séance</span> : null}
              {handles}
            </div>
          );
        }

        if (item.type === 'challenges') {
          const challenges =
            sportBundle?.challenges ||
            (item.props?.demoMode ? sportFixture?.challenges : null) ||
            [];
          const auth = sportBundle?.auth || { canMutate: false };
          return (
            <div key={layerKey} {...common}>
              {dragHandle}
              <WidgetErrorBoundary label="Défis">
                <AtmosphereChallengesWidget
                  challenges={challenges}
                  auth={auth}
                  surface={item.props?.surface || 'glass'}
                  showCompleted={Boolean(item.props?.showCompleted)}
                  onChange={(next) =>
                    onSportFixtureChange?.({ ...(sportFixture || {}), challenges: next })
                  }
                />
              </WidgetErrorBoundary>
              {editMode && selected ? <span className="atm-layer-label">Défis</span> : null}
              {handles}
            </div>
          );
        }

        if (item.type === 'gtg') {
          const gtg = sportBundle?.gtg || (item.props?.demoMode ? sportFixture?.gtg : null);
          const auth = sportBundle?.auth || { canMutate: false };
          return (
            <div key={layerKey} {...common}>
              {dragHandle}
              <WidgetErrorBoundary label="GTG">
                <AtmosphereGtgWidget
                  gtg={gtg}
                  auth={auth}
                  surface={item.props?.surface || 'glass'}
                  onChange={(next) => onSportFixtureChange?.({ ...(sportFixture || {}), gtg: next })}
                />
              </WidgetErrorBoundary>
              {editMode && selected ? <span className="atm-layer-label">GTG</span> : null}
              {handles}
            </div>
          );
        }

        if (item.type === 'unlockButton') {
          const appearance = resolveUnlockAppearance({
            ...(unlockAppearance || {}),
            ...(item.props?.appearance || {}),
            modelId: item.props?.modelId || item.variant || unlockAppearance?.modelId || 'U02'
          });
          return (
            <div key={layerKey} {...common}>
              {dragHandle}
              <WidgetErrorBoundary label="Déverrouiller">
                <UnlockButton
                  appearance={appearance}
                  editMode={editMode}
                  previewOnly={unlockPreviewOnly || Boolean(item.props?.previewOnly)}
                  appLock={appLock}
                  isAuthenticated={isAuthenticated}
                  onRequireAuth={onRequireAuth}
                  ready={unlockReady}
                  intent={unlockIntent}
                />
              </WidgetErrorBoundary>
              {editMode && selected ? <span className="atm-layer-label">Déverrouiller</span> : null}
              {handles}
            </div>
          );
        }

        if (item.props?.demo) {
          return (
            <div key={layerKey} {...common}>
              {dragHandle}
              <div className="atm-demo-widget">
                <strong>{item.type}</strong>
                <span>Emplacement démo</span>
              </div>
              {handles}
            </div>
          );
        }

        return (
          <div key={layerKey} {...common}>
            {dragHandle}
            <div className="atm-demo-widget">{item.type}</div>
            {handles}
          </div>
        );
      })}
    </div>
  );

  if (!faithful) return canvas;

  return (
    <div
      className="atm-stage-host"
      data-preview="faithful"
      style={{
        '--atm-logical-w': `${Math.round(logicalViewport.w)}px`,
        '--atm-logical-h': `${Math.round(logicalViewport.h)}px`,
        '--atm-stage-scale': String(stageScale)
      }}
    >
      <div className="atm-stage-logical">{canvas}</div>
    </div>
  );
}
