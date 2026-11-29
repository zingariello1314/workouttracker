/**
 * Corrections locales de timelines TRINITY (SyncLab).
 * Ne remplace jamais les JSON de référence du dépôt — couche locale séparée.
 */

export const TRINITY_TIMELINE_OVERRIDES_KEY = 'momentum.intelligence.trinity.timelines.v1';
export const TRINITY_TIMELINE_OVERRIDES_EVENT = 'trinityTimelineOverridesUpdated';

/** @typedef {{
 *  version: 1,
 *  updatedAt: string,
 *  sequences: Record<string, {
 *    id: string,
 *    audioSha256?: string | null,
 *    sourceMethod?: string,
 *    lines: Array<{
 *      text: string,
 *      atMs?: number,
 *      endMs?: number,
 *      words: Array<{ t: string, startMs: number, endMs: number }>,
 *    }>,
 *    graphicEvents?: Array<{ id: string, atMs: number }>,
 *  }>
 * }} TimelineOverridesDoc */

function emptyDoc() {
  return { version: 1, updatedAt: new Date().toISOString(), sequences: {} };
}

export function readTimelineOverridesDoc() {
  try {
    const raw = localStorage.getItem(TRINITY_TIMELINE_OVERRIDES_KEY);
    if (!raw) return emptyDoc();
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1 || typeof parsed.sequences !== 'object') {
      return emptyDoc();
    }
    return parsed;
  } catch {
    return emptyDoc();
  }
}

export function writeTimelineOverridesDoc(doc) {
  const next = {
    version: 1,
    updatedAt: new Date().toISOString(),
    sequences: doc?.sequences && typeof doc.sequences === 'object' ? doc.sequences : {},
  };
  try {
    localStorage.setItem(TRINITY_TIMELINE_OVERRIDES_KEY, JSON.stringify(next));
    window.dispatchEvent(
      new CustomEvent(TRINITY_TIMELINE_OVERRIDES_EVENT, { detail: { doc: next } })
    );
  } catch (e) {
    console.warn('[timelineOverrides] write failed', e?.message || e);
  }
  return next;
}

export function getSequenceOverride(sequenceId) {
  const doc = readTimelineOverridesDoc();
  return doc.sequences?.[sequenceId] || null;
}

export function saveSequenceOverride(sequenceId, payload) {
  const doc = readTimelineOverridesDoc();
  doc.sequences[sequenceId] = {
    id: sequenceId,
    audioSha256: payload.audioSha256 ?? null,
    sourceMethod: payload.sourceMethod || 'TrinitySyncLab',
    lines: payload.lines || [],
    graphicEvents: payload.graphicEvents || [],
    savedAt: new Date().toISOString(),
  };
  return writeTimelineOverridesDoc(doc);
}

export function clearSequenceOverride(sequenceId) {
  const doc = readTimelineOverridesDoc();
  delete doc.sequences[sequenceId];
  return writeTimelineOverridesDoc(doc);
}

export function clearAllOverrides() {
  return writeTimelineOverridesDoc(emptyDoc());
}

/**
 * Fusionne une ligne de référence avec une correction locale (match par texte).
 */
export function mergeLineWithOverride(line, overrideSeq) {
  if (!line || !overrideSeq?.lines?.length) return line;
  if (line.image || line.imageUrl) {
    const ev = (overrideSeq.graphicEvents || []).find(
      (e) =>
        (line.image === 'helicopter' && e.id === 'heli-gif') ||
        (line.image === 'sniper' && e.id === 'sniper-gif') ||
        e.ref === line.image
    );
    if (ev && Number.isFinite(ev.atMs)) return { ...line, atMs: ev.atMs };
    return line;
  }
  const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const want = norm(line.text);
  const hit = overrideSeq.lines.find((l) => norm(l.text) === want);
  if (!hit) return line;

  // Textes non prononcés : ne jamais réinjecter des mots ASR/énergie.
  // Seuls déclenchement / cadence peuvent être ajustés localement.
  if (line.kind === 'unspoken' || hit.kind === 'unspoken') {
    return {
      ...line,
      kind: 'unspoken',
      charsPerSecond: hit.charsPerSecond ?? line.charsPerSecond,
      durationMs: hit.durationMs ?? line.durationMs,
      atMs: hit.atMs ?? line.atMs,
      endMs: hit.endMs ?? line.endMs,
      words: undefined,
    };
  }

  if (!hit.words?.length) return line;

  // Repères protégés (ex. TRINITY S.Pri) : timestamps référence prioritaires.
  const protectedByToken = new Map();
  (line.words || []).forEach((w) => {
    if (w?.protected) protectedByToken.set(norm(w.t), w);
  });

  const mergedWords = hit.words.map((w, i) => {
    const key = norm(w.t);
    const locked = protectedByToken.get(key) || (line.words?.[i]?.protected ? line.words[i] : null);
    if (locked) {
      return {
        t: locked.t,
        startMs: locked.startMs,
        endMs: locked.endMs,
        reveal: locked.reveal,
        protected: true,
        method: locked.method || 'protected',
      };
    }
    return {
      t: w.t,
      startMs: w.startMs,
      endMs: w.endMs,
      reveal: w.reveal ?? line.words?.[i]?.reveal,
    };
  });

  return {
    ...line,
    words: mergedWords,
    atMs: hit.atMs ?? hit.words[0]?.startMs,
    endMs: hit.endMs ?? hit.words[hit.words.length - 1]?.endMs,
  };
}

export function applyOverridesToLines(lines, sequenceId) {
  const ov = getSequenceOverride(sequenceId);
  if (!ov) return lines;
  return (lines || []).map((l) => mergeLineWithOverride(l, ov));
}

export function validateOverridePayload(data) {
  const errors = [];
  if (!data || typeof data !== 'object') return { ok: false, errors: ['JSON invalide'] };
  if (data.version != null && data.version !== 1) {
    errors.push(`version non supportée: ${data.version}`);
  }
  const seqs = data.sequences || (data.id ? { [data.id]: data } : null);
  if (!seqs || typeof seqs !== 'object') errors.push('sequences manquant');
  Object.entries(seqs || {}).forEach(([id, seq]) => {
    (seq.lines || []).forEach((line, li) => {
      (line.words || []).forEach((w, wi) => {
        if (!Number.isFinite(w.startMs) || !Number.isFinite(w.endMs)) {
          errors.push(`${id}.lines[${li}].words[${wi}]: timestamps non numériques`);
        } else if (w.endMs < w.startMs) {
          errors.push(`${id}.lines[${li}].words[${wi}]: durée négative`);
        }
      });
    });
  });
  return { ok: errors.length === 0, errors, sequences: seqs };
}
