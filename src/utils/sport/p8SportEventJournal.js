/**
 * P8 — Journal persistant des corrections / mutations sportives.
 * Distingue eventTime (séance) et knownAt (quand Momentum l’a connu).
 * Les anciennes données sans journal ne sont pas reconstruites rétroactivement.
 */

export const P8_JOURNAL_SCHEMA = 'momentum.p8SportEventJournal.v1';
export const P8_JOURNAL_KEY = 'sportEventJournal';

export function emptySportEventJournal() {
  return {
    schema: P8_JOURNAL_SCHEMA,
    introducedAt: null,
    entries: []
  };
}

export function getSportEventJournal(workoutData) {
  const raw = workoutData?.[P8_JOURNAL_KEY];
  if (!raw || typeof raw !== 'object') return emptySportEventJournal();
  return {
    schema: raw.schema || P8_JOURNAL_SCHEMA,
    introducedAt: raw.introducedAt || null,
    entries: Array.isArray(raw.entries) ? raw.entries : []
  };
}

export function withSportEventJournal(workoutData, journal) {
  return {
    ...(workoutData || {}),
    [P8_JOURNAL_KEY]: {
      schema: P8_JOURNAL_SCHEMA,
      introducedAt: journal.introducedAt || new Date().toISOString().slice(0, 10),
      entries: (journal.entries || []).slice(-400)
    }
  };
}

/**
 * Entrée de journal pour une correction de reps.
 */
export function makeRepCorrectionEntry({
  storageKey,
  eventTime,
  knownAt = null,
  beforeValue,
  afterValue,
  mutationKind = 'historical_session_correction',
  source = 'updateData'
} = {}) {
  const now = knownAt || new Date().toISOString();
  return {
    id: `sev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    field: 'reps',
    storageKey: storageKey || null,
    eventTime: eventTime || (storageKey ? String(storageKey).slice(0, 10) : null),
    knownAt: now,
    beforeValue: beforeValue == null ? null : Number(beforeValue),
    afterValue: afterValue == null ? null : Number(afterValue),
    mutationKind,
    source,
    revisionOf: storageKey || null,
    notSportEvolution: mutationKind !== 'new_session'
  };
}

/**
 * Ajoute des entrées sans muter l’objet d’entrée en place.
 */
export function appendSportEventEntries(workoutData, entries = []) {
  if (!entries.length) return { workoutData, wrote: false, journal: getSportEventJournal(workoutData) };
  const prev = getSportEventJournal(workoutData);
  const next = {
    ...prev,
    introducedAt: prev.introducedAt || new Date().toISOString().slice(0, 10),
    entries: [...prev.entries, ...entries].slice(-400)
  };
  return {
    workoutData: withSportEventJournal(workoutData, next),
    wrote: true,
    journal: next
  };
}

/**
 * Valeur de reps connue à `knowledgeCutoff` (ISO ou YMD).
 * Sans entrée de journal antérieure : utilise la valeur courante (lacune documentée).
 */
export function repsKnownAt(workoutData, storageKey, knowledgeCutoff) {
  const cutoff = String(knowledgeCutoff || '').slice(0, 10);
  const current = workoutData?.reps?.[storageKey];
  const journal = getSportEventJournal(workoutData);
  const relevant = journal.entries
    .filter((e) => e.storageKey === storageKey && e.field === 'reps')
    .sort((a, b) => String(a.knownAt).localeCompare(String(b.knownAt)));

  if (!relevant.length) {
    return {
      value: current == null ? null : Number(current),
      reconstructible: false,
      reason: 'no_journal_entry_for_key — conservation commence à l’introduction du journal'
    };
  }

  // Dernière version connue au plus tard à cutoff.
  let value = relevant[0].beforeValue;
  let applied = null;
  for (const e of relevant) {
    const knownDay = String(e.knownAt || '').slice(0, 10);
    if (cutoff && knownDay && knownDay > cutoff) break;
    value = e.afterValue;
    applied = e;
  }
  // Si cutoff avant toute knownAt : valeur avant première correction.
  const firstKnown = String(relevant[0].knownAt || '').slice(0, 10);
  if (cutoff && firstKnown && cutoff < firstKnown) {
    value = relevant[0].beforeValue;
    return {
      value: value == null ? null : Number(value),
      reconstructible: true,
      reason: 'before_first_known_correction',
      entry: relevant[0]
    };
  }
  return {
    value: value == null ? null : Number(value),
    reconstructible: true,
    reason: applied ? 'journal_replay' : 'initial_before',
    entry: applied
  };
}

/**
 * Matérialise un snapshot « as of » pour rejeu (clone, non destructif).
 */
export function materializeSnapshotAsOf(workoutData, knowledgeCutoff) {
  const cutoff = String(knowledgeCutoff || '').slice(0, 10);
  const base = {
    ...(workoutData || {}),
    reps: { ...(workoutData?.reps || {}) },
    checkedExercises: { ...(workoutData?.checkedExercises || {}) }
  };
  const journal = getSportEventJournal(workoutData);
  const keys = [
    ...new Set(journal.entries.filter((e) => e.field === 'reps' && e.storageKey).map((e) => e.storageKey))
  ];
  const notes = [];
  for (const key of keys) {
    const known = repsKnownAt(workoutData, key, cutoff);
    notes.push({ key, ...known });
    if (!known.reconstructible && known.reason?.startsWith('no_journal')) continue;
    if (known.value == null || known.value === 0) {
      delete base.reps[key];
      delete base.checkedExercises[key];
    } else {
      base.reps[key] = known.value;
      base.checkedExercises[key] = true;
    }
  }
  return {
    snapshot: base,
    knowledgeCutoff: cutoff,
    mode: 'as_of_simulation',
    notes,
    limitation:
      notes.some((n) => !n.reconstructible)
        ? 'Certaines clés n’ont pas de journal — valeur courante conservée (pas d’invention de knownAt).'
        : null
  };
}
