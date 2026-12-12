/**
 * Lyrics Engine A2 — parsing, matching, synchronisation logique (sans rendu).
 */

/**
 * @typedef {{ t: number, text: string, end?: number }} LyricLine
 * @typedef {{
 *   kind: 'synced'|'plain'|'none',
 *   lines: LyricLine[],
 *   offsetMs: number,
 *   source: 'local'|'lrclib'|'none',
 *   matchScore?: number,
 *   matchNote?: string,
 *   trackKey?: string,
 *   generation: number
 * }} LyricsDocument
 */

const META_RE = /^\[(ti|ar|al|offset|by|re|ve|length):\s*([^\]]*)\]$/i;
const TS_RE = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

/**
 * Parse LRC (et variantes) → document ordonné.
 * Conserve refrains répétés et multi-timestamps par ligne.
 */
export function parseLrcDocument(text, { source = 'local', generation = 0, trackKey = '' } = {}) {
  /** @type {LyricLine[]} */
  const lines = [];
  let offsetMs = 0;
  if (!text || typeof text !== 'string') {
    return { kind: 'none', lines: [], offsetMs: 0, source, generation, trackKey };
  }

  for (const raw of text.split(/\r?\n/)) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const meta = trimmed.match(META_RE);
    if (meta) {
      if (meta[1].toLowerCase() === 'offset') {
        const n = Number(String(meta[2]).replace(/[^\d.-]/g, ''));
        if (Number.isFinite(n)) offsetMs = n;
      }
      continue;
    }
    const stamps = [];
    TS_RE.lastIndex = 0;
    let m;
    let lastIndex = 0;
    while ((m = TS_RE.exec(trimmed))) {
      stamps.push(timestampToMs(m[1], m[2], m[3]));
      lastIndex = m.index + m[0].length;
    }
    if (!stamps.length) continue;
    const body = trimmed.slice(lastIndex).trim();
    // Ligne vide horodatée = interlude
    for (const t of stamps) {
      lines.push({ t, text: body });
    }
  }

  lines.sort((a, b) => a.t - b.t || a.text.localeCompare(b.text));
  for (let i = 0; i < lines.length; i += 1) {
    const next = lines[i + 1];
    lines[i].end = next ? next.t : lines[i].t + 8000;
  }

  return {
    kind: lines.length ? 'synced' : 'none',
    lines,
    offsetMs,
    source,
    generation,
    trackKey
  };
}

function timestampToMs(min, sec, frac) {
  const f = frac ? Number(String(frac).padEnd(3, '0').slice(0, 3)) : 0;
  return Number(min) * 60000 + Number(sec) * 1000 + f;
}

/** Paroles non synchronisées — pas de faux timings musicaux. */
export function plainLyricsDocument(text, opts = {}) {
  const rows = String(text || '')
    .split(/\n/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((body) => ({ t: 0, text: body, end: 0 }));
  return {
    kind: rows.length ? 'plain' : 'none',
    lines: rows,
    offsetMs: 0,
    source: opts.source || 'local',
    generation: opts.generation || 0,
    trackKey: opts.trackKey || ''
  };
}

/**
 * Recherche dichotomique : dernier événement t <= position.
 * @param {LyricLine[]} lines
 * @param {number} positionMs
 */
export function findActiveIndex(lines, positionMs) {
  if (!lines?.length || positionMs == null || !Number.isFinite(positionMs)) return -1;
  let lo = 0;
  let hi = lines.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].t <= positionMs) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}

/**
 * @param {LyricsDocument} doc
 * @param {number|null} positionMs
 * @param {{ userOffsetMs?: number, timelineReliable?: boolean }} opts
 */
export function resolveActiveLyric(doc, positionMs, opts = {}) {
  const userOffset = Number(opts.userOffsetMs) || 0;
  if (!doc || doc.kind === 'none') {
    return {
      index: -1,
      line: null,
      prev: null,
      next: null,
      effectivePos: positionMs,
      reason: 'no_lyrics'
    };
  }
  if (doc.kind === 'plain') {
    return {
      index: 0,
      line: doc.lines[0] || null,
      prev: null,
      next: doc.lines[1] || null,
      effectivePos: positionMs,
      reason: 'plain_unsynced'
    };
  }
  if (!opts.timelineReliable || positionMs == null) {
    return {
      index: -1,
      line: null,
      prev: null,
      next: null,
      effectivePos: positionMs,
      reason: 'timeline_unavailable'
    };
  }
  // Convention: LRC offset négatif = paroles plus tôt ; userOffset même sens
  // effective = position - fileOffset - userOffset
  const effectivePos = positionMs - (doc.offsetMs || 0) - userOffset;
  const index = findActiveIndex(doc.lines, effectivePos);
  if (index < 0) {
    return {
      index: -1,
      line: null,
      prev: null,
      next: doc.lines[0] || null,
      effectivePos,
      reason: 'before_first'
    };
  }
  const line = doc.lines[index];
  // Interlude : ligne vide
  const isInterlude = !line.text;
  return {
    index,
    line: isInterlude ? null : line,
    prev: index > 0 ? doc.lines[index - 1] : null,
    next: index + 1 < doc.lines.length ? doc.lines[index + 1] : null,
    effectivePos,
    reason: isInterlude ? 'interlude' : 'ok',
    nextBoundaryMs: line.end ?? null
  };
}

/**
 * Score d'appariement LRCLIB / local vs session.
 */
export function scoreLyricMatch(candidate, track) {
  if (!candidate || !track) return { score: 0, note: 'missing' };
  const norm = (s) =>
    String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const ct = norm(candidate.trackName || candidate.name || candidate.title);
  const ca = norm(candidate.artistName || candidate.artist);
  const tt = norm(track.title);
  const ta = norm(track.artist);
  let score = 0;
  const notes = [];
  if (ct && tt && (ct === tt || ct.includes(tt) || tt.includes(ct))) {
    score += 40;
    notes.push('title');
  } else if (ct && tt) {
    score += 5;
    notes.push('title_weak');
  }
  if (ca && ta && (ca === ta || ca.includes(ta) || ta.includes(ca))) {
    score += 35;
    notes.push('artist');
  }
  const cd = candidate.duration ?? candidate.durationMs;
  const td = track.durationMs;
  if (cd != null && td != null) {
    const cMs = cd < 10000 ? cd * 1000 : cd;
    const diff = Math.abs(cMs - td);
    if (diff < 2000) {
      score += 25;
      notes.push('duration_tight');
    } else if (diff < 8000) {
      score += 12;
      notes.push('duration_ok');
    } else {
      score -= 20;
      notes.push('duration_mismatch');
    }
  }
  const album = norm(candidate.albumName || candidate.album);
  const talbum = norm(track.album);
  if (album && talbum && album === talbum) {
    score += 10;
    notes.push('album');
  }
  // Penalize live/remix/speed markers when track doesn't have them
  const markers = ['live', 'remix', 'sped up', 'slowed', 'acoustic', 'karaoke'];
  for (const mk of markers) {
    const inC = ct.includes(mk) || album.includes(mk);
    const inT = tt.includes(mk) || talbum.includes(mk);
    if (inC && !inT) {
      score -= 15;
      notes.push(`pen_${mk}`);
    }
  }
  return { score, note: notes.join(',') };
}

/**
 * Choisit le meilleur candidat LRCLIB ; rejette si score trop bas.
 */
export function pickBestLyricCandidate(rows, track, { minScore = 45 } = {}) {
  if (!Array.isArray(rows) || !rows.length) return { pick: null, ranked: [] };
  const ranked = rows
    .map((r) => ({ row: r, ...scoreLyricMatch(r, track) }))
    .sort((a, b) => b.score - a.score);
  const best = ranked[0];
  if (!best || best.score < minScore) {
    return { pick: null, ranked, rejected: true, reason: 'ambiguous_or_weak_match' };
  }
  return { pick: best.row, ranked, rejected: false };
}

export function buildTrackKey(selected) {
  if (!selected) return '';
  return `${selected.sourceAppId || ''}::${selected.title || ''}::${selected.artist || ''}::${selected.durationMs ?? ''}`;
}

/**
 * Planifie le prochain réveil jusqu'à la frontière (borné).
 */
export function msUntilBoundary(nextBoundaryMs, positionMs, { min = 16, max = 800 } = {}) {
  if (nextBoundaryMs == null || positionMs == null) return max;
  const d = nextBoundaryMs - positionMs;
  if (d <= 0) return min;
  return Math.min(max, Math.max(min, d));
}
