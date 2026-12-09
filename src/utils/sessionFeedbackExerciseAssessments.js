/**
 * Évaluations individuelles d’exercices — contrat MAFE AF1.
 *
 * Persistance : sous-structure versionnée sur l’entrée Feedback
 * (`sessionFeedbacks[date].exerciseAssessments`), distincte de
 * `exercisePerceivedRatings` (fiche exercice, curseurs 1–5, hors séance).
 *
 * Identité : `exerciseId` stable obligatoire. `storageKey` / `occurrenceKey`
 * optionnels — pas de granularité d’occurrence inventée si non disponible.
 */

import { ANSWER_STATES, makeAnswer } from './sessionFeedbackCatalog.js';

export const EXERCISE_ASSESSMENT_SCHEMA_VERSION = 1;

/** Dimensions actives AF1. */
export const EXERCISE_ASSESSMENT_ACTIVE_DIMS = Object.freeze([
  'execution_quality',
  'technical_difficulty',
  'limiter',
  'comment'
]);

/** Dimensions préparées (contrats AF futurs, non exposées UI AF1). */
export const EXERCISE_ASSESSMENT_FUTURE_DIMS = Object.freeze([
  'specific_effort',
  'muscle_feel',
  'discomfort',
  'technique_improved',
  'unusual_difficulty'
]);

export const EXERCISE_ASSESSMENT_DIM_DEFS = Object.freeze({
  execution_quality: {
    id: 'execution_quality',
    type: 'scale',
    promptFr: 'Qualité d’exécution',
    value: { min: 1, max: 10 },
    activationLot: 'AF1'
  },
  technical_difficulty: {
    id: 'technical_difficulty',
    type: 'enum',
    promptFr: 'Difficulté technique ressentie',
    value: {
      options: [
        { value: 'none', labelFr: 'Aucune difficulté' },
        { value: 'amplitude', labelFr: 'Amplitude' },
        { value: 'control', labelFr: 'Contrôle' },
        { value: 'tempo', labelFr: 'Tempo' },
        { value: 'posture', labelFr: 'Posture' },
        { value: 'stability', labelFr: 'Stabilité' },
        { value: 'other', labelFr: 'Autre' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    activationLot: 'AF1'
  },
  limiter: {
    id: 'limiter',
    type: 'enum',
    promptFr: 'Facteur limitant',
    value: {
      options: [
        { value: 'none', labelFr: 'Rien de particulier' },
        { value: 'strength', labelFr: 'Force' },
        { value: 'endurance', labelFr: 'Endurance musculaire' },
        { value: 'grip', labelFr: 'Prise' },
        { value: 'technique', labelFr: 'Technique' },
        { value: 'pain', labelFr: 'Douleur' },
        { value: 'concentration', labelFr: 'Concentration' },
        { value: 'other', labelFr: 'Autre' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    activationLot: 'AF1'
  },
  comment: {
    id: 'comment',
    type: 'text',
    promptFr: 'Commentaire (facultatif)',
    value: { maxLength: 500 },
    activationLot: 'AF1'
  },
  specific_effort: {
    id: 'specific_effort',
    type: 'scale',
    promptFr: 'Effort spécifique',
    value: { min: 0, max: 10, allowZero: true },
    activationLot: 'AF2+'
  },
  muscle_feel: {
    id: 'muscle_feel',
    type: 'enum',
    promptFr: 'Ressenti musculaire',
    value: {
      options: [
        { value: 'fully', labelFr: 'Pleinement' },
        { value: 'partial', labelFr: 'Partiellement' },
        { value: 'little', labelFr: 'Très peu' },
        { value: 'none', labelFr: 'Pas du tout' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    activationLot: 'AF2+'
  },
  discomfort: {
    id: 'discomfort',
    type: 'enum',
    promptFr: 'Gêne sur cet exercice',
    value: {
      options: [
        { value: 'no', labelFr: 'Non' },
        { value: 'yes', labelFr: 'Oui' },
        { value: 'unknown', labelFr: 'Je ne sais pas' },
        { value: 'declined', labelFr: 'Je préfère ne pas répondre' }
      ]
    },
    activationLot: 'AF2+'
  },
  technique_improved: {
    id: 'technique_improved',
    type: 'enum',
    promptFr: 'Amélioration technique ressentie',
    value: {
      options: [
        { value: 'yes', labelFr: 'Oui' },
        { value: 'no', labelFr: 'Non' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    activationLot: 'AF4'
  },
  unusual_difficulty: {
    id: 'unusual_difficulty',
    type: 'enum',
    promptFr: 'Difficulté inhabituelle',
    value: {
      options: [
        { value: 'yes', labelFr: 'Oui' },
        { value: 'no', labelFr: 'Non' },
        { value: 'unknown', labelFr: 'Je ne sais pas' }
      ]
    },
    activationLot: 'AF2+'
  }
});

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function emptyCell() {
  return makeAnswer(ANSWER_STATES.NOT_ANSWERED, null);
}

/**
 * Clé de map pour une évaluation.
 * Si occurrenceKey / storageKey fiables existent → granularité occurrence.
 * Sinon → agrégat exercice/jour (pas d’occurrence inventée).
 */
export function assessmentMapKey({ exerciseId, occurrenceKey = null, storageKey = null } = {}) {
  const id = String(exerciseId || '');
  if (!id) return '';
  if (occurrenceKey != null && String(occurrenceKey).trim()) {
    return `${id}::occ:${String(occurrenceKey).trim()}`;
  }
  if (storageKey != null && String(storageKey).trim()) {
    return `${id}::sk:${String(storageKey).trim()}`;
  }
  return id;
}

function revisionMs(iso) {
  if (typeof iso !== 'string' || !iso) return 0;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : 0;
}

/**
 * Fusion anti-résurrection : un tombstone plus récent gagne sur un item distant plus ancien.
 */
export function mergeExerciseAssessmentItems(winnerItems, loserItems) {
  const w = isPlainObject(winnerItems) ? winnerItems : {};
  const l = isPlainObject(loserItems) ? loserItems : {};
  const keys = new Set([...Object.keys(w), ...Object.keys(l)]);
  const out = {};
  for (const key of keys) {
    const a = w[key];
    const b = l[key];
    if (!a && !b) continue;
    if (a && !b) {
      out[key] = a;
      continue;
    }
    if (!a && b) {
      // Présent seulement chez le perdant : conserver sauf si le gagnant a un tombstone global? non.
      out[key] = b;
      continue;
    }
    const aMs = revisionMs(a.updatedAt || a.clearedAt);
    const bMs = revisionMs(b.updatedAt || b.clearedAt);
    const newer = aMs >= bMs ? a : b;
    const older = aMs >= bMs ? b : a;
    if (newer.cleared === true) {
      out[key] = {
        exerciseId: String(newer.exerciseId || key),
        cleared: true,
        clearedAt: newer.clearedAt || newer.updatedAt || null,
        updatedAt: newer.updatedAt || newer.clearedAt || null,
        provenance: newer.provenance || 'session_feedback_af1'
      };
      continue;
    }
    if (older.cleared === true && aMs === bMs) {
      // égalité rare : préférer le non-cleared du gagnant structurel
      out[key] = a.cleared === true ? b : a;
      continue;
    }
    out[key] = newer;
  }
  return out;
}

function optionSet(def) {
  const opts = def?.value?.options;
  if (!Array.isArray(opts)) return null;
  return new Set(opts.map((o) => o.value));
}

/**
 * Valide une cellule de dimension d’évaluation exercice.
 */
export function validateExerciseDimCell(dimId, cell) {
  const def = EXERCISE_ASSESSMENT_DIM_DEFS[dimId];
  if (!def) {
    return { ok: false, state: ANSWER_STATES.NOT_ANSWERED, value: null, error: 'unknown_dim' };
  }
  if (cell == null) {
    return { ok: true, state: ANSWER_STATES.NOT_ANSWERED, value: null };
  }
  if (!isPlainObject(cell) || typeof cell.state !== 'string') {
    return { ok: false, state: ANSWER_STATES.NOT_ANSWERED, value: null, error: 'invalid_cell' };
  }

  const { state, value } = cell;
  if (
    state === ANSWER_STATES.NOT_ANSWERED ||
    state === ANSWER_STATES.NOT_ASKED ||
    state === ANSWER_STATES.NOT_APPLICABLE
  ) {
    return { ok: true, state, value: null };
  }
  if (state === ANSWER_STATES.DECLINED) {
    return { ok: true, state, value: value ?? null };
  }
  if (state === ANSWER_STATES.ABSENT) {
    return { ok: true, state, value: null };
  }
  if (state !== ANSWER_STATES.ANSWERED) {
    return { ok: false, state: ANSWER_STATES.NOT_ANSWERED, value: null, error: 'invalid_state' };
  }

  if (def.type === 'scale') {
    const n = Number(value);
    const min = def.value?.min ?? 1;
    const max = def.value?.max ?? 10;
    const allowZero = def.value?.allowZero === true;
    if (!Number.isFinite(n)) {
      return { ok: false, state: ANSWER_STATES.NOT_ANSWERED, value: null, error: 'invalid_number' };
    }
    if (allowZero && n === 0) {
      return { ok: true, state: ANSWER_STATES.ANSWERED, value: 0 };
    }
    if (n < min || n > max || (!allowZero && n <= 0)) {
      return { ok: false, state: ANSWER_STATES.NOT_ANSWERED, value: null, error: 'out_of_range' };
    }
    return { ok: true, state: ANSWER_STATES.ANSWERED, value: n };
  }

  if (def.type === 'enum') {
    const allowed = optionSet(def);
    if (!allowed || !allowed.has(value)) {
      return { ok: false, state: ANSWER_STATES.NOT_ANSWERED, value: null, error: 'invalid_enum' };
    }
    return { ok: true, state: ANSWER_STATES.ANSWERED, value };
  }

  if (def.type === 'text') {
    const text = typeof value === 'string' ? value.trim() : '';
    const max = def.value?.maxLength ?? 500;
    if (!text) return { ok: true, state: ANSWER_STATES.NOT_ANSWERED, value: null };
    if (text.length > max) {
      return { ok: false, state: ANSWER_STATES.NOT_ANSWERED, value: null, error: 'text_too_long' };
    }
    return { ok: true, state: ANSWER_STATES.ANSWERED, value: text };
  }

  return { ok: false, state: ANSWER_STATES.NOT_ANSWERED, value: null, error: 'unsupported_type' };
}

function isSignificantCell(cell) {
  if (!cell || typeof cell !== 'object') return false;
  return (
    cell.state === ANSWER_STATES.ANSWERED ||
    cell.state === ANSWER_STATES.ABSENT ||
    cell.state === ANSWER_STATES.DECLINED
  );
}

export function emptyExerciseAssessmentItem(exerciseId, extras = {}) {
  const dimensions = {};
  for (const dim of EXERCISE_ASSESSMENT_ACTIVE_DIMS) {
    dimensions[dim] = emptyCell();
  }
  return {
    exerciseId: String(exerciseId),
    storageKey: extras.storageKey != null ? String(extras.storageKey) : null,
    occurrenceKey: extras.occurrenceKey != null ? String(extras.occurrenceKey) : null,
    displayNameSnapshot:
      typeof extras.displayNameSnapshot === 'string' ? extras.displayNameSnapshot : null,
    dimensions,
    provenance: 'session_feedback_af1',
    updatedAt: null
  };
}

/**
 * Normalise un brouillon d’évaluations.
 * @param {object} draft — { [exerciseId]: item } ou { schemaVersion, items }
 * @param {{ allowedExerciseIds?: string[] }} [context]
 */
export function normalizeExerciseAssessmentsDraft(draft, context = {}) {
  const errors = [];
  const rawItems = isPlainObject(draft?.items)
    ? draft.items
    : isPlainObject(draft)
      ? draft
      : {};
  const allowed = Array.isArray(context.allowedExerciseIds)
    ? new Set(context.allowedExerciseIds.map(String))
    : null;

  const items = {};
  for (const [rawId, rawItem] of Object.entries(rawItems)) {
    const exerciseId = String(rawItem?.exerciseId || rawId);
    if (!exerciseId) {
      errors.push({ exerciseId: rawId, error: 'missing_exercise_id' });
      continue;
    }
    if (allowed && !allowed.has(exerciseId)) {
      errors.push({ exerciseId, error: 'exercise_not_in_session' });
      continue;
    }
    if (!isPlainObject(rawItem)) {
      errors.push({ exerciseId, error: 'invalid_item' });
      continue;
    }

    const dimensions = {};
    const srcDims = isPlainObject(rawItem.dimensions) ? rawItem.dimensions : {};
    for (const dim of EXERCISE_ASSESSMENT_ACTIVE_DIMS) {
      const result = validateExerciseDimCell(dim, srcDims[dim]);
      if (!result.ok && srcDims[dim] != null) {
        errors.push({ exerciseId, dim, error: result.error });
      }
      dimensions[dim] = { state: result.state, value: result.value };
    }

    const hasAny = EXERCISE_ASSESSMENT_ACTIVE_DIMS.some((d) => isSignificantCell(dimensions[d]));
    const explicitClear = rawItem._clear === true || rawItem.clear === true || rawItem.cleared === true;
    if (!hasAny && !explicitClear) continue;

    const storageKey =
      rawItem.storageKey != null && String(rawItem.storageKey).trim()
        ? String(rawItem.storageKey)
        : null;
    const occurrenceKey =
      rawItem.occurrenceKey != null && String(rawItem.occurrenceKey).trim()
        ? String(rawItem.occurrenceKey)
        : null;
    const mapKey =
      assessmentMapKey({ exerciseId, occurrenceKey, storageKey }) || exerciseId;

    items[mapKey] = {
      exerciseId,
      storageKey,
      occurrenceKey,
      displayNameSnapshot:
        typeof rawItem.displayNameSnapshot === 'string' ? rawItem.displayNameSnapshot : null,
      dimensions,
      provenance: 'session_feedback_af1',
      updatedAt: typeof rawItem.updatedAt === 'string' ? rawItem.updatedAt : null,
      ...(explicitClear && !hasAny ? { cleared: true } : {})
    };
  }

  return {
    schemaVersion: EXERCISE_ASSESSMENT_SCHEMA_VERSION,
    items,
    errors
  };
}

export function hasSignificantExerciseAssessments(block) {
  const items = isPlainObject(block?.items) ? block.items : isPlainObject(block) ? block : {};
  for (const item of Object.values(items)) {
    if (!isPlainObject(item?.dimensions)) continue;
    if (item.cleared === true) return true;
    for (const cell of Object.values(item.dimensions)) {
      if (isSignificantCell(cell)) return true;
    }
  }
  return false;
}

/** Lit le bloc brut (inclut tombstones) pour sync / merge. */
export function exerciseAssessmentsBlockFromStored(raw) {
  if (!isPlainObject(raw)) {
    return { schemaVersion: EXERCISE_ASSESSMENT_SCHEMA_VERSION, items: {} };
  }
  const block = isPlainObject(raw.exerciseAssessments) ? raw.exerciseAssessments : raw;
  const itemsIn = isPlainObject(block.items) ? block.items : {};
  const items = {};
  for (const [id, item] of Object.entries(itemsIn)) {
    if (!isPlainObject(item)) continue;
    const exerciseId = String(item.exerciseId || id);
    const storageKey = item.storageKey != null ? String(item.storageKey) : null;
    const occurrenceKey = item.occurrenceKey != null ? String(item.occurrenceKey) : null;
    const mapKey = assessmentMapKey({ exerciseId, occurrenceKey, storageKey }) || String(id);
    if (item.cleared === true) {
      items[mapKey] = {
        exerciseId,
        storageKey,
        occurrenceKey,
        cleared: true,
        clearedAt: typeof item.clearedAt === 'string' ? item.clearedAt : item.updatedAt || null,
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : item.clearedAt || null,
        provenance: item.provenance || 'session_feedback_af1'
      };
      continue;
    }
    const dims = {};
    const src = isPlainObject(item.dimensions) ? item.dimensions : {};
    for (const dim of EXERCISE_ASSESSMENT_ACTIVE_DIMS) {
      const result = validateExerciseDimCell(dim, src[dim]);
      dims[dim] = { state: result.state, value: result.value };
    }
    if (!EXERCISE_ASSESSMENT_ACTIVE_DIMS.some((d) => isSignificantCell(dims[d]))) continue;
    items[mapKey] = {
      exerciseId,
      storageKey,
      occurrenceKey,
      displayNameSnapshot:
        typeof item.displayNameSnapshot === 'string' ? item.displayNameSnapshot : null,
      dimensions: dims,
      provenance: item.provenance || 'session_feedback_af1',
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : null
    };
  }
  return {
    schemaVersion: Number(block.schemaVersion) || EXERCISE_ASSESSMENT_SCHEMA_VERSION,
    items,
    updatedAt: typeof block.updatedAt === 'string' ? block.updatedAt : null
  };
}

/** Vue UI : exclut les tombstones. */
export function exerciseAssessmentsFromStored(raw) {
  const block = exerciseAssessmentsBlockFromStored(raw);
  const items = {};
  for (const [key, item] of Object.entries(block.items)) {
    if (item?.cleared === true) continue;
    items[key] = item;
  }
  return { ...block, items };
}

/**
 * Merge sparse draft into previous exerciseAssessments block.
 * Idempotent ; préserve items non touchés ; clear → tombstone (anti-résurrection sync).
 */
export function commitExerciseAssessments(previousBlock, draft, options = {}) {
  const now =
    typeof options.now === 'string' && options.now ? options.now : new Date().toISOString();
  const prev = exerciseAssessmentsBlockFromStored(previousBlock);
  const normalized = normalizeExerciseAssessmentsDraft(draft, options.context || {});
  const nextItems = { ...prev.items };

  for (const [mapKey, item] of Object.entries(normalized.items)) {
    const allEmpty = EXERCISE_ASSESSMENT_ACTIVE_DIMS.every(
      (d) =>
        !item.dimensions[d] ||
        item.dimensions[d].state === ANSWER_STATES.NOT_ANSWERED ||
        item.dimensions[d].state === ANSWER_STATES.NOT_ASKED
    );
    if (item.cleared || allEmpty) {
      nextItems[mapKey] = {
        exerciseId: item.exerciseId,
        storageKey: item.storageKey,
        occurrenceKey: item.occurrenceKey,
        cleared: true,
        clearedAt: now,
        updatedAt: now,
        provenance: 'session_feedback_af1'
      };
      continue;
    }
    nextItems[mapKey] = {
      ...item,
      cleared: undefined,
      clearedAt: undefined,
      updatedAt: now
    };
  }

  return {
    ok: true,
    errors: normalized.errors,
    stored: {
      schemaVersion: EXERCISE_ASSESSMENT_SCHEMA_VERSION,
      items: nextItems,
      updatedAt: now
    }
  };
}

/**
 * Documentation AF3 — niveaux de présentation (pas de télémétrie AF1).
 */
export const PRESENTATION_LEVELS = Object.freeze({
  COMPUTED: 'computed',
  CANDIDATE: 'candidate',
  SELECTED: 'selected',
  MOUNTED: 'mounted',
  EXPOSED: 'exposed',
  ANSWERED: 'answered'
});

export const PRESENTATION_COUNTING_RULES_AF3 = Object.freeze({
  presentationEventRequires: PRESENTATION_LEVELS.EXPOSED,
  collapsedSectionDoesNotCountAsExposed: true,
  reactRerenderDoesNotCreateEvent: true,
  reopenDoesNotAutoDoubleCount: true,
  computedCandidateNotPresentation: true
});
