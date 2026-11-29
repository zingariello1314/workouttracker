/**
 * Alignement temporel mot-à-mot pour le Typewriter TRINITY.
 * L'horloge maîtresse est toujours audio.currentTime (ms).
 *
 * Catégories d'événements (contrats légers, non exclusifs) :
 * - spoken     : paroles — timestamps lexicaux / ASR
 * - unspoken   : instruction / UI — cadence artistique (charsPerSecond)
 * - soundEffect / visual / userGate : repères narratifs (hors Typewriter mot-à-mot)
 */

export const EVENT_KINDS = Object.freeze({
  spoken: 'spoken',
  unspoken: 'unspoken',
  soundEffect: 'soundEffect',
  visual: 'visual',
  userGate: 'userGate',
});

export function lineKind(line) {
  const k = line?.kind || line?.category || null;
  if (k && EVENT_KINDS[k]) return k;
  if (line?.unspoken) return EVENT_KINDS.unspoken;
  return EVENT_KINDS.spoken;
}

export function isUnspokenLine(line) {
  return lineKind(line) === EVENT_KINDS.unspoken;
}

/** Cadence par défaut pour textes non prononcés (caractères / seconde). */
export const UNSPOKEN_DEFAULT_CPS = 22;

/** Poids relatif d'un token pour une répartition estimée (ponctuation = pause courte). */
function tokenWeight(token) {
  if (!token) return 0;
  if (/^[\s]+$/.test(token)) return 0.15;
  if (/^[.,;:!?…—–-]+$/.test(token)) return 0.35;
  // lettres / chiffres — allonge légèrement les mots longs
  const letters = token.replace(/[^\p{L}\p{N}']/gu, '').length || token.length;
  return Math.max(0.45, letters * 0.55);
}

/**
 * Découpe un texte en tokens (mots + espaces + ponctuation collée conservée).
 * Ex. "Ah, TRINITY" → ["Ah,", " ", "TRINITY"]
 */
export function tokenizeText(text) {
  if (!text) return [];
  return text.match(/\S+\s*|\s+/g) || [text];
}

/**
 * Répartit proportionnellement les mots entre startMs et endMs.
 * Utile quand on n'a que les bornes de phrase (estimation).
 */
export function estimateWords(text, startMs, endMs) {
  const tokens = tokenizeText(text);
  if (!tokens.length) return [];
  const span = Math.max(80, (endMs ?? startMs) - startMs);
  const weights = tokens.map(tokenWeight);
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let cursor = startMs;
  return tokens.map((t, i) => {
    const dur = Math.max(30, Math.round((weights[i] / total) * span));
    const start = Math.round(cursor);
    const end = i === tokens.length - 1 ? Math.round(endMs ?? start + dur) : start + dur;
    cursor = end;
    return { t, startMs: start, endMs: end };
  });
}

/**
 * Cadence artistique pour une ligne non prononcée (indépendante de l'ASR / SFX).
 */
export function unspokenDurationMs(line) {
  const text = line?.text || '';
  if (line?.durationMs != null) return Math.max(200, Number(line.durationMs));
  const cps = Math.min(60, Math.max(8, Number(line?.charsPerSecond) || UNSPOKEN_DEFAULT_CPS));
  return Math.max(400, Math.round((text.length / cps) * 1000));
}

/**
 * Normalise une ligne : words explicites, unspoken (cadence), ou estimation via atMs/endMs.
 * Les lignes `unspoken` ignorent d'éventuels mots ASR/énergie — cadence seule.
 */
export function resolveLineWords(line, fallbackStartMs = 0) {
  if (isUnspokenLine(line) && line.text) {
    const start =
      line.atMs != null
        ? Number(line.atMs)
        : fallbackStartMs + (Number(line.delayMs) || 0);
    const end =
      line.endMs != null ? Number(line.endMs) : start + unspokenDurationMs(line);
    return estimateWords(line.text, start, end).map((w) => ({
      ...w,
      method: 'unspoken-cadence',
    }));
  }
  if (Array.isArray(line.words) && line.words.length) {
    return line.words.map((w) => ({
      t: w.t ?? w.text ?? '',
      startMs: Number(w.startMs),
      endMs: Number(w.endMs ?? w.startMs),
      reveal: w.reveal || null,
    }));
  }
  if (!line.text) return [];
  const start =
    line.atMs != null
      ? Number(line.atMs)
      : fallbackStartMs + (Number(line.delayMs) || 0);
  const end =
    line.endMs != null
      ? Number(line.endMs)
      : start + (Number(line.durationMs) || Math.max(400, line.text.length * 45));
  return estimateWords(line.text, start, end);
}

/**
 * Texte visible d'un mot à tMs (interpolation caractères pendant [start,end]).
 * Espaces / ponctuation seuls : apparition au start.
 */
export function visibleWordText(word, tMs) {
  const text = word.t ?? '';
  if (!text) return '';
  if (tMs < word.startMs) return '';
  if (tMs >= word.endMs) return text;

  const span = Math.max(1, word.endMs - word.startMs);
  const progress = Math.min(1, Math.max(0, (tMs - word.startMs) / span));

  // Tokens purement blancs ou ponctuation courte : flash au début
  if (/^\s+$/.test(text) || (/^[.,;:!?…]+$/.test(text.trim()) && text.trim().length <= 2)) {
    return progress > 0 ? text : '';
  }

  const chars = [...text];
  // Ne pas compter les espaces de fin dans l'interpolation utile
  let meaningful = chars.length;
  while (meaningful > 0 && /\s/.test(chars[meaningful - 1])) meaningful -= 1;
  if (meaningful <= 0) return progress > 0 ? text : '';

  // Mots très courts (≤3 glyphes utiles) : apparition quasi immédiate
  if (meaningful <= 3) {
    return progress > 0.08 ? text : chars.slice(0, 1).join('') + chars.slice(meaningful).join('');
  }

  const n = Math.min(meaningful, Math.max(1, Math.ceil(progress * meaningful)));
  return chars.slice(0, n).join('') + chars.slice(meaningful).join('');
}

/**
 * Construit le rendu de chaque ligne pour un instant média tMs.
 * @returns {{ texts: string[], done: boolean, activeReveal: string|null }}
 */
export function snapshotAt(lines, tMs, syncOffsetMs = 0) {
  const t = tMs - (Number(syncOffsetMs) || 0);
  const texts = [];
  let lastEnd = 0;
  let activeReveal = null;
  let anyWords = false;

  lines.forEach((line, i) => {
    if (line.image || line.imageUrl) {
      texts[i] = null;
      return;
    }
    if (line.delayMs != null && !line.text && !line.words) {
      texts[i] = '';
      return;
    }
    const words = resolveLineWords(line, lastEnd);
    if (!words.length) {
      texts[i] = line.text || '';
      return;
    }
    anyWords = true;
    let acc = '';
    words.forEach((w) => {
      acc += visibleWordText(w, t);
      if (w.reveal && t >= w.startMs && t < w.endMs + 80) {
        activeReveal = w.reveal;
      }
      lastEnd = Math.max(lastEnd, w.endMs);
    });
    texts[i] = acc;
  });

  const allEnds = lines.flatMap((line) =>
    resolveLineWords(line).map((w) => w.endMs)
  );
  const maxEnd = allEnds.length ? Math.max(...allEnds) : 0;
  const done = anyWords ? t >= maxEnd - 20 : true;

  return { texts, done, activeReveal, maxEndMs: maxEnd };
}

/**
 * Fin absolue d'une séquence de lignes (dernier mot).
 */
export function sequenceEndMs(lines) {
  let max = 0;
  (lines || []).forEach((line) => {
    resolveLineWords(line).forEach((w) => {
      max = Math.max(max, w.endMs);
    });
  });
  return max;
}

/**
 * Convertit une timeline delay/duration en repères absolus + mots estimés.
 * Les lignes déjà pourvues de `words` sont conservées.
 * Qualité : estimation (pas alignement forcé) — à recalibrer via SyncLab.
 */
export function stampAbsoluteTimeline(lines, originMs = 0) {
  let cursor = originMs;
  return (lines || []).map((line) => {
    if (Array.isArray(line.words) && line.words.length) {
      const end = Math.max(...line.words.map((w) => w.endMs));
      cursor = Math.max(cursor, end);
      return line;
    }
    if (line.delayMs != null && !line.text && !line.image && !line.imageUrl) {
      const start = cursor;
      cursor += Number(line.delayMs) || 0;
      return { ...line, atMs: start, endMs: cursor };
    }
    if (line.text) {
      const start = line.atMs != null ? Number(line.atMs) : cursor;
      const dur =
        line.durationMs != null
          ? Number(line.durationMs)
          : Math.max(400, line.text.length * 42);
      const end = line.endMs != null ? Number(line.endMs) : start + dur;
      const words = estimateWords(line.text, start, end);
      cursor = end + (Number(line.delayMs) || 0);
      return {
        ...line,
        atMs: start,
        endMs: end,
        words,
      };
    }
    if (line.image || line.imageUrl) {
      const start = line.atMs != null ? Number(line.atMs) : cursor;
      cursor = start + (Number(line.delayMs) || 400);
      return { ...line, atMs: start };
    }
    return line;
  });
}
