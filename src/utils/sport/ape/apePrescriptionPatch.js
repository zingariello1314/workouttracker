/**
 * Construction pure d'un patch de prescription programme.
 * N'écrit pas : produit un diff validé pour le service canonique (updateProgram).
 */

import { buildSeriesFromEditorPrescription } from '../../prescriptionPickerUtils.js';
import { APE_REASON } from './apeConstants.js';
import { signatureFromPrescriptionSeries } from './apeFormatSignature.js';
import { buildSlotId, resolveExerciseOccurrenceId } from './apeOccurrenceKeys.js';

/**
 * Convertit une signature uniforme en texte `series` supporté par Programme.
 * @param {object} signature
 * @returns {{ ok: boolean, series?: string, reason?: string }}
 */
export function seriesTextFromSignature(signature) {
  if (!signature || signature.kind === 'empty' || signature.kind === 'contradictory') {
    return { ok: false, reason: APE_REASON.UNSUPPORTED_PRESCRIPTION };
  }
  if (signature.kind === 'total_only') {
    return { ok: false, reason: APE_REASON.TOTAL_WITHOUT_SETS };
  }
  if (signature.kind === 'uniform_reps') {
    const series = buildSeriesFromEditorPrescription({
      volumeMode: 'reps',
      setCount: signature.sets,
      repsMin: signature.repsPerSet,
      repsMax: signature.repsPerSet,
      repsScope: 'total',
      useRange: false
    });
    return { ok: true, series };
  }
  if (signature.kind === 'uniform_duration') {
    const volumeMode = signature.volumeMode === 'minutes' ? 'minutes' : 'seconds';
    const series = buildSeriesFromEditorPrescription({
      volumeMode,
      setCount: signature.sets,
      repsMin: signature.repsPerSet,
      repsMax: signature.repsPerSet,
      repsScope: 'total',
      useRange: false
    });
    return { ok: true, series };
  }
  if (signature.kind === 'heterogeneous_vector' && Array.isArray(signature.vector)) {
    // Le modèle Programme actuel privilégie n×r ; vecteur exact = texte libre si nécessaire.
    // On refuse l'écriture silencieuse d'une moyenne.
    return {
      ok: false,
      reason: APE_REASON.HETEROGENEOUS_VECTOR,
      suggestedFreeText: signature.vector.join('-')
    };
  }
  return { ok: false, reason: APE_REASON.UNSUPPORTED_PRESCRIPTION };
}

/**
 * Applique un patch ciblé sur une copie du programme (immutable).
 * Ne touche que `series` (+ meta setCount/reps) des occurrences sélectionnées.
 *
 * @param {object} program
 * @param {Array<{ slotId: string, exerciseOccurrenceId: string }>} targets
 * @param {object} candidateSignature
 * @param {{ expectedStructureFingerprint?: string|null }} [opts]
 */
export function applyPrescriptionPatchToProgram(program, targets, candidateSignature, opts = {}) {
  const seriesResult = seriesTextFromSignature(candidateSignature);
  if (!seriesResult.ok) {
    return {
      ok: false,
      reason: seriesResult.reason,
      suggestedFreeText: seriesResult.suggestedFreeText || null,
      program: null,
      changed: []
    };
  }

  if (!program?.schedule || typeof program.schedule !== 'object') {
    return { ok: false, reason: 'no_schedule', program: null, changed: [] };
  }

  const next = {
    ...program,
    schedule: { ...program.schedule }
  };
  const changed = [];
  const missing = [];

  for (const target of targets || []) {
    const parsed = parseSlotId(target.slotId);
    if (!parsed?.dayKey) {
      missing.push({ target, reason: 'bad_slot' });
      continue;
    }
    const day = next.schedule[parsed.dayKey];
    if (!day) {
      missing.push({ target, reason: 'day_missing' });
      continue;
    }

    const listPath = resolveExerciseList(day, parsed.variant);
    if (!listPath) {
      missing.push({ target, reason: 'variant_missing' });
      continue;
    }

    const exercises = [...(listPath.exercises || [])];
    const idx = exercises.findIndex(
      (ex) => resolveExerciseOccurrenceId(ex) === String(target.exerciseOccurrenceId)
    );
    if (idx < 0) {
      missing.push({ target, reason: 'occurrence_missing' });
      continue;
    }

    const before = exercises[idx];
    const beforeSeries = String(before.series || '');
    if (beforeSeries === seriesResult.series) {
      continue;
    }

    const updated = {
      ...before,
      series: seriesResult.series,
      meta: {
        ...(before.meta || {}),
        setCount: candidateSignature.sets,
        repsMin: candidateSignature.repsPerSet,
        repsMax: candidateSignature.repsPerSet,
        volumeMode: candidateSignature.volumeMode || 'reps'
      }
    };
    exercises[idx] = updated;

    if (listPath.kind === 'main') {
      next.schedule[parsed.dayKey] = { ...day, exercises };
    } else {
      const salleVariants = { ...(day.salleVariants || {}) };
      const week = { ...(salleVariants[listPath.weekKey] || {}), exercises };
      salleVariants[listPath.weekKey] = week;
      next.schedule[parsed.dayKey] = { ...day, salleVariants };
    }

    changed.push({
      slotId: target.slotId,
      exerciseOccurrenceId: target.exerciseOccurrenceId,
      beforeSeries,
      afterSeries: seriesResult.series,
      beforeSignature: signatureFromPrescriptionSeries(beforeSeries),
      afterSignature: candidateSignature
    });
  }

  if (!changed.length) {
    return {
      ok: missing.length === 0,
      reason: missing.length ? 'targets_unresolved' : 'noop',
      program: missing.length ? null : next,
      changed,
      missing
    };
  }

  return {
    ok: missing.length === 0,
    reason: missing.length ? 'partial' : 'patched',
    program: next,
    changed,
    missing,
    series: seriesResult.series
  };
}

/**
 * @param {string} slotId — produit par buildSlotId
 */
export function parseSlotId(slotId) {
  const raw = String(slotId || '');
  const m = raw.match(/^slot:([^|]+)\|(.+)$/);
  if (!m) {
    // compat : jour nu
    if (raw && !raw.includes('|')) return { dayKey: raw, variant: 'main' };
    return null;
  }
  return { dayKey: m[1], variant: m[2] };
}

function resolveExerciseList(day, variant) {
  if (!variant || variant === 'main') {
    return { kind: 'main', exercises: day.exercises || [] };
  }
  if (variant === 'semaineA' || variant === 'semaineB') {
    const week = day.salleVariants?.[variant];
    if (!week) return null;
    return { kind: 'variant', weekKey: variant, exercises: week.exercises || [] };
  }
  return null;
}

export { buildSlotId };
