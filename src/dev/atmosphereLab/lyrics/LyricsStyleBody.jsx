/**
 * Rendu des styles paroles regroupés (compact/minimal, monumental, flow-like,
 * echo, karaoke, spread, typewriter). lyricsEngine + Playback Clock restent amont.
 */
import React from 'react';

export default function LyricsStyleBody({
  styleModel,
  flashGen,
  text,
  words,
  showSec,
  resolved,
  fit,
  doc,
  windowLines,
  idx,
  opacitySecondary,
  blurSecondary,
  prevOpacity = null,
  nextOpacity = null,
  secondaryScale = 0.82,
  reducedMotion,
  setBrowseIndex,
  browseIndex,
  followLive
}) {
  const prevOp = prevOpacity != null ? prevOpacity : opacitySecondary;
  const nextOp = nextOpacity != null ? nextOpacity : opacitySecondary;
  return (
    <>
      {(styleModel === 'compact' || styleModel === 'minimal') && (
        <div className={`atm-lyrics-${styleModel}`} key={flashGen}>
          <p className="atm-lyrics-active">{text}</p>
        </div>
      )}

      {styleModel === 'monumental' && (
        <div className="atm-lyrics-monumental" key={flashGen}>
          {showSec && resolved.prev?.text ? (
            <p
              className="atm-lyrics-sec atm-lyrics-prev"
              style={{
                fontSize: fit.secondaryPx * secondaryScale,
                opacity: prevOp,
                color: 'var(--atm-lyrics-secondary)'
              }}
            >
              {resolved.prev.text}
            </p>
          ) : null}
          <p className="atm-lyrics-active">{text}</p>
          {showSec && resolved.next?.text ? (
            <p
              className="atm-lyrics-sec atm-lyrics-next"
              style={{
                fontSize: fit.secondaryPx * secondaryScale,
                opacity: nextOp,
                color: 'var(--atm-lyrics-secondary)'
              }}
            >
              {resolved.next.text}
            </p>
          ) : null}
        </div>
      )}

      {['flow', 'scroll', 'cinema', 'editorial'].includes(styleModel) && (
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

      {styleModel === 'editorial-serif' && (
        <div className="atm-lyrics-editorial-serif" key={flashGen}>
          {showSec && resolved.prev?.text ? (
            <p className="atm-lyrics-sec atm-lyrics-prev" style={{ fontSize: fit.secondaryPx }}>
              {resolved.prev.text}
            </p>
          ) : null}
          <p className="atm-lyrics-active atm-lyrics-editorial-lead">{text}</p>
          {showSec && resolved.next?.text ? (
            <p className="atm-lyrics-sec atm-lyrics-next" style={{ fontSize: fit.secondaryPx }}>
              {resolved.next.text}
            </p>
          ) : null}
        </div>
      )}

      {styleModel === 'fisheye' && (
        <div className="atm-lyrics-fisheye" key={flashGen}>
          <p className="atm-lyrics-active">{text}</p>
        </div>
      )}

      {styleModel === 'neon' && (
        <div className="atm-lyrics-neon" key={flashGen}>
          <p className="atm-lyrics-active" data-neon="1">
            {text}
          </p>
        </div>
      )}

      {styleModel === 'chromatic' && (
        <div className="atm-lyrics-chromatic" key={flashGen}>
          <p className="atm-lyrics-active" data-chromatic="1" data-text={text}>
            {text}
          </p>
        </div>
      )}

      {styleModel === 'floating-words' && (
        <div className="atm-lyrics-floating-words" key={flashGen}>
          {words.map((w, i) => (
            <span
              key={`${flashGen}-fw-${i}-${w}`}
              className="atm-lyrics-float-word"
              style={{
                animationDelay: reducedMotion ? '0ms' : `${Math.min(i * 55, 360)}ms`,
                ['--fw-x']: `${((i * 17) % 24) - 12}px`,
                ['--fw-y']: `${((i * 11) % 18) - 8}px`
              }}
            >
              {w}
            </span>
          ))}
        </div>
      )}

      {browseIndex != null ? (
        <button type="button" className="atm-lyrics-follow" onClick={followLive}>
          Revenir au live
        </button>
      ) : null}
    </>
  );
}
