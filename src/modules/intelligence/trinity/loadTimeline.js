/**
 * Adaptateurs timelines JSON → lignes Typewriter (horloge audio).
 */

export function syncedLine(tlLine, className) {
  if (!tlLine) return null;
  const kind = tlLine.kind || tlLine.category || 'spoken';
  const base = {
    text: tlLine.text,
    className: className || tlLine.className || '',
    atMs: tlLine.atMs,
    endMs: tlLine.endMs,
    kind,
  };
  if (kind === 'unspoken') {
    return {
      ...base,
      charsPerSecond: tlLine.charsPerSecond ?? 22,
      durationMs: tlLine.durationMs,
      // Pas de mots ASR : cadence narrative via resolveLineWords
      words: undefined,
    };
  }
  return {
    ...base,
    words: tlLine.words,
  };
}

/** Trouve une ligne timeline par texte exact (normalisé). */
export function findTimelineLine(tl, text) {
  const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const want = norm(text);
  return (tl?.lines || []).find((l) => norm(l.text) === want) || null;
}

export function qualityOf(tl) {
  return tl?.quality || {
    status: 'unknown',
    perceptualValidation: false,
    lexicalAlignment: false,
  };
}
