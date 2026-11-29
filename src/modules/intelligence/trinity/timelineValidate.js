/**
 * Validations automatiques des timelines TRINITY (pures, testables).
 */

export function validateTimeline(doc, opts = {}) {
  const errors = [];
  const warnings = [];
  if (!doc || typeof doc !== 'object') {
    return { ok: false, errors: ['document manquant'], warnings };
  }
  const durationMs = Number(doc.durationMs);
  if (!Number.isFinite(durationMs) || durationMs <= 0) {
    errors.push('durationMs invalide');
  }

  const words = [];
  const walkLines = (lines, path) => {
    (lines || []).forEach((line, li) => {
      const p = `${path}.lines[${li}]`;
      if (Array.isArray(line.words)) {
        line.words.forEach((w, wi) => {
          words.push({ ...w, path: `${p}.words[${wi}]` });
        });
      }
    });
  };

  if (Array.isArray(doc.steps)) {
    doc.steps.forEach((step, si) => walkLines(step.lines, `steps[${si}]`));
  }
  if (Array.isArray(doc.lines)) walkLines(doc.lines, 'root');
  (doc.lineGroups || []).forEach((g, gi) => walkLines(g.lines, `lineGroups[${gi}]`));

  let prevEnd = -Infinity;
  words.forEach((w) => {
    const s = Number(w.startMs);
    const e = Number(w.endMs);
    if (!Number.isFinite(s) || !Number.isFinite(e)) {
      errors.push(`${w.path}: start/end non numériques`);
      return;
    }
    if (e < s) errors.push(`${w.path}: endMs < startMs`);
    if (e - s < 0) errors.push(`${w.path}: durée négative`);
    if (durationMs && s > durationMs + 50) {
      errors.push(`${w.path}: startMs hors audio (${s} > ${durationMs})`);
    }
    if (durationMs && e > durationMs + 200) {
      warnings.push(`${w.path}: endMs légèrement hors audio`);
    }
    if (s < prevEnd - 30 && opts.allowOverlap !== true) {
      warnings.push(`${w.path}: chevauchement possible avec le mot précédent`);
    }
    prevEnd = Math.max(prevEnd, e);
    if (!(w.t ?? w.text)) errors.push(`${w.path}: texte vide`);
  });

  return { ok: errors.length === 0, errors, warnings, wordCount: words.length };
}

/** Compare transcription attendue vs concaténation des mots. */
export function textMatches(expected, words) {
  const norm = (s) =>
    String(s || '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  const got = norm((words || []).map((w) => w.t ?? w.text ?? '').join(''));
  return norm(expected) === got;
}
