/**
 * Vérification indépendante du programme durable (contexte IndexedDB).
 * Ne repose pas sur le state React ni sur le retour immédiat de updateProgram.
 */

import { parseSlotId } from './apePrescriptionPatch.js';

/**
 * Compare le programme relu au intent APE (séries des slots patchés).
 * @returns {{ matches: boolean, mismatches: object[], durableProgram: object|null }}
 */
export function verifyDurableProgramMatchesIntent(durableProgram, intent) {
  if (!durableProgram || !intent?.changed?.length) {
    return { matches: false, mismatches: [{ reason: 'missing_durable_or_intent' }], durableProgram };
  }
  const mismatches = [];
  for (const change of intent.changed) {
    const expected = change.afterSeries || change.series;
    const actual = readSeriesAtSlot(durableProgram, change.slotId, change.exerciseOccurrenceId);
    if (actual == null) {
      mismatches.push({ slotId: change.slotId, reason: 'slot_missing', expected, actual: null });
      continue;
    }
    if (expected && String(actual) !== String(expected)) {
      mismatches.push({ slotId: change.slotId, reason: 'series_mismatch', expected, actual });
    }
  }
  // Les slots non ciblés ne doivent pas être exigés ici ; l'appelant peut comparer un before snapshot.
  return { matches: mismatches.length === 0, mismatches, durableProgram };
}

export function readSeriesAtSlot(program, slotId, exerciseOccurrenceId) {
  const parsed = parseSlotId(slotId);
  if (!parsed?.dayKey || !program?.schedule) return null;
  const day = program.schedule[parsed.dayKey];
  if (!day) return null;
  let list = day.exercises || [];
  if (parsed.variant === 'semaineA') list = day.salleVariants?.semaineA?.exercises || list;
  if (parsed.variant === 'semaineB') list = day.salleVariants?.semaineB?.exercises || [];
  const ex = (list || []).find((e) => String(e.id) === String(exerciseOccurrenceId));
  return ex?.series != null ? String(ex.series) : null;
}

/**
 * Vérifie qu'un slot non ciblé a conservé son ancienne série.
 */
export function verifyUntouchedSlotsPreserved(durableProgram, beforeProgram, changedSlotIds) {
  const changed = new Set((changedSlotIds || []).map(String));
  const mismatches = [];
  if (!durableProgram?.schedule || !beforeProgram?.schedule) {
    return { preserved: false, mismatches: [{ reason: 'missing_programs' }] };
  }
  for (const [dayKey, day] of Object.entries(beforeProgram.schedule)) {
    for (const [variant, list] of [
      ['main', day.exercises],
      ['semaineA', day.salleVariants?.semaineA?.exercises],
      ['semaineB', day.salleVariants?.semaineB?.exercises]
    ]) {
      if (!Array.isArray(list)) continue;
      for (const ex of list) {
        const slotId = `slot:${dayKey}|${variant}`;
        if (changed.has(slotId)) continue;
        const after = readSeriesAtSlot(durableProgram, slotId, ex.id);
        if (after != null && String(after) !== String(ex.series || '')) {
          mismatches.push({ slotId, before: ex.series, after });
        }
      }
    }
  }
  return { preserved: mismatches.length === 0, mismatches };
}

/**
 * Interprète le résultat d'une relecture durable + journal.
 */
export function interpretDurablePersistOutcome({
  programWriteOk,
  journalOk,
  durableMatches,
  untouchedPreserved = true
} = {}) {
  if (programWriteOk && durableMatches && untouchedPreserved && journalOk !== false) {
    return { status: 'committed', showSuccess: true };
  }
  if (programWriteOk && durableMatches && journalOk === false) {
    return {
      status: 'uncertain',
      showSuccess: false,
      message: 'Programme durable OK ; journal de révision non confirmé'
    };
  }
  if (programWriteOk && !durableMatches) {
    return {
      status: 'uncertain',
      showSuccess: false,
      message: 'Écriture annoncée mais contenu durable divergent'
    };
  }
  if (!programWriteOk) {
    return { status: 'failed', showSuccess: false, message: 'Programme non persisté' };
  }
  return {
    status: 'uncertain',
    showSuccess: false,
    message: 'État de persistance non vérifié'
  };
}
