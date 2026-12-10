/**
 * MAFE AF3.1 — mémoire adaptative (événements + projections).
 * Locale, versionnée, reconstructible. Sans télémétrie externe.
 */

export const MEMORY_SCHEMA_VERSION = 1;
export const ADAPTIVE_POLICY_VERSION = 'AF3.1-2026-12-10';

/** @typedef {'evaluated'|'candidate'|'selected'|'mounted'|'exposed'|'answered'|'skipped'|'utility_vote'|'preference'} MemoryEventType */

export const MEMORY_EVENT_TYPES = Object.freeze({
  EVALUATED: 'evaluated',
  CANDIDATE: 'candidate',
  SELECTED: 'selected',
  MOUNTED: 'mounted',
  EXPOSED: 'exposed',
  ANSWERED: 'answered',
  SKIPPED: 'skipped',
  UTILITY_VOTE: 'utility_vote',
  PREFERENCE: 'preference'
});

export const ADAPTIVE_STATES = Object.freeze({
  NEW: 'new',
  ACTIVE: 'active',
  SPACED: 'spaced',
  DORMANT: 'dormant',
  REACTIVATED: 'reactivated'
});

export const UTILITY_VOTES = Object.freeze({
  USEFUL: 'useful',
  USELESS_IN_CONTEXT: 'useless_in_context',
  TOO_REPETITIVE: 'too_repetitive'
});

export const PREFERENCE_KINDS = Object.freeze({
  AUTO_DISABLE: 'auto_disable',
  AUTO_ENABLE: 'auto_enable'
});

/**
 * Politique d’état — seuils AF3 conservés (pas de recalibration arbitraire AF3.1).
 */
export const AF3_STATE_POLICY = Object.freeze({
  MIN_EXPOSURES_FOR_SPACING: 3,
  NEGATIVE_NONE_FOR_SPACING: 3,
  USELESS_VOTES_FOR_DORMANT: 2,
  REPETITIVE_VOTES_FOR_SPACING: 2,
  SPACING_DAYS: 5,
  DORMANT_DAYS: 14,
  MIN_OBS_FOR_CONFIDENCE: 3
});

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function emptySessionFeedbackMemory() {
  return {
    schemaVersion: MEMORY_SCHEMA_VERSION,
    policyVersion: ADAPTIVE_POLICY_VERSION,
    events: [],
    projections: {},
    preferences: {},
    updatedAt: null
  };
}

export function sessionFeedbackMemoryFromStored(raw) {
  if (!isPlainObject(raw)) return emptySessionFeedbackMemory();
  return {
    schemaVersion: Number(raw.schemaVersion) || MEMORY_SCHEMA_VERSION,
    policyVersion: raw.policyVersion || ADAPTIVE_POLICY_VERSION,
    events: Array.isArray(raw.events) ? raw.events.filter(isPlainObject) : [],
    projections: isPlainObject(raw.projections) ? { ...raw.projections } : {},
    preferences: isPlainObject(raw.preferences) ? { ...raw.preferences } : {},
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : null
  };
}

/**
 * Identifiant stable d’événement — idempotence d’append.
 */
export function makeMemoryEventId(parts = {}) {
  const bits = [
    parts.type || 'evt',
    parts.questionId || '-',
    parts.sessionDate || '-',
    parts.opportunityKey || '0',
    parts.suffix || '0'
  ];
  return bits.join('::');
}

/** Clé logique d’un vote d’utilité (modification/annulation sans multi-comptage). */
export function makeUtilityLogicalKey(questionId, sessionDate) {
  return `utility:${String(questionId)}:${sessionDate || 'na'}`;
}

/**
 * Ajoute un événement si l’id n’existe pas encore.
 */
export function appendMemoryEvent(memory, event) {
  const base = sessionFeedbackMemoryFromStored(memory);
  if (!isPlainObject(event) || !event.id || !event.type || !event.questionId) {
    return { ok: false, reason: 'invalid_event', memory: base };
  }
  if (base.events.some((e) => e.id === event.id)) {
    return { ok: true, deduped: true, memory: base };
  }
  const next = {
    ...base,
    events: [
      ...base.events,
      {
        id: event.id,
        type: event.type,
        questionId: String(event.questionId),
        sessionDate: event.sessionDate || null,
        at: event.at || new Date().toISOString(),
        /** Date métier de la séance (peut différer de `at` = enregistrement). */
        businessDate: event.businessDate || event.sessionDate || null,
        provenance: event.provenance || 'session_feedback_af3',
        scope: event.scope || 'session',
        catalogVersion: event.catalogVersion || null,
        policyVersion: event.policyVersion || ADAPTIVE_POLICY_VERSION,
        payload: isPlainObject(event.payload) ? event.payload : {},
        opportunityKey: event.opportunityKey || null
      }
    ],
    updatedAt: event.at || new Date().toISOString()
  };
  next.projections = rebuildProjections(next.events, next.preferences);
  return { ok: true, deduped: false, memory: next };
}

export function setQuestionPreference(memory, questionId, preference) {
  const base = sessionFeedbackMemoryFromStored(memory);
  const id = String(questionId);
  const pref = {
    questionId: id,
    kind: preference?.kind || PREFERENCE_KINDS.AUTO_DISABLE,
    enabled: preference?.enabled !== false,
    at: preference?.at || new Date().toISOString(),
    reason: preference?.reason || null,
    /** global | clé de contexte — « inutile ici » reste scopée si fourni */
    scope: preference?.scope || 'global'
  };
  const eventResult = appendMemoryEvent(base, {
    id: makeMemoryEventId({
      type: MEMORY_EVENT_TYPES.PREFERENCE,
      questionId: id,
      sessionDate: pref.at.slice(0, 10),
      opportunityKey: `${pref.kind}:${pref.scope}`,
      suffix: pref.at
    }),
    type: MEMORY_EVENT_TYPES.PREFERENCE,
    questionId: id,
    at: pref.at,
    payload: pref
  });
  const next = eventResult.memory;
  next.preferences = {
    ...next.preferences,
    [id]: pref
  };
  next.projections = rebuildProjections(next.events, next.preferences);
  next.updatedAt = pref.at;
  return { ok: true, memory: next };
}

/**
 * Retire une préférence explicite sans effacer la mémoire apprise (événements).
 */
export function clearQuestionPreference(memory, questionId) {
  const base = sessionFeedbackMemoryFromStored(memory);
  const id = String(questionId);
  if (!base.preferences?.[id]) {
    return { ok: true, memory: base, changed: false };
  }
  const at = new Date().toISOString();
  const eventResult = appendMemoryEvent(base, {
    id: makeMemoryEventId({
      type: MEMORY_EVENT_TYPES.PREFERENCE,
      questionId: id,
      sessionDate: at.slice(0, 10),
      opportunityKey: 'cleared',
      suffix: at
    }),
    type: MEMORY_EVENT_TYPES.PREFERENCE,
    questionId: id,
    at,
    payload: { cleared: true, questionId: id }
  });
  const next = eventResult.memory;
  const preferences = { ...next.preferences };
  delete preferences[id];
  next.preferences = preferences;
  next.projections = rebuildProjections(next.events, preferences);
  next.updatedAt = at;
  return { ok: true, memory: next, changed: true };
}

/**
 * Filtre les événements applicables à une décision à l’instant `asOf`.
 * Les événements postérieurs restent stockés mais n’influencent pas la décision.
 * @param {object[]} events
 * @param {string|null} asOf ISO — date/heure de référence de décision
 */
export function filterEventsAsOf(events = [], asOf = null) {
  if (!asOf) return Array.isArray(events) ? [...events] : [];
  const ref = String(asOf);
  return (events || []).filter((e) => {
    if (!e?.at) return true;
    return String(e.at) <= ref;
  });
}

/**
 * Reconstruit les projections depuis les événements (source de vérité).
 * @param {object[]} events
 * @param {object} preferences
 * @param {{ asOf?: string|null }} [opts] — si fourni, ignore les events après asOf
 */
export function rebuildProjections(events = [], preferences = {}, opts = {}) {
  const applicable = filterEventsAsOf(events, opts.asOf || null);
  const byQ = {};
  /** @type {Record<string, Record<string, { vote?: string, at?: string, contextKey?: string|null, cleared?: boolean }>>} */
  const logicalVotes = {};

  for (const e of applicable) {
    if (!e?.questionId) continue;
    const id = String(e.questionId);
    if (!byQ[id]) {
      byQ[id] = emptyProjection(id);
    }
    const p = byQ[id];
    switch (e.type) {
      case MEMORY_EVENT_TYPES.EXPOSED:
        p.exposures += 1;
        p.lastExposureAt = e.at;
        break;
      case MEMORY_EVENT_TYPES.ANSWERED: {
        p.answers += 1;
        p.lastAnswerAt = e.at;
        const sem = e.payload?.semantic || 'answered';
        if (sem === 'negative_none') p.negativeNone += 1;
        else if (sem === 'unknown') p.unknown += 1;
        else if (sem === 'declined') p.declined += 1;
        else if (sem === 'informative') {
          p.informative += 1;
          p.lastInformativeAt = e.at;
        }
        if (e.payload?.value !== undefined) {
          const key = String(e.payload.value);
          p.valueCounts[key] = (p.valueCounts[key] || 0) + 1;
        }
        ensureContextBucket(p, e.payload?.contextKey);
        if (e.payload?.contextKey) {
          const ck = String(e.payload.contextKey);
          if (sem === 'informative') p.contextStats[ck].informative += 1;
          if (sem === 'negative_none' || sem === 'unknown') p.contextStats[ck].lowValue += 1;
        }
        break;
      }
      case MEMORY_EVENT_TYPES.SKIPPED:
        p.skipped += 1;
        break;
      case MEMORY_EVENT_TYPES.UTILITY_VOTE: {
        /**
         * Supersession / annulation seulement si `payload.logicalKey` est fourni.
         * Sinon chaque event compte séparément (compat fixtures historiques).
         */
        const logicalKey =
          e.payload?.logicalKey ||
          e.id ||
          `${e.sessionDate || 'na'}::utility::${e.at || 'x'}`;
        if (!logicalVotes[id]) logicalVotes[id] = {};
        if (e.payload?.cleared) {
          if (e.payload?.logicalKey) {
            logicalVotes[id][e.payload.logicalKey] = { cleared: true, at: e.at };
          }
          // clear sans logicalKey : no-op sur le comptage legacy
        } else {
          logicalVotes[id][logicalKey] = {
            vote: e.payload?.vote,
            at: e.at,
            contextKey: e.payload?.contextKey || null,
            cleared: false
          };
        }
        break;
      }
      case MEMORY_EVENT_TYPES.PREFERENCE:
        // Préférences matérialisées via l’argument preferences (source concurrente évitée).
        break;
      default:
        break;
    }
  }

  for (const id of Object.keys(logicalVotes)) {
    if (!byQ[id]) byQ[id] = emptyProjection(id);
    const p = byQ[id];
    for (const entry of Object.values(logicalVotes[id])) {
      if (entry.cleared || !entry.vote) continue;
      if (entry.vote === UTILITY_VOTES.USEFUL) p.votesUseful += 1;
      if (entry.vote === UTILITY_VOTES.USELESS_IN_CONTEXT) p.votesUseless += 1;
      if (entry.vote === UTILITY_VOTES.TOO_REPETITIVE) p.votesRepetitive += 1;
      p.lastUtilityVote = entry.vote;
      p.lastUtilityAt = entry.at || p.lastUtilityAt;
      if (entry.contextKey) {
        ensureContextBucket(p, entry.contextKey);
        const cs = p.contextStats[entry.contextKey];
        if (entry.vote === UTILITY_VOTES.USEFUL) cs.votesUseful += 1;
        if (entry.vote === UTILITY_VOTES.USELESS_IN_CONTEXT) cs.votesUseless += 1;
        if (entry.vote === UTILITY_VOTES.TOO_REPETITIVE) cs.votesRepetitive += 1;
      }
    }
  }

  for (const id of Object.keys(byQ)) {
    byQ[id].adaptiveState = deriveAdaptiveState(byQ[id], preferences[id]);
    byQ[id].preference = preferences[id] || null;
    byQ[id].adaptiveStateByContext = {};
    for (const ck of Object.keys(byQ[id].contextStats || {})) {
      byQ[id].adaptiveStateByContext[ck] = deriveAdaptiveState(
        projectionForContext(byQ[id], ck),
        preferences[id]
      );
    }
  }
  for (const id of Object.keys(preferences || {})) {
    if (!byQ[id]) {
      byQ[id] = emptyProjection(id);
      byQ[id].preference = preferences[id];
      byQ[id].adaptiveState = deriveAdaptiveState(byQ[id], preferences[id]);
      byQ[id].adaptiveStateByContext = {};
    }
  }
  return byQ;
}

function ensureContextBucket(p, contextKey) {
  if (!contextKey) return;
  const ck = String(contextKey);
  if (!p.contextStats[ck]) {
    p.contextStats[ck] = {
      informative: 0,
      lowValue: 0,
      votesUseful: 0,
      votesUseless: 0,
      votesRepetitive: 0
    };
  }
}

/** Projection locale à un contexte pour dériver l’état adaptatif. */
export function projectionForContext(projection, contextKey) {
  const base = emptyProjection(projection?.questionId || 'x');
  const cs = projection?.contextStats?.[contextKey];
  if (!cs) return base;
  return {
    ...base,
    exposures: projection.exposures || 0,
    answers: (cs.informative || 0) + (cs.lowValue || 0),
    informative: cs.informative || 0,
    negativeNone: cs.lowValue || 0,
    votesUseful: cs.votesUseful || 0,
    votesUseless: cs.votesUseless || 0,
    votesRepetitive: cs.votesRepetitive || 0,
    lastUtilityAt: projection.lastUtilityAt,
    lastExposureAt: projection.lastExposureAt,
    contextStats: { [contextKey]: { ...cs } }
  };
}

function emptyProjection(questionId) {
  return {
    questionId,
    exposures: 0,
    answers: 0,
    informative: 0,
    negativeNone: 0,
    unknown: 0,
    declined: 0,
    skipped: 0,
    votesUseful: 0,
    votesUseless: 0,
    votesRepetitive: 0,
    lastExposureAt: null,
    lastAnswerAt: null,
    lastInformativeAt: null,
    lastUtilityVote: null,
    lastUtilityAt: null,
    valueCounts: {},
    contextStats: {},
    adaptiveState: ADAPTIVE_STATES.NEW,
    adaptiveStateByContext: {},
    preference: null
  };
}

export function deriveAdaptiveState(projection, preference) {
  if (preference?.kind === PREFERENCE_KINDS.AUTO_DISABLE && preference.enabled !== false) {
    // Préférence distincte — hard_block via resolvePreference, pas via cet état.
  }
  const p = projection || emptyProjection('x');
  const pol = AF3_STATE_POLICY;
  const hasSignal =
    p.exposures > 0 ||
    p.answers > 0 ||
    p.votesUseful > 0 ||
    p.votesUseless > 0 ||
    p.votesRepetitive > 0;
  if (!hasSignal) return ADAPTIVE_STATES.NEW;
  if (p.votesUseless >= pol.USELESS_VOTES_FOR_DORMANT) return ADAPTIVE_STATES.DORMANT;
  if (
    p.votesRepetitive >= pol.REPETITIVE_VOTES_FOR_SPACING ||
    (p.negativeNone >= pol.NEGATIVE_NONE_FOR_SPACING &&
      p.exposures >= pol.MIN_EXPOSURES_FOR_SPACING)
  ) {
    return ADAPTIVE_STATES.SPACED;
  }
  if (p.adaptiveState === ADAPTIVE_STATES.REACTIVATED) return ADAPTIVE_STATES.REACTIVATED;
  return ADAPTIVE_STATES.ACTIVE;
}

/**
 * État effectif pour un contexte de décision.
 * « Inutile ici » ne généralise pas automatiquement à un autre contexte observé.
 */
export function effectiveAdaptiveState(projection, contextKey = null) {
  if (!projection) return ADAPTIVE_STATES.NEW;
  if (contextKey && projection.adaptiveStateByContext?.[contextKey]) {
    return projection.adaptiveStateByContext[contextKey];
  }
  if (contextKey && projection.contextStats) {
    const keys = Object.keys(projection.contextStats);
    if (keys.length > 0 && !projection.contextStats[contextKey]) {
      // Observations ailleurs seulement → repli : pas de sommeil local
      if (projection.adaptiveState === ADAPTIVE_STATES.DORMANT) {
        return ADAPTIVE_STATES.ACTIVE;
      }
      if (projection.adaptiveState === ADAPTIVE_STATES.SPACED) {
        return ADAPTIVE_STATES.ACTIVE;
      }
    }
  }
  return projection.adaptiveState || ADAPTIVE_STATES.NEW;
}

/**
 * Fusion mémoire locale / remote — union d’events par id, prefs les plus récentes.
 * Les annulations (cleared) restent des events ; rebuild applique la résolution logique.
 */
export function mergeSessionFeedbackMemory(local, remote) {
  const L = sessionFeedbackMemoryFromStored(local);
  const R = sessionFeedbackMemoryFromStored(remote);
  const byId = new Map();
  for (const e of [...L.events, ...R.events]) {
    if (!e?.id) continue;
    if (!byId.has(e.id)) byId.set(e.id, e);
  }
  const events = [...byId.values()].sort((a, b) =>
    String(a.at || '').localeCompare(String(b.at || ''))
  );
  const preferences = { ...L.preferences };
  for (const [qid, pref] of Object.entries(R.preferences || {})) {
    const prev = preferences[qid];
    if (!prev || String(pref.at || '') >= String(prev.at || '')) {
      preferences[qid] = pref;
    }
  }
  // Préférence cleared côté remote plus récente → retirer
  for (const e of events) {
    if (e.type === MEMORY_EVENT_TYPES.PREFERENCE && e.payload?.cleared && e.questionId) {
      const pref = preferences[e.questionId];
      if (pref && String(e.at || '') >= String(pref.at || '')) {
        delete preferences[e.questionId];
      }
    }
  }
  const updatedAt = [L.updatedAt, R.updatedAt].filter(Boolean).sort().at(-1) || null;
  return {
    schemaVersion: MEMORY_SCHEMA_VERSION,
    policyVersion: ADAPTIVE_POLICY_VERSION,
    events,
    preferences,
    projections: rebuildProjections(events, preferences),
    updatedAt
  };
}

/**
 * Sémantique de réponse AF1 → signal d’apprentissage.
 */
export function classifyAnswerSemantics(questionId, cell) {
  if (!cell || !cell.state) return 'no_answer';
  if (cell.state === 'declined') return 'declined';
  if (cell.state === 'not_applicable') return 'not_applicable';
  if (cell.state === 'not_answered' || cell.state === 'not_asked') return 'no_answer';
  if (cell.state !== 'answered') return 'no_answer';
  const v = cell.value;
  if (v === 'unknown') return 'unknown';
  if (v === 'none' || v === 'no' || (Array.isArray(v) && v.length === 1 && v[0] === 'none')) {
    return 'negative_none';
  }
  return 'informative';
}

/**
 * Table de transitions documentée (AF3.1) — source pour diagnostics / rapport.
 */
export const ADAPTIVE_TRANSITION_TABLE = Object.freeze([
  {
    from: 'new',
    event: 'first_exposure_or_answer_or_vote',
    conditions: 'au moins un signal',
    confidence: 'low',
    to: 'active',
    publication: 'ordinaire si besoin AF2',
    return: 'n/a'
  },
  {
    from: 'active',
    event: 'votes_repetitive>=2 | negative_none>=3 & exposures>=3',
    conditions: 'seuils AF3_STATE_POLICY',
    confidence: '>= MIN_OBS',
    to: 'spaced',
    publication: 'soft_reduce tant que SPACING_DAYS non écoulés',
    return: 'expiration durée seule ≠ besoin ; besoin AF2 requis'
  },
  {
    from: 'active|spaced',
    event: 'votes_useless>=2',
    conditions: 'votes inutiles (scopés contexte si fourni)',
    confidence: 'bornée',
    to: 'dormant',
    publication: 'bloquée (dormant_block) sauf réactivation',
    return: 'signal contextuel documenté ou préférence manuelle'
  },
  {
    from: 'dormant',
    event: 'contextual_reactivation_signal',
    conditions: 'evaluateReactivation ; pas de hard_block',
    confidence: 'signal explicite',
    to: 'reactivated (transitoire) → active',
    publication: 'autorisée si éligibilité+couverture+besoin',
    return: 'peut re-dormir sur nouveaux votes inutiles'
  },
  {
    from: '*',
    event: 'explicit_auto_disable',
    conditions: 'préférence utilisateur',
    confidence: 'explicite',
    to: 'état appris inchangé + pref hard_block',
    publication: 'jamais automatique',
    return: 'réactivation manuelle / clearPreference'
  }
]);
