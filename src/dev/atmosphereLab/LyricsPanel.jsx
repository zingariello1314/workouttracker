import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  buildTrackKey,
  parseLrcDocument,
  pickBestLyricCandidate,
  plainLyricsDocument,
  resolveActiveLyric
} from './lyricsEngine';
import { resolveLyricsFitPolicy } from './textFit';
import { resolveLyricsAppearance, SAFE_LYRIC_TEXT } from './lyricsStylePrefs';

/**
 * Paroles A2C / R022 LOT B — sync logique ≠ présentation.
 * Recherche : trackKey + allowExternal + autoSync / searchNonce uniquement
 * (jamais resize / style / surface).
 */
export default function LyricsPanel({
  model = 'monumental',
  positionMs = null,
  timelineReliable = false,
  playing = false,
  trackGeneration = '',
  title = '',
  artist = '',
  album = '',
  durationMs = null,
  allowExternal = false,
  autoSync = true,
  searchNonce = 0,
  visible = true,
  localLrcText = '',
  emptyMode = 'hide',
  userOffsetMs = 0,
  showPrevNext = true,
  lineCount = 5,
  align = 'center',
  opacityActive = 1,
  opacitySecondary = 0.38,
  blurSecondary = 0.4,
  fontSizePx = null,
  transitionMs = 120,
  reducedMotion = false,
  manualBrowse = false,
  onDiag = null,
  color = null,
  colorActive = null,
  colorSecondary = null,
  preferredCandidateId = null,
  fitMode = 'auto',
  fontFamily = null,
  fontWeight = null,
  lineHeight = null,
  letterSpacing = null,
  contrastMode = 'adaptive',
  surfaceOpacity = null,
  surfaceBlur = null,
  surfaceColor = null,
  surfaceRadius = null,
  palette = null
}) {
  const rootRef = useRef(null);
  const [boxSize, setBoxSize] = useState({ w: 0, h: 0 });
  const [doc, setDoc] = useState(() =>
    localLrcText
      ? parseLrcDocument(localLrcText, { source: 'local', trackKey: '' })
      : { kind: 'none', lines: [], offsetMs: 0, source: 'none', generation: 0, trackKey: '' }
  );
  const [status, setStatus] = useState('idle');
  const [matchNote, setMatchNote] = useState('');
  const [candidates, setCandidates] = useState([]);
  const [browseIndex, setBrowseIndex] = useState(null);
  const [renderedIndex, setRenderedIndex] = useState(-1);
  const [flashGen, setFlashGen] = useState(0);
  const styleModel = model === 'scroll' ? 'flow' : model === 'editorial' ? 'cinema' : model;
  const genRef = useRef(0);
  const cancelAnimRef = useRef(0);
  const lastLogicalChangeRef = useRef(0);
  const lastVisualChangeRef = useRef(0);
  const cancelledTransitionsRef = useRef(0);
  const candidatesRef = useRef([]);
  const trackKey = trackGeneration || buildTrackKey({ title, artist, album, durationMs });

  // Resize → fit only (never search)
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (!cr) return;
      setBoxSize((prev) =>
        Math.abs(prev.w - cr.width) < 1 && Math.abs(prev.h - cr.height) < 1
          ? prev
          : { w: cr.width, h: cr.height }
      );
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const emptyDoc = useCallback(
    (source, generation) => ({
      kind: 'none',
      lines: [],
      offsetMs: 0,
      source,
      generation,
      trackKey
    }),
    [trackKey]
  );

  const applyLrclibRow = useCallback(
    (chosen, g) => {
      if (!chosen) {
        setDoc(emptyDoc('lrclib', g));
        setStatus('empty');
        return;
      }
      if (chosen.syncedLyrics) {
        setDoc(
          parseLrcDocument(chosen.syncedLyrics, {
            source: 'lrclib',
            generation: g,
            trackKey
          })
        );
        setStatus('synced');
      } else if (chosen.plainLyrics) {
        setDoc(plainLyricsDocument(chosen.plainLyrics, { source: 'lrclib', generation: g, trackKey }));
        setStatus('plain');
      } else {
        setDoc(emptyDoc('lrclib', g));
        setStatus('empty');
      }
    },
    [emptyDoc, trackKey]
  );

  // Track change: drop previous lyrics immediately (no stale lines)
  useEffect(() => {
    setBrowseIndex(null);
    setRenderedIndex(-1);
    cancelledTransitionsRef.current = 0;
    if (!localLrcText) {
      genRef.current += 1;
      setDoc(emptyDoc('none', genRef.current));
      setCandidates([]);
      candidatesRef.current = [];
      setMatchNote('');
      setStatus(allowExternal ? 'idle' : 'idle');
    }
  }, [trackKey]); // eslint-disable-line react-hooks/exhaustive-deps -- intentional: identity only

  // Local LRC (priority over LRCLIB)
  useEffect(() => {
    if (!localLrcText) return;
    genRef.current += 1;
    const g = genRef.current;
    setDoc(parseLrcDocument(localLrcText, { source: 'local', generation: g, trackKey }));
    setStatus('local');
    setBrowseIndex(null);
    setCandidates([]);
    candidatesRef.current = [];
  }, [localLrcText, trackKey]);

  // External LRCLIB — deps = track + consent + auto/manual trigger only
  useEffect(() => {
    if (localLrcText) return undefined;
    if (!allowExternal) {
      setDoc(emptyDoc('none', genRef.current));
      setStatus('idle');
      return undefined;
    }
    const manual = Number(searchNonce) > 0;
    if (!autoSync && !manual) {
      setStatus('idle');
      return undefined;
    }
    if (!title || !artist) {
      setDoc(emptyDoc('none', genRef.current));
      setStatus('idle');
      return undefined;
    }

    genRef.current += 1;
    const g = genRef.current;
    let cancelled = false;
    const ctrl = new AbortController();
    setStatus('searching');
    setDoc(emptyDoc('none', g));
    const q = new URLSearchParams({ track_name: title, artist_name: artist });
    fetch(`https://lrclib.net/api/search?${q}`, {
      signal: ctrl.signal,
      headers: {
        'Lrclib-Client': 'MomentumAtmosphere/A2 (local lab; https://github.com/local/momentum)'
      }
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => {
        if (cancelled || g !== genRef.current) return;
        const { pick, ranked, rejected, reason } = pickBestLyricCandidate(rows, {
          title,
          artist,
          album,
          durationMs
        });
        const mapped = (ranked || []).slice(0, 8).map((r, i) => ({
          id: String(r.row?.id ?? r.row?.trackName ?? i),
          title: r.row?.trackName || r.row?.name || '',
          artist: r.row?.artistName || '',
          album: r.row?.albumName || '',
          duration: r.row?.duration ?? null,
          score: r.score,
          synced: Boolean(r.row?.syncedLyrics),
          row: r.row
        }));
        setCandidates(mapped);
        candidatesRef.current = mapped;
        setMatchNote(ranked?.[0] ? `score=${ranked[0].score} ${ranked[0].note}` : reason || '');
        let chosen = pick;
        if (preferredCandidateId && ranked?.length) {
          const pref = ranked.find(
            (r) => String(r.row?.id ?? r.row?.trackName) === String(preferredCandidateId)
          );
          if (pref) chosen = pref.row;
        }
        if (!chosen || (rejected && !preferredCandidateId)) {
          setDoc(emptyDoc('lrclib', g));
          setStatus(rejected ? 'rejected' : 'empty');
          return;
        }
        applyLrclibRow(chosen, g);
      })
      .catch(() => {
        if (!cancelled && g === genRef.current) setStatus('error');
      });
    return () => {
      cancelled = true;
      ctrl.abort();
    };
    // Intentionally exclude preferredCandidateId, boxSize, style props — see next effect
  }, [
    allowExternal,
    autoSync,
    searchNonce,
    title,
    artist,
    album,
    durationMs,
    localLrcText,
    trackKey,
    emptyDoc,
    applyLrclibRow
  ]);

  // Preferred candidate: re-pick from cached results (no new network search)
  useEffect(() => {
    if (!preferredCandidateId || localLrcText) return;
    const list = candidatesRef.current;
    if (!list?.length) return;
    const hit = list.find((c) => String(c.id) === String(preferredCandidateId));
    if (!hit?.row) return;
    genRef.current += 1;
    applyLrclibRow(hit.row, genRef.current);
  }, [preferredCandidateId, localLrcText, applyLrclibRow]);

  const resolved = useMemo(
    () =>
      resolveActiveLyric(doc, positionMs, {
        userOffsetMs,
        timelineReliable
      }),
    [doc, positionMs, userOffsetMs, timelineReliable]
  );

  // Publish visual index — interruptible, no queue of missed lines
  useEffect(() => {
    if (manualBrowse && browseIndex != null) return undefined;
    const nextIdx = resolved.index;
    if (nextIdx === renderedIndex) return undefined;
    lastLogicalChangeRef.current = performance.now();
    cancelAnimRef.current += 1;
    const token = cancelAnimRef.current;
    const delay = reducedMotion ? 0 : Math.min(transitionMs, 120);
    const id = window.setTimeout(() => {
      if (token !== cancelAnimRef.current) {
        cancelledTransitionsRef.current += 1;
        return;
      }
      setRenderedIndex(nextIdx);
      setFlashGen((x) => x + 1);
      lastVisualChangeRef.current = performance.now();
    }, delay);
    return () => {
      window.clearTimeout(id);
    };
  }, [resolved.index, manualBrowse, browseIndex, renderedIndex, transitionMs, reducedMotion]);

  const displayIndex =
    manualBrowse && browseIndex != null
      ? browseIndex
      : renderedIndex >= 0
        ? renderedIndex
        : resolved.index;

  const activeLine =
    displayIndex >= 0 && doc.lines[displayIndex] ? doc.lines[displayIndex] : resolved.line;

  const appearance = useMemo(
    () =>
      resolveLyricsAppearance({
        contrastMode,
        color,
        colorActive,
        colorSecondary,
        surfaceColor,
        surfaceOpacity,
        surfaceBlur,
        surfaceRadius,
        palette
      }),
    [
      contrastMode,
      color,
      colorActive,
      colorSecondary,
      surfaceColor,
      surfaceOpacity,
      surfaceBlur,
      surfaceRadius,
      palette
    ]
  );

  // Diag callback (no full lyric text)
  useEffect(() => {
    if (!onDiag) return;
    onDiag({
      trackKey,
      status,
      matchNote,
      kind: doc.kind,
      source: doc.source,
      generation: doc.generation,
      lineCount: doc.lines.length,
      fileOffsetMs: doc.offsetMs,
      userOffsetMs,
      positionMs,
      effectivePos: resolved.effectivePos,
      expectedIndex: resolved.index,
      renderedIndex: displayIndex,
      reason: resolved.reason,
      timelineReliable,
      playing,
      hasMedia: Boolean(title || artist),
      candidateCount: candidates.length,
      logicalChangeAt: lastLogicalChangeRef.current,
      visualChangeAt: lastVisualChangeRef.current,
      presentDelayMs:
        lastVisualChangeRef.current && lastLogicalChangeRef.current
          ? Math.max(0, lastVisualChangeRef.current - lastLogicalChangeRef.current)
          : null,
      cancelledTransitions: cancelledTransitionsRef.current,
      nextBoundaryMs: resolved.nextBoundaryMs ?? null,
      candidates: candidates.map(({ id, title: t, artist: a, album: al, duration, score, synced }) => ({
        id,
        title: t,
        artist: a,
        album: al,
        duration,
        score,
        synced
      }))
    });
  }, [
    onDiag,
    trackKey,
    status,
    matchNote,
    doc,
    userOffsetMs,
    positionMs,
    resolved,
    displayIndex,
    timelineReliable,
    playing,
    candidates,
    title,
    artist
  ]);

  const followLive = useCallback(() => setBrowseIndex(null), []);

  const textPreview = activeLine?.text || (resolved.reason === 'interlude' ? '' : '');
  const fit = useMemo(
    () =>
      resolveLyricsFitPolicy({
        activeText: textPreview,
        secondaryTexts: showPrevNext
          ? [resolved.prev?.text, resolved.next?.text].filter(Boolean)
          : [],
        boxW: boxSize.w || 400,
        boxH: boxSize.h || 160,
        mode: fitMode,
        fixedPx: fontSizePx || 28,
        minPx: 13,
        maxPx: fontSizePx || 48,
        fontFamily: fontFamily || undefined,
        fontWeight: fontWeight || undefined
      }),
    [
      textPreview,
      showPrevNext,
      resolved.prev?.text,
      resolved.next?.text,
      boxSize,
      fitMode,
      fontSizePx,
      fontFamily,
      fontWeight
    ]
  );

  if (!visible) return null;

  const hasContent = doc.kind !== 'none' && doc.lines.length > 0;
  if (!hasContent && emptyMode === 'hide' && status !== 'searching') return null;

  const styleVars = {
    color: appearance.activeColor || undefined,
    fontFamily: fontFamily || undefined,
    fontWeight: fontWeight || undefined,
    ['--atm-ly-active']: appearance.activeColor || SAFE_LYRIC_TEXT,
    ['--atm-ly-sec']: appearance.secondaryColor || undefined,
    ['--atm-ly-active-op']: opacityActive,
    ['--atm-ly-sec-op']: opacitySecondary,
    ['--atm-ly-sec-blur']: `${blurSecondary}px`,
    ['--atm-ly-size']: fit.activePx ? `${fit.activePx}px` : fontSizePx ? `${fontSizePx}px` : undefined,
    ['--atm-ly-tr']: reducedMotion ? '0ms' : `${Math.min(transitionMs, 160)}ms`,
    ['--atm-ly-lh']: lineHeight != null ? String(lineHeight) : undefined,
    ['--atm-ly-ls']: letterSpacing != null ? `${letterSpacing}em` : undefined,
    ['--atm-ly-surface']: appearance.surfaceColor || undefined,
    ['--atm-ly-surface-op']: appearance.surfaceOpacity,
    ['--atm-ly-surface-blur']: `${appearance.surfaceBlur}px`,
    ['--atm-ly-surface-radius']: `${appearance.surfaceRadius}px`,
    ['--atm-ly-next']: appearance.nextColor || undefined,
    ['--atm-ly-highlight']: appearance.highlightColor || undefined,
    ['--atm-ly-shadow']: appearance.shadowColor || undefined
  };
  const lyricProbe = {
    'data-position-ms': positionMs == null ? '' : String(Math.round(positionMs)),
    'data-line-index': String(displayIndex),
    'data-track-key': trackKey || '',
    'data-status': status || '',
    'data-palette': palette?.sourceKind || palette?.mode || ''
  };

  if (doc.kind === 'plain') {
    return (
      <div
        ref={rootRef}
        className="atm-lyrics-root" {...lyricProbe}
        data-model={model}
        data-kind="plain"
        data-contrast={appearance.cssContrast}
        data-surface={appearance.surfaceOpacity > 0.01 ? '1' : '0'}
        style={styleVars}
      >
        <div className="atm-lyrics-surface" aria-hidden />
        <div className="atm-lyrics-plain" data-align={align}>
          <p className="atm-lyrics-active" style={{ opacity: opacityActive }}>
            {doc.lines[0]?.text}
          </p>
          <span className="atm-lyrics-badge">Paroles non synchronisées</span>
        </div>
      </div>
    );
  }

  if (!hasContent) {
    if (emptyMode === 'quiet' || status === 'searching') {
      return (
        <div
          ref={rootRef}
          className="atm-lyrics-root" {...lyricProbe}
          data-model={model}
          data-kind="empty"
          data-contrast={appearance.cssContrast}
          data-surface={appearance.surfaceOpacity > 0.01 ? '1' : '0'}
          style={styleVars}
        >
          <div className="atm-lyrics-surface" aria-hidden />
          <div className="atm-lyrics-quiet">{status === 'searching' ? 'Recherche…' : ''}</div>
        </div>
      );
    }
    return null;
  }

  if (!timelineReliable && doc.kind === 'synced') {
    return (
      <div
        ref={rootRef}
        className="atm-lyrics-root" {...lyricProbe}
        data-model={model}
        data-kind="unsynced-wait"
        data-contrast={appearance.cssContrast}
        data-surface={appearance.surfaceOpacity > 0.01 ? '1' : '0'}
        style={styleVars}
      >
        <div className="atm-lyrics-surface" aria-hidden />
        <div className="atm-lyrics-quiet">Timeline indisponible — pas de faux défilement</div>
      </div>
    );
  }

  const idx = displayIndex;
  const windowLines = [];
  const half = Math.max(1, Math.floor(lineCount / 2));
  const flowLike = ['flow', 'scroll', 'cinema', 'editorial'].includes(styleModel);
  if (flowLike) {
    for (let i = Math.max(0, idx - half); i <= Math.min(doc.lines.length - 1, idx + half); i += 1) {
      if (!doc.lines[i].text) continue;
      windowLines.push(i);
    }
  }

  const text = textPreview;
  const words = text ? text.split(/\s+/).filter(Boolean) : [];
  const showSec = showPrevNext && fit.showSecondary;

  return (
    <div
      ref={rootRef}
      className="atm-lyrics-root" {...lyricProbe}
      data-model={styleModel}
      data-align={align}
      data-fit={fit.warnTight ? 'tight' : 'ok'}
      data-contrast={appearance.cssContrast}
      data-surface={appearance.surfaceOpacity > 0.01 ? '1' : '0'}
      data-testid="atmosphere-lyrics"
      style={styleVars}
      onWheel={(e) => {
        if (!manualBrowse && Math.abs(e.deltaY) < 10) return;
        e.preventDefault();
        setBrowseIndex((cur) => {
          const base = cur != null ? cur : Math.max(0, idx);
          return Math.min(doc.lines.length - 1, Math.max(0, base + (e.deltaY > 0 ? 1 : -1)));
        });
      }}
    >
      <div className="atm-lyrics-surface" aria-hidden />

      {(styleModel === 'compact' || styleModel === 'minimal') && (
        <div className={`atm-lyrics-${styleModel}`} key={flashGen}>
          <p className="atm-lyrics-active">{text}</p>
        </div>
      )}

      {styleModel === 'monumental' && (
        <div className="atm-lyrics-monumental" key={flashGen}>
          {showSec && resolved.prev?.text ? (
            <p className="atm-lyrics-sec atm-lyrics-prev" style={{ fontSize: fit.secondaryPx }}>
              {resolved.prev.text}
            </p>
          ) : null}
          <p className="atm-lyrics-active">{text}</p>
          {showSec && resolved.next?.text ? (
            <p className="atm-lyrics-sec atm-lyrics-next" style={{ fontSize: fit.secondaryPx }}>
              {resolved.next.text}
            </p>
          ) : null}
        </div>
      )}

      {flowLike && (
        <div
          className={`atm-lyrics-${styleModel === 'scroll' ? 'flow' : styleModel === 'editorial' ? 'cinema' : styleModel}`}
          key={`flow-${doc.generation}`}
        >
          {windowLines.map((i) => {
            const isActive = i === idx;
            const dist = Math.abs(i - idx);
            return (
              <p
                key={`${doc.generation}-${i}-${doc.lines[i].t}`}
                className={isActive ? 'atm-lyrics-active' : 'atm-lyrics-sec'}
                data-active={isActive ? '1' : '0'}
                data-dist={dist}
                style={
                  !isActive
                    ? {
                        opacity: Math.max(0.12, opacitySecondary * (1 - dist * 0.22)),
                        filter: `blur(${blurSecondary * dist}px)`,
                        transform: `translateY(${(i - idx) * 2}px) scale(${isActive ? 1 : 0.96})`
                      }
                    : undefined
                }
                onClick={() => setBrowseIndex(i)}
              >
                {doc.lines[i].text}
              </p>
            );
          })}
        </div>
      )}

      {styleModel === 'echo' && (
        <div className="atm-lyrics-echo" key={flashGen}>
          <p className="atm-lyrics-echo-ghost" aria-hidden>
            {text}
          </p>
          <p className="atm-lyrics-echo-ghost atm-lyrics-echo-ghost-2" aria-hidden>
            {text}
          </p>
          <p className="atm-lyrics-active">{text}</p>
        </div>
      )}

      {styleModel === 'karaoke' && (
        <div className="atm-lyrics-karaoke" key={flashGen} data-granularity="line">
          <p className="atm-lyrics-active atm-lyrics-karaoke-line">
            <span className="atm-lyrics-karaoke-fill">{text}</span>
          </p>
          <span className="atm-lyrics-badge">Progression de ligne (pas mot-à-mot)</span>
        </div>
      )}

      {styleModel === 'spread' && (
        <div className="atm-lyrics-spread" key={flashGen}>
          {words.map((w, i) => (
            <span
              key={`${flashGen}-${i}-${w}`}
              className="atm-lyrics-spread-word"
              style={{
                fontSize: `${0.85 + (i % 3) * 0.12}em`,
                animationDelay: reducedMotion ? '0ms' : `${Math.min(i * 40, 280)}ms`
              }}
            >
              {w}
            </span>
          ))}
        </div>
      )}

      {styleModel === 'typewriter' && (
        <div className="atm-lyrics-typewriter" key={flashGen}>
          <p className="atm-lyrics-active" data-instant={reducedMotion ? '1' : '0'}>
            {text}
            {!reducedMotion ? <span className="atm-lyrics-caret" aria-hidden /> : null}
          </p>
        </div>
      )}

      {browseIndex != null ? (
        <button type="button" className="atm-lyrics-follow" onClick={followLive}>
          Revenir au live
        </button>
      ) : null}
    </div>
  );
}

export { parseLrcDocument, resolveActiveLyric, findActiveIndex } from './lyricsEngine';

/** Compat A1 — parseLrc(text) → lignes {t,text} */
export function parseLrc(text) {
  return parseLrcDocument(text).lines;
}
