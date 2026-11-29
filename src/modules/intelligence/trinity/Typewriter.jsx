import React, { useEffect, useRef, useState } from 'react';
import { TYPEWRITER_DEFAULTS } from './sequences';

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

/**
 * @typedef {{ text?: string, className?: string, delayMs?: number, image?: string, alt?: string, imageUrl?: string }} TypeLine
 */

/**
 * Moteur d'écriture progressive — état local uniquement.
 * Préférer `lines` (config séquence) pour la maintenabilité.
 */
export default function Typewriter({
  lines,
  children,
  avgTypingDelay = TYPEWRITER_DEFAULTS.avgTypingDelay,
  stdTypingDelay = TYPEWRITER_DEFAULTS.stdTypingDelay,
  onTypingDone,
  reducedMotion = false,
  className = 'Typist',
}) {
  const doneRef = useRef(onTypingDone);
  doneRef.current = onTypingDone;

  const [nodes, setNodes] = useState([]);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timers = [];
    const wait = (ms) =>
      new Promise((resolve) => {
        timers.push(setTimeout(resolve, ms));
      });

    const sequence = Array.isArray(lines) ? lines : null;

    (async () => {
      if (!sequence) {
        // Mode enfants : affichage immédiat (écrans simples)
        if (!cancelled) {
          setFinished(true);
          doneRef.current?.();
        }
        return;
      }

      if (reducedMotion) {
        const all = sequence.map((line, i) => renderLine(line, line.text || '', i));
        setNodes(all.filter(Boolean));
        setFinished(true);
        doneRef.current?.();
        return;
      }

      const built = [];
      for (let i = 0; i < sequence.length; i += 1) {
        if (cancelled) return;
        const line = sequence[i];

        if (line.delayMs != null && !line.text && !line.image && !line.imageUrl) {
          await wait(line.delayMs);
          continue;
        }

        if (line.image || line.imageUrl) {
          built.push(
            <img
              key={`img-${i}`}
              src={line.imageUrl || ''}
              alt={line.alt || ''}
              className={line.className || ''}
            />
          );
          setNodes([...built]);
          if (line.delayMs) await wait(line.delayMs);
          continue;
        }

        if (line.text) {
          let acc = '';
          const key = `t-${i}`;
          for (const ch of line.text) {
            if (cancelled) return;
            acc += ch;
            const idx = built.findIndex((n) => n?.key === key);
            const el = (
              <p key={key} className={line.className || ''}>
                {acc}
              </p>
            );
            if (idx >= 0) built[idx] = el;
            else built.push(el);
            setNodes([...built]);
            await wait(sampleDelay(avgTypingDelay, stdTypingDelay));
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
  }, [lines, avgTypingDelay, stdTypingDelay, reducedMotion]);

  if (!lines) {
    return <div className={className}>{children}</div>;
  }

  if (reducedMotion || finished) {
    return (
      <div className={className}>
        {lines.map((line, i) => renderLine(line, line.text, i))}
      </div>
    );
  }

  return <div className={className}>{nodes}</div>;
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
  if (line.text != null || text != null) {
    return (
      <p key={`t-${i}`} className={line.className || ''}>
        {text ?? line.text}
      </p>
    );
  }
  return null;
}

Typewriter.Delay = TypeDelay;
