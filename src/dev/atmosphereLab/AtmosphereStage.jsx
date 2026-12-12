import React, { useCallback, useRef } from 'react';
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

const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

/**
 * Rendu fidèle d'une scène (édition ou immersif).
 * editMode: sélection, drag, resize — interactions média neutralisées.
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
  onOpenMediaConnection = null,
  unlockAppearance = null,
  appLock = null,
  isAuthenticated = true,
  onRequireAuth = null,
  unlockPreviewOnly = false
}) {
  const dragRef = useRef(null);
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

  const beginDrag = useCallback(
    (e, item) => {
      if (!editMode || item.locked || item.type === 'edge' || item.type === 'background') return;
      e.preventDefault();
      e.stopPropagation();
      onSelectItem?.(item.id);
      const canvas = stageRef?.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      dragRef.current = {
        mode: 'move',
        id: item.id,
        startX: e.clientX,
        startY: e.clientY,
        origX: item.x,
        origY: item.y,
        w: rect.width,
        h: rect.height
      };
      const onMove = (ev) => {
        const d = dragRef.current;
        if (!d || d.mode !== 'move') return;
        const dx = (ev.clientX - d.startX) / d.w;
        const dy = (ev.clientY - d.startY) / d.h;
        onMoveItem?.(d.id, {
          x: Math.min(1, Math.max(0, d.origX + dx)),
          y: Math.min(1, Math.max(0, d.origY + dy))
        });
      };
      const onUp = () => {
        dragRef.current = null;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [editMode, onMoveItem, onSelectItem, stageRef]
  );

  const beginResize = useCallback(
    (e, item, handle) => {
      if (!editMode || item.locked) return;
      e.preventDefault();
      e.stopPropagation();
      const canvas = stageRef?.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      dragRef.current = {
        mode: 'resize',
        id: item.id,
        handle,
        startX: e.clientX,
        startY: e.clientY,
        origX: item.x,
        origY: item.y,
        origW: item.w,
        origH: item.h,
        minW: item.minW ?? 0.08,
        minH: item.minH ?? 0.06,
        maxW: item.maxW ?? 0.95,
        maxH: item.maxH ?? 0.9,
        w: rect.width,
        h: rect.height
      };
      const onMove = (ev) => {
        const d = dragRef.current;
        if (!d || d.mode !== 'resize') return;
        const dx = (ev.clientX - d.startX) / d.w;
        const dy = (ev.clientY - d.startY) / d.h;
        let { origX: x, origY: y, origW: w, origH: h } = d;
        const ax = item.anchor?.x === 'left' ? 0 : item.anchor?.x === 'right' ? 1 : 0.5;
        const ay = item.anchor?.y === 'top' ? 0 : item.anchor?.y === 'bottom' ? 1 : 0.5;
        // Work in top-left space then convert back to anchored center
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
        x = left + w * ax;
        y = top + h * ay;
        onResizeItem?.(d.id, { x, y, w, h });
      };
      const onUp = () => {
        dragRef.current = null;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [editMode, onResizeItem, stageRef]
  );

  return (
    <div
      className="atm-stage-canvas"
      ref={stageRef}
      data-edit={editMode ? '1' : '0'}
      onMouseDown={() => {
        if (editMode) onSelectItem?.(null);
      }}
    >
      {backgroundNode}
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
          onMouseDown: (e) => {
            if (!editMode) return;
            beginDrag(e, item);
          }
        };

        const handles =
          editMode && selected && !item.locked && item.type !== 'edge' ? (
            <div className="atm-resize-handles" aria-hidden>
              {HANDLES.map((h) => (
                <span
                  key={h}
                  className={`atm-handle atm-handle-${h}`}
                  onMouseDown={(e) => beginResize(e, item, h)}
                />
              ))}
              <span className="atm-layer-size">
                {Math.round(item.w * 100)}×{Math.round(item.h * 100)}
              </span>
            </div>
          ) : null;

        if (item.type === 'edge') {
          return (
            <div key={layerKey} {...common}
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
              />
            </div>
          );
        }

        if (item.type === 'clock') {
          return (
            <div key={layerKey} {...common}
              className={`${common.className || ''} atm-layer-fill`.trim()}
              data-sizing={getSizingContract('clock').resizePolicy}
            >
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
            <div key={layerKey} {...common}
              className={`${common.className || ''} atm-layer-fill`.trim()}
              data-sizing={getSizingContract('date').resizePolicy}
            >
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
                localLrcText={item.props?.localLrcText || ''}
                emptyMode={item.props?.emptyMode || 'hide'}
                userOffsetMs={item.props?.userOffsetMs || 0}
                showPrevNext={item.props?.showPrevNext !== false}
                lineCount={item.props?.maxLines || item.props?.lineCount || 5}
                transitionMs={item.props?.transitionMs ?? 120}
                reducedMotion={scene?.motion?.reduced}
                visible={item.visible !== false}
                onDiag={lyricsDiagSink}
                color={item.props?.color || palette?.text}
                preferredCandidateId={item.props?.preferredCandidateId}
                fitMode={sp.fitMode || 'auto'}
                fontSizePx={sp.fontSizePx}
                fontFamily={sp.fontFamily}
                contrastMode={item.props?.contrastMode || 'adaptive'}
              />
              {editMode && selected ? <span className="atm-layer-label">Paroles</span> : null}
              {handles}
            </div>
          );
        }

        if (item.type === 'coverFlow') {
          const hist = coverHistory || [];
          const hideSolo =
            item.props?.hideWhenSingle && hist.length <= 1 && !editMode;
          if (hideSolo) return null;
          return (
            <div key={layerKey} {...common}>
              <CoverFlow
                items={hist}
                activeHash={mediaState?.thumbnailHash}
                mode={item.props?.mode || (hist.length <= 1 ? 'solo' : 'flow')}
              />
              {editMode && selected ? <span className="atm-layer-label">Cover Flow</span> : null}
              {handles}
            </div>
          );
        }

        if (item.type === 'calendar') {
          return (
            <div key={layerKey} {...common}>
              <WidgetErrorBoundary label="Calendrier">
                <AtmosphereCalendarWidget
                  sportBundle={sportBundle}
                  demoMode={Boolean(item.props?.demoMode)}
                  view={item.props?.view || 'sport'}
                  monthCount={item.props?.monthCount || 1}
                  surface={item.props?.surface || 'glass'}
                  statsMode={item.props?.statsMode || 'sessions'}
                  emptyPolicy={item.props?.emptyPolicy || 'compact'}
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
              <WidgetErrorBoundary label="Séance">
                <AtmosphereSessionWidget
                  session={session}
                  auth={auth}
                  sportBundle={sportBundle}
                  availability={sportBundle?.availability}
                  emptyPolicy={item.props?.emptyPolicy || 'compact'}
                  surface={item.props?.surface || 'glass'}
                  detail={item.props?.detail || 'auto'}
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
              <WidgetErrorBoundary label="Déverrouiller">
                <UnlockButton
                  appearance={appearance}
                  editMode={editMode}
                  previewOnly={unlockPreviewOnly || Boolean(item.props?.previewOnly)}
                  appLock={appLock}
                  isAuthenticated={isAuthenticated}
                  onRequireAuth={onRequireAuth}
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
            <div className="atm-demo-widget">{item.type}</div>
            {handles}
          </div>
        );
      })}
    </div>
  );
}
