/**
 * Collecte d'évidences APE depuis workoutData canonique (lecture seule).
 * Réutilise set logs + coches ; n'invente pas de séries.
 */

import { convertToStableNumericId } from '../../workoutExerciseIdResolve.js';
import { APE_PROOF } from './apeConstants.js';
import {
  normalizeLoadContext,
  signatureFromPrescriptionSeries,
  signatureFromRealization
} from './apeFormatSignature.js';
import { buildSlotId, resolveExerciseOccurrenceId } from './apeOccurrenceKeys.js';
import { decideReactiveAdaptation } from './apeReactiveDecide.js';
import { decideAnticipativeTrial } from './apeAnticipativeDecide.js';

/**
 * Clés de stockage possibles pour une occurrence à une date.
 * @param {string} dateStr
 * @param {string|number} exerciseOccurrenceId
 */
export function storageKeysForOccurrence(dateStr, exerciseOccurrenceId) {
  const numericId = coerceOccurrenceNumericId(exerciseOccurrenceId);
  const base = `${dateStr}_${numericId}`;
  return [base, `${base}_semaineA`, `${base}_semaineB`];
}

/** Digit-strings (ex. "91001") doivent rester numériques — convertToStableNumericId les hasherait. */
function coerceOccurrenceNumericId(exerciseOccurrenceId) {
  if (typeof exerciseOccurrenceId === 'number' && Number.isFinite(exerciseOccurrenceId)) {
    return exerciseOccurrenceId;
  }
  const raw = String(exerciseOccurrenceId ?? '');
  // Digit-string canonique uniquement si parseInt ne perd pas de zéros initiaux
  // (évite collision « 091001 » ↔ 91001). « 0 » reste 0.
  if (/^\d+$/.test(raw) && String(parseInt(raw, 10)) === raw) {
    return parseInt(raw, 10);
  }
  return convertToStableNumericId(exerciseOccurrenceId);
}

/**
 * @param {object} workoutData
 * @param {string} storageKey
 */
export function buildEvidenceRowFromStorageKey(workoutData, storageKey, opts = {}) {
  if (!workoutData || !storageKey) return null;
  const checked = Boolean(workoutData.checkedExercises?.[storageKey]);
  if (!checked && opts.requireChecked !== false) return null;

  const dateStr = String(storageKey).slice(0, 10);
  const structured = workoutData.exerciseSetLogs?.[storageKey];
  const hasStructured = Array.isArray(structured?.sets) && structured.sets.length > 0;
  const totalRaw = workoutData.reps?.[storageKey];
  const hasExplicitTotal =
    totalRaw != null &&
    String(totalRaw).trim() !== '' &&
    Number.isFinite(Number(totalRaw));
  const totalReps = hasExplicitTotal ? Number(totalRaw) : null;

  let structureProof = APE_PROOF.UNKNOWN;
  let sets = [];
  if (hasStructured) {
    const inferenceMethod = structured?.inference?.method;
    const confidence = structured?.inference?.confidence;
    if (inferenceMethod && inferenceMethod !== 'manual' && confidence != null && confidence < 1) {
      structureProof = APE_PROOF.RECONSTRUCTED;
    } else {
      structureProof = APE_PROOF.CONFIRMED;
    }
    sets = structured.sets.map((s) => ({
      reps: Math.max(0, Math.floor(Number(s?.reps) || 0)),
      weight: s?.weight != null && Number.isFinite(Number(s.weight)) ? Number(s.weight) : null,
      weightMode: s?.weightMode
    }));
  } else if (totalReps != null && totalReps > 0) {
    structureProof = APE_PROOF.TOTAL_ONLY;
  }

  // Séries structurées = source ; un total legacy absent/0 ne crée pas de contradiction.
  const signature = signatureFromRealization({
    sets: hasStructured ? sets : [],
    totalReps: hasStructured
      ? totalReps != null && totalReps > 0
        ? totalReps
        : null
      : totalReps,
    structureProof
  });

  const firstWeight = sets.find((s) => s.weight != null)?.weight;
  const weightMode = sets.find((s) => s.weightMode)?.weightMode;
  const load = normalizeLoadContext({
    weight: firstWeight ?? null,
    weightMode: weightMode || null,
    bodyweightKnown: firstWeight == null && opts.bodyweightKnown === true,
    explicitZero: firstWeight === 0
  });
  const storedVariant = storageKey.endsWith('_semaineA')
    ? 'semaineA'
    : storageKey.endsWith('_semaineB')
      ? 'semaineB'
      : 'main';
  const explicitSlotId =
    structured?.sourceSlotId || structured?.slotId || structured?.inference?.sourceSlotId || null;

  return {
    date: dateStr,
    slotId: explicitSlotId || opts.slotId || null,
    variant: structured?.variant || storedVariant,
    realizationId: `real:${storageKey}`,
    storageKey,
    signature,
    load,
    structureProof: signature.structureProof,
    planProof: opts.planProof || 'demonstrated',
    identityProof: opts.identityAmbiguous ? APE_PROOF.UNKNOWN : APE_PROOF.CONFIRMED,
    identityAmbiguous: Boolean(opts.identityAmbiguous),
    confirmed: checked,
    workType: opts.workType || 'classique',
    relation: opts.relation || 'supports',
    feelFavorable: opts.feelFavorable,
    difficultyHigh: opts.difficultyHigh,
    realizationVersion: structured?.loggedAt || null
  };
}

/**
 * Collecte les preuves d'une occurrence sur une liste de dates / ou scan des coches.
 *
 * @param {object} args
 * @param {object} args.workoutData
 * @param {string} args.exerciseOccurrenceId
 * @param {string[]} [args.dates]
 * @param {string} [args.slotId]
 * @param {number} [args.maxDays=84]
 */
export function collectEvidenceForOccurrence(args = {}) {
  const { workoutData, exerciseOccurrenceId, slotId = null, maxDays = 84 } = args;
  if (!workoutData || exerciseOccurrenceId == null) return [];

  let dates = Array.isArray(args.dates) ? [...args.dates] : null;
  if (!dates) {
    const checked = workoutData.checkedExercises || {};
    const numericId = String(coerceOccurrenceNumericId(exerciseOccurrenceId));
    dates = Object.keys(checked)
      .filter((k) => checked[k])
      .filter((k) => {
        const rest = k.slice(11);
        const idPart = rest.replace(/_semaineA$|_semaineB$/, '');
        return idPart === numericId;
      })
      .map((k) => k.slice(0, 10));
    dates = [...new Set(dates)].sort();
    if (dates.length > maxDays) dates = dates.slice(-maxDays);
  }

  const rows = [];
  for (const dateStr of dates) {
    const keys = storageKeysForOccurrence(dateStr, exerciseOccurrenceId);
    let row = null;
    for (const key of keys) {
      row = buildEvidenceRowFromStorageKey(workoutData, key, {
        slotId,
        bodyweightKnown: args.bodyweightKnown,
        planProof: args.planProof,
        identityAmbiguous: args.identityAmbiguous
      });
      if (row) break;
    }
    if (row) rows.push(row);
  }
  return rows.sort((a, b) => String(a.date).localeCompare(String(b.date)));
}

/**
 * Cibles d'occurrence dans un programme (tous les slots où l'exo apparaît).
 * @param {object} program
 * @param {string} exerciseOccurrenceId
 */
export function findProgramTargetsForOccurrence(program, exerciseOccurrenceId) {
  const targets = [];
  const occ = String(exerciseOccurrenceId);
  const schedule = program?.schedule;
  if (!schedule) return targets;

  for (const dayKey of Object.keys(schedule)) {
    const day = schedule[dayKey];
    if (!day) continue;
    const lists = [
      { variant: 'main', exercises: day.exercises },
      { variant: 'semaineA', exercises: day.salleVariants?.semaineA?.exercises },
      { variant: 'semaineB', exercises: day.salleVariants?.semaineB?.exercises }
    ];
    for (const list of lists) {
      if (!Array.isArray(list.exercises)) continue;
      for (let exerciseIndex = 0; exerciseIndex < list.exercises.length; exerciseIndex += 1) {
        const ex = list.exercises[exerciseIndex];
        if (resolveExerciseOccurrenceId(ex) === occ) {
          targets.push({
            programId: String(program.id),
            slotId: buildSlotId(dayKey, list.variant),
            exerciseOccurrenceId: occ,
            prescriptionSeries: ex.series || '',
            dayKey,
            variant: list.variant,
            dayOfWeek: normalizeDayOfWeek(day.dayOfWeek ?? day.weekdayIndex ?? day.weekday),
            exerciseIndex
          });
        }
      }
    }
  }
  return targets;
}

/**
 * Évalue réactif + anticipatif pour une occurrence programme (pur).
 * Les preuves de chaque cible sont taguées avec leur slotId.
 */
export function evaluateApeForOccurrence({
  program,
  workoutData,
  exerciseOccurrenceId,
  policy = null,
  locked = false,
  bodyweightKnown = true
} = {}) {
  const targets = findProgramTargetsForOccurrence(program, exerciseOccurrenceId);
  if (!targets.length) {
    return { ok: false, reason: 'occurrence_not_in_program', reactive: null, anticipative: null };
  }

  // Prescription de référence = première cible (souvent identique ; sinon décision par cible)
  const bySeries = new Map();
  for (const t of targets) {
    const key = t.prescriptionSeries || '';
    if (!bySeries.has(key)) bySeries.set(key, []);
    bySeries.get(key).push(t);
  }

  const groups = [];
  for (const [series, groupTargets] of bySeries.entries()) {
    const evidence = [];
    const rows = collectEvidenceForOccurrence({
      workoutData,
      exerciseOccurrenceId,
      bodyweightKnown
    });
    for (const row of rows) {
      const target = resolveEvidenceTarget(row, groupTargets);
      if (target) evidence.push({ ...row, slotId: target.slotId });
    }

    const evidenceSorted = evidence.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const reactive = decideReactiveAdaptation({
      prescriptionSeries: series,
      evidence: evidenceSorted,
      targets: groupTargets.map((t) => ({
        programId: t.programId,
        slotId: t.slotId,
        exerciseOccurrenceId: t.exerciseOccurrenceId
      })),
      policy,
      locked
    });
    const anticipative = decideAnticipativeTrial({
      prescriptionSeries: series,
      evidence: evidenceSorted,
      policy,
      locked,
      reactiveProposalActive: Boolean(reactive?.proposeRevision)
    });

    groups.push({
      prescriptionSeries: series,
      prescription: signatureFromPrescriptionSeries(series),
      targets: groupTargets,
      evidenceCount: evidenceSorted.length,
      reactive,
      anticipative
    });
  }

  return { ok: true, reason: null, groups, targets };
}

function resolveEvidenceTarget(row, targets) {
  if (targets.length === 1) return targets[0];
  if (row.slotId) {
    const explicit = targets.find((target) => target.slotId === row.slotId);
    if (explicit) return explicit;
  }
  const weekday = weekdayIndexFromYmd(row.date);
  if (weekday != null) {
    const byIndex = targets.find(
      (target) =>
        target.dayOfWeek === weekday &&
        (!row.variant || target.variant === row.variant)
    );
    if (byIndex) return byIndex;
  }
  // Repli de compatibilité pour les programmes historiques dont les clés sont
  // des libellés de jour. Intl évite toute table de noms codée en dur.
  const localized = localizedWeekdayKeys(row.date);
  return targets.find(
    (target) =>
      localized.has(normalizeDayLabel(target.dayKey)) &&
      (!row.variant || target.variant === row.variant)
  ) || null;
}

function weekdayIndexFromYmd(ymd) {
  const m = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(d.getTime())) return null;
  return d.getDay();
}

function localizedWeekdayKeys(ymd) {
  const weekday = weekdayIndexFromYmd(ymd);
  if (weekday == null) return new Set();
  const m = String(ymd).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const locales = ['fr-FR', 'en-US'];
  return new Set(
    locales.map((locale) =>
      normalizeDayLabel(new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(date))
    )
  );
}

function normalizeDayOfWeek(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n <= 6 ? n : null;
}

function normalizeDayLabel(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
