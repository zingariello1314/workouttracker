/**
 * Brouillon d'édition de proposition APE (§§9.3–9.5) — pur, sans React.
 */

import {
  buildSeriesFromEditorPrescription,
  seriesToEditorPrescription
} from '../../prescriptionPickerUtils.js';
import { signatureFromPrescriptionSeries } from './apeFormatSignature.js';
import { seriesTextFromSignature, parseSlotId } from './apePrescriptionPatch.js';
import { calculateApeImpact } from './apeImpact.js';

/**
 * Initialise un brouillon d'édition depuis une proposition.
 */
export function createProposalDraft(proposal, { program = null } = {}) {
  const recommended = proposal?.candidateSignature || null;
  const recommendedSeries = seriesTextFromSignature(recommended);
  const editor = seriesToEditorPrescription({
    series: recommendedSeries.ok ? recommendedSeries.series : '4×5',
    meta: recommended
      ? {
          setCount: recommended.sets,
          repsMin: recommended.repsPerSet ?? recommended.repsMin,
          repsMax: recommended.repsPerSet ?? recommended.repsMax,
          volumeMode: recommended.volumeMode || 'reps'
        }
      : undefined
  });

  const targets = (proposal?.targets || []).map((t) => {
    const beforeSeries = lookupPrescriptionSeries(program, t);
    return {
      ...t,
      selected: true,
      engineRecommended: true,
      userAdded: false,
      overrideSeries: null,
      beforeSeries
    };
  });

  return {
    proposalId: proposal?.id || null,
    editor,
    sharedSignature: recommended,
    recommendedSignature: recommended,
    targets,
    allowPerTargetFormats: false,
    effectiveFrom: new Date().toISOString().slice(0, 10),
    notes: ''
  };
}

export function editorToSignature(editor) {
  const series = buildSeriesFromEditorPrescription(editor);
  return signatureFromPrescriptionSeries(series);
}

/**
 * Construit les patches finaux (une signature par cible sélectionnée).
 * Les cibles userAdded sans preuve moteur sont marquées userChosen.
 */
export function buildDraftSlotPatches(draft) {
  const shared = editorToSignature(draft.editor);
  const selected = (draft.targets || []).filter((t) => t.selected);
  return selected.map((t) => {
    let signature = shared;
    if (draft.allowPerTargetFormats && t.overrideSeries) {
      signature = signatureFromPrescriptionSeries(t.overrideSeries);
    }
    return {
      target: {
        programId: t.programId,
        slotId: t.slotId,
        exerciseOccurrenceId: t.exerciseOccurrenceId
      },
      signature,
      userChosen: Boolean(t.userAdded) || Boolean(t.overrideSeries),
      engineRecommended: t.engineRecommended !== false && !t.userAdded,
      beforeSeries: t.beforeSeries || null
    };
  });
}

export function previewDraftDiff(draft, program) {
  const patches = buildDraftSlotPatches(draft);
  const rows = patches.map((p) => {
    const before =
      p.beforeSeries ||
      lookupPrescriptionSeries(program, p.target) ||
      '—';
    const after = seriesTextFromSignature(p.signature);
    return {
      slotId: p.target.slotId,
      dayKey: parseSlotId(p.target.slotId)?.dayKey || null,
      variant: parseSlotId(p.target.slotId)?.variant || 'main',
      beforeSeries: before,
      afterSeries: after.ok ? after.series : '—',
      userChosen: p.userChosen,
      engineRecommended: p.engineRecommended
    };
  });
  return { patches, rows };
}

export function previewDraftImpact(draft, program) {
  const { patches } = previewDraftDiff(draft, program);
  const impactInput = patches.map((p) => ({
    before: signatureFromPrescriptionSeries(p.beforeSeries || lookupPrescriptionSeries(program, p.target)),
    after: p.signature,
    exerciseOccurrenceId: p.target.exerciseOccurrenceId,
    slotId: p.target.slotId,
    multiplier: 1,
    sessionsPerCycle: 1
  }));
  const perSession = calculateApeImpact(impactInput);
  const cycleMultiplier = Math.max(1, patches.length);
  const perCycle = calculateApeImpact(
    impactInput.map((row) => ({ ...row, multiplier: cycleMultiplier }))
  );
  return { perSession, perCycle, patchCount: patches.length };
}

/**
 * Première occurrence calendaire après effectiveFrom pour les slots sélectionnés.
 * Heuristique : prochain jour de semaine correspondant (dayOfWeek ou nom FR).
 */
export function estimateFirstAffectedOccurrence(draft, { fromYmd = null, program = null } = {}) {
  const from = fromYmd || draft.effectiveFrom || new Date().toISOString().slice(0, 10);
  const selected = (draft.targets || []).filter((t) => t.selected);
  if (!selected.length) return null;

  const dayKeys = selected.map((t) => parseSlotId(t.slotId)?.dayKey).filter(Boolean);
  const start = parseYmd(from);
  for (let i = 0; i < 14; i += 1) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = frenchDayKey(d);
    const dow = d.getDay();
    for (const dayKey of dayKeys) {
      const scheduleDay = program?.schedule?.[dayKey];
      if (dayKey === key) return formatYmd(d);
      if (scheduleDay?.dayOfWeek != null && Number(scheduleDay.dayOfWeek) === dow) {
        return formatYmd(d);
      }
    }
  }
  return from;
}

export function addUserChosenTarget(draft, target) {
  const exists = (draft.targets || []).some((t) => t.slotId === target.slotId);
  if (exists) return draft;
  return {
    ...draft,
    targets: [
      ...(draft.targets || []),
      {
        ...target,
        selected: true,
        engineRecommended: false,
        userAdded: true,
        overrideSeries: null,
        beforeSeries: null
      }
    ]
  };
}

function lookupPrescriptionSeries(program, target) {
  if (!program?.schedule || !target?.slotId) return null;
  const parsed = parseSlotId(target.slotId);
  if (!parsed?.dayKey) return null;
  const day = program.schedule[parsed.dayKey];
  if (!day) return null;
  let list = day.exercises || [];
  if (parsed.variant === 'semaineA') list = day.salleVariants?.semaineA?.exercises || list;
  if (parsed.variant === 'semaineB') list = day.salleVariants?.semaineB?.exercises || [];
  const ex = (list || []).find((e) => String(e.id) === String(target.exerciseOccurrenceId));
  return ex?.series != null ? String(ex.series) : null;
}

function parseYmd(ymd) {
  const [y, m, d] = String(ymd).split('-').map((n) => parseInt(n, 10));
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

function formatYmd(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function frenchDayKey(d) {
  const keys = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  return keys[d.getDay()];
}
