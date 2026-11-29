import React, { useEffect, useRef, useState } from 'react';
import { TYPEWRITER_DEFAULTS } from './sequences';
import { resolveLineWords, snapshotAt, visibleWordText } from './wordTimeline';

/** Delay marker (API compatible référence). */
export function TypeDelay({ ms }) {
  return null;
}
TypeDelay.__trinityDelay = true;

function sampleDelay(avg, std) {
  let n = 0;
  for (let i = 0; i < 12; i += 1) n += Math.random();
  return Math.max(0, Math.round((n - 6) * std + avg));
}

function lineHasAbsoluteWords(line) {
  return Array.isArray(line?.words) && line.words.length > 0;
}

function sequenceUsesClock(lines) {
  return (lines || []).some(
    (l) => lineHasAbsoluteWords(l) || l?.atMs != null || l?.endMs != null
  );
}

/**
 * Moteur d'écriture progressive.
 * Mode horloge (préféré) : l'état visuel = f(audio.currentTime) via rAF —
 * aucun délai cumulatif, reprise immédiate après pause / lag navigateur.
 * Mode legacy : délais caractères (sans getMediaTime ou sans repères absolus).
 */
export default function Typewriter({
  lines,
  children,
  avgTypingDelay = TYPEWRITER_DEFAULTS.avgTypingDelay,
  stdTypingDelay = TYPEWRITER_DEFAULTS.stdTypingDelay,
  onTypingDone,
  reducedMotion = false,
  className = 'Typist',
  getMediaTime = null,
  isMediaPaused = null,
  syncOffsetMs = 0,
}) {
  const doneRef = useRef(onTypingDone);
  doneRef.current = onTypingDone;
  const finishedOnceRef = useRef(false);

  const [nodes, setNodes] = useState([]);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    finishedOnceRef.current = false;
    setFinished(false);
    setNodes([]);

    let cancelled = false;
    const sequence = Array.isArray(lines) ? lines : null;

    if (!sequence) {
      setFinished(true);
      doneRef.current?.();
      return undefined;
    }

    if (reducedMotion) {
      setNodes(sequence.map((line, i) => renderLine(line, line.text || fullLineText(line), i)));
      setFinished(true);
      doneRef.current?.();
      return undefined;
    }

    const useClock =
      typeof getMediaTime === 'function' && sequenceUsesClock(sequence);

    if (useClock) {
      let raf = 0;
      let lastSig = '';
      const tick = () => {
        if (cancelled) return;
        // Pause média : figer l'affichage (pas de rattrapage lettre à lettre ensuite)
        if (typeof isMediaPaused === 'function' && isMediaPaused()) {
          raf = requestAnimationFrame(tick);
          return;
        }
        const tMs = (getMediaTime() || 0) * 1000;
        const snap = snapshotAt(sequence, tMs, syncOffsetMs);
        // Signature : n'appeler setState que si le texte visible change
        // (évite lag React / dérive perceptuelle sous charge CPU)
        const sig = `${Math.round(tMs / 16)}|${(snap.texts || []).join('\u0001')}`;
        if (sig !== lastSig) {
          lastSig = sig;
          const built = sequence.map((line, i) => {
            if (line.image || line.imageUrl) {
              const show =
                line.atMs == null ||
                tMs - (Number(syncOffsetMs) || 0) >= line.atMs;
              return show ? renderLine(line, null, i) : null;
            }
            if (line.delayMs != null && !line.text && !line.words) return null;
            const text = snap.texts[i] ?? '';
            if (!text) return null;
            return renderLine(line, text, i);
          });
          setNodes(built.filter(Boolean));
        }
        if (snap.done && !finishedOnceRef.current) {
          finishedOnceRef.current = true;
          setFinished(true);
          doneRef.current?.();
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => {
        cancelled = true;
        cancelAnimationFrame(raf);
      };
    }

    // —— Legacy : délais (pas d'horloge / pas de mots absolus) ——
    const timers = [];
    const wait = async (ms) => {
      const target = Math.max(0, ms + (Number(syncOffsetMs) || 0));
      if (target <= 0) return;
      const start = performance.now();
      while (!cancelled) {
        if (typeof isMediaPaused === 'function' && isMediaPaused()) {
          await new Promise((r) => {
            timers.push(setTimeout(r, 40));
          });
          continue;
        }
        if (performance.now() - start >= target) break;
        await new Promise((r) => {
          timers.push(setTimeout(r, 16));
        });
      }
    };

    (async () => {
      const built = [];
      for (let i = 0; i < sequence.length; i += 1) {
        if (cancelled) return;
        const line = sequence[i];

        if (line.atMs != null && typeof getMediaTime === 'function') {
          while (!cancelled) {
            const t = (getMediaTime() || 0) * 1000;
            if (t + 30 >= line.atMs + (Number(syncOffsetMs) || 0)) break;
            await wait(30);
          }
        }

        if (line.delayMs != null && !line.text && !line.image && !line.imageUrl) {
          await wait(line.delayMs);
          continue;
        }

        if (line.image || line.imageUrl) {
          built.push(renderLine(line, null, i));
          setNodes([...built]);
          if (line.delayMs) await wait(line.delayMs);
          continue;
        }

        if (line.text) {
          let acc = '';
          const key = `t-${i}`;
          const perChar =
            line.durationMs != null && line.text.length
              ? Math.max(8, Math.round(line.durationMs / line.text.length))
              : null;
          for (const ch of line.text) {
            if (cancelled) return;
            while (typeof isMediaPaused === 'function' && isMediaPaused() && !cancelled) {
              await wait(40);
            }
            acc += ch;
            const el = (
              <p key={key} className={line.className || ''}>
                {acc}
              </p>
            );
            const idx = built.findIndex((n) => n?.key === key);
            if (idx >= 0) built[idx] = el;
            else built.push(el);
            setNodes([...built]);
            await wait(
              perChar ?? sampleDelay(avgTypingDelay, stdTypingDelay)
            );
          }
          if (line.delayMs) await wait(line.delayMs);
        }
      }

      if (!cancelled) {
        setFinished(true);
        doneRef.current?.();
      }
    })();

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [
    lines,
    avgTypingDelay,
    stdTypingDelay,
    reducedMotion,
    getMediaTime,
    isMediaPaused,
    syncOffsetMs,
  ]);

  if (!lines) {
    return <div className={className}>{children}</div>;
  }

  if (reducedMotion || (finished && !sequenceUsesClock(lines))) {
    return (
      <div className={className}>
        {lines.map((line, i) => renderLine(line, fullLineText(line), i))}
      </div>
    );
  }

  return <div className={className}>{nodes}</div>;
}

function fullLineText(line) {
  if (line.text != null) return line.text;
  if (Array.isArray(line.words)) return line.words.map((w) => w.t ?? w.text ?? '').join('');
  return '';
}

function renderLine(line, text, i) {
  if (line.image || line.imageUrl) {
    return (
      <img
        key={`img-${i}`}
        src={line.imageUrl || ''}
        alt={line.alt || ''}
        className={line.className || ''}
      />
    );
  }
  if (text != null || line.text != null) {
    return (
      <p key={`t-${i}`} className={line.className || ''}>
        {text ?? line.text}
      </p>
    );
  }
  return null;
}

/** Preview helper for SyncLab — même interpolation que le moteur live. */
export function previewTextAt(lines, tMs, syncOffsetMs = 0) {
  const snap = snapshotAt(lines || [], tMs, syncOffsetMs);
  return snap;
}

export { resolveLineWords, visibleWordText };

Typewriter.Delay = TypeDelay;
