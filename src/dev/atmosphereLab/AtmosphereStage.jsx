import React from 'react';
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
import { guideLineStyle } from './smartGuides.js';
import { HANDLES, useStagePointerGeometry } from './stage/useStagePointerGeometry.js';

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
  onRequestExceptional = null,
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
  unlockForceMode = null,
  unlockStayInPlace = false,
  onUnlockComplete = null,
  studioPreview = 'faithful',
  logicalViewport = null,
  stageScale = 1,
  snapEnabled = true,
  onItemPropsChange = null,
  onGestureStart = null,
  onGestureEnd = null
}) {
  const { guides, beginPointerMove, beginResize } = useStagePointerGeometry({
    editMode,
    stageRef,
    sceneItems: scene?.items || [],
    snapEnabled,
    onSelectItem,
    onMoveItem,
    onResizeItem,
    onGestureStart,
    onGestureEnd
  });
  const items = [...(scene?.items || [])].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
  const labeledFixture =
    typeof window !== 'undefined' && window.__ATM_R035_FIXTURE__?.labeledFixture === true
      ? {
          sourceAppId: 'fixture.r035',
          title: window.__ATM_R035_FIXTURE__.title,
          artist: window.__ATM_R035_FIXTURE__.artist,
          album: window.__ATM_R035_FIXTURE__.album || 'Fixture R035',
          state: 'playing',
          playbackStatus: 'playing',
          hasThumbnail: true,
          thumbnailDataUrl: window.__ATM_R035_FIXTURE__.thumbnailDataUrl || '/wallpaper-bank/thumbs/w264.webp',
          thumbnailHash: 'r035-fixture',
          controls: { play: false, pause: false, next: false, previous: false, seek: false },
          positionMs: 112000,
          durationMs: 150000,
          timelineReliable: true,
          labeledFixture: true
        }
      : null;
  const mediaState = labeledFixture
    ? labeledFixture
    : previewPlayback
      ? {
          ...(selectedMedia || {}),
          state: previewPlayback === 'stopped' ? 'paused' : previewPlayback,
          title: selectedMedia?.title || 'Aperçu démo',
          artist: selectedMedia?.artist || 'Scene Studio',
          controls: {}
        }
      : selectedMedia;

  const faithful = editMode && studioPreview === 'faithful' && logicalViewport?.w && logicalViewport?.h;

  const canvas = (
    <div
      className="atm-stage-canvas"
      ref={stageRef}
      data-edit={editMode ? '1' : '0'}
      data-preview={studioPreview}
      onPointerDown={(e) => {
        if (!editMode) return;
        // Clic vide / fond / calques décoratifs pass-through → désélection (IAE-01)
        const t = e.target;
        const onWidget = Boolean(
          t?.closest?.('.atm-layer') && !t?.closest?.('[data-hit="passthrough"]')
        );
        if (onWidget) return;
        if (
          t === e.currentTarget ||
          t?.dataset?.hit === 'passthrough' ||
          t?.classList?.contains?.('atm-edge') ||
          t?.classList?.contains?.('atm-bg') ||
          t?.closest?.('.atm-bg') ||
          t?.closest?.('[data-hit="passthrough"]') ||
          t?.closest?.('[data-testid="atm-wallpaper"]')
        ) {
          onSelectItem?.(null);
        }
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
          const geomMode = item.props?.geometryMode === 'local-frame' ? 'local-frame' : 'scene-perimeter';
          const placement = item.props?.layerPlacement === 'front' ? 'front' : 'behind';
          const fullBleed = geomMode === 'scene-perimeter';
          return (
            <div
              key={layerKey}
              {...common}
              data-hit="passthrough"
              data-edge-geom={geomMode}
              data-edge-place={placement}
              className={`${common.className || ''} atm-layer-edge`.trim()}
              style={{
                ...style,
                ...(fullBleed
                  ? {
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      left: 0,
                      top: 0,
                      transform: 'none'
                    }
                  : {}),
                overflow: 'visible',
                // IAE-01 — jamais bloquer désélection / hit-testing ; sélection via panneau Calques
                pointerEvents: 'none',
                /* behind = ambiance sous contenus ; front = volontaire au-dessus */
                zIndex:
                  placement === 'behind'
                    ? Math.min(item.zIndex || 1, 2)
                    : Math.max(Number(item.zIndex) || 0, 40)
              }}
            >
              <EdgeLighting
                enabled={item.visible !== false}
                style={item.props?.style || 'ambient'}
                intensity={item.props?.intensity ?? 0.62}
                speed={item.props?.speed ?? 1}
                width={item.props?.width ?? 48}
                color={palette?.luminous || palette?.accent}
                audioLevel={audioLevel}
                bands={audioBands}
                visible={pageVisible}
                reducedMotion={scene?.motion?.reduced}
                motionProfile={scene?.motion?.profile || 'balanced'}
                sourceLabel={audioSourceLabel}
                attackMs={item.props?.attackMs ?? 90}
                releaseMs={item.props?.releaseMs ?? 420}
                diffusion={item.props?.diffusion ?? 0.55}
                spatial={item.props?.spatial ?? 0.45}
                silenceThreshold={item.props?.silenceThreshold ?? 0.045}
                depth={item.props?.depth ?? 0.55}
                musicalSensitivity={item.props?.musicalSensitivity ?? 0.75}
                zoneMask={item.props?.zoneMask || 'full'}
                zoneWeights={item.props?.zoneWeights || null}
                geometryMode={geomMode}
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
                fontFamily={item.props?.fontFamily || null}
                fontWeight={item.props?.fontWeight ?? null}
                letterSpacing={item.props?.letterSpacing ?? null}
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
                fontFamily={item.props?.fontFamily || null}
                fontWeight={item.props?.fontWeight ?? null}
                letterSpacing={item.props?.letterSpacing ?? null}
                lineHeight={item.props?.lineHeight ?? null}
                typographyMode={item.props?.typographyMode || 'auto'}
                opacity={item.props?.opacity ?? 1}
                color={item.props?.color || null}
                align={item.props?.align || 'center'}
                uppercase={item.props?.uppercase !== false}
                fillBox={item.props?.typographyMode === 'manual' ? false : item.props?.fillBox !== false}
                wrapMode={item.props?.wrapMode || 'nowrap'}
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
                  bridgeMode={labeledFixture || previewPlayback ? 'mock' : bridgeMode}
                  controlAllowed={editMode || previewPlayback || labeledFixture ? false : controlAllowed}
                  onCommand={editMode || previewPlayback || labeledFixture ? undefined : onCommand}
                  onRequestConsent={onRequestConsent}
                  timeline={
                    labeledFixture
                      ? { positionMs: labeledFixture.positionMs, durationMs: labeledFixture.durationMs, reliable: true }
                      : timeline
                  }
                  onSeek={editMode || previewPlayback || labeledFixture ? null : (ms) => onCommand?.('seek', ms)}
                  lastCommandError={editMode ? null : lastCommandError}
                  onOpenConnection={onOpenMediaConnection}
                  audioLevel={audioLevel}
                  audioBands={audioBands}
                  material={item.props?.material || null}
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
                  userOffsetMs={item.props?.userOffsetMs ?? 0}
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
                  fontFamily={sp.fontFamily || item.props?.fontFamily || null}
                  fontWeight={item.props?.fontWeight ?? sp.fontWeight}
                  lineHeight={item.props?.lineHeight ?? sp.lineHeight}
                  letterSpacing={item.props?.letterSpacing ?? sp.letterSpacing}
                  contrastMode={item.props?.contrastMode || sp.contrastMode || 'adaptive'}
                  opacityActive={item.props?.opacityActive ?? sp.opacityActive ?? 1}
                  opacitySecondary={item.props?.opacitySecondary ?? sp.opacitySecondary ?? 0.55}
                  prevOpacity={item.props?.prevOpacity ?? sp.prevOpacity}
                  nextOpacity={item.props?.nextOpacity ?? sp.nextOpacity}
                  secondaryScale={item.props?.secondaryScale ?? sp.secondaryScale ?? 0.82}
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
                motionProfile={scene?.motion?.profile || 'balanced'}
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
                  markersMode={item.props?.markersMode || 'standard'}
                  onMonthCountChange={
                    editMode ? (n) => onItemPropsChange?.(item.id, { monthCount: n }) : null
                  }
                  onHeaderModeChange={
                    editMode ? (m) => onItemPropsChange?.(item.id, { headerMode: m }) : null
                  }
                  onMarkersModeChange={
                    editMode ? (m) => onItemPropsChange?.(item.id, { markersMode: m }) : null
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
                  onRequestExceptional={onRequestExceptional}
                />
              </WidgetErrorBoundary>
              {editMode && selected ? <span className="atm-layer-label">Séance</span> : null}
              {handles}
            </div>
          );
        }

        if (item.type === 'challenges') {
          // Fixture prioritaire après mutation isolée (évite rejeu sur snapshot bundle stale).
          const challenges =
            (Array.isArray(sportFixture?.challenges) && sportFixture.challenges.length
              ? sportFixture.challenges
              : null) ||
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
                  onUnlocked={onUnlockComplete}
                  ready={unlockReady}
                  intent={unlockIntent}
                  forceMode={unlockForceMode}
                  stayInPlace={unlockStayInPlace}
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
