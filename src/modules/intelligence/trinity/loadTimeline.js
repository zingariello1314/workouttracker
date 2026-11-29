/**
 * Adaptateurs timelines JSON → lignes Typewriter (horloge audio).
 */

export function syncedLine(tlLine, className) {
  if (!tlLine) return null;
  return {
    text: tlLine.text,
    className: className || tlLine.className || '',
    words: tlLine.words,
    atMs: tlLine.atMs,
    endMs: tlLine.endMs,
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
