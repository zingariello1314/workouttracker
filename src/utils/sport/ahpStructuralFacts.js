/**
 * Faits structurels pour l’AHP — résistance / format — à partir des profils
 * de séance et des découvertes déjà calculées. Pas de second moteur.
 */

import { buildSessionWorkProfiles } from './sessionWorkProfile';
import { collectResistanceProgressions } from './sessionDemandComparison';

/**
 * Construit les faits AHP de résistance à format comparable + indices de format
 * à volume constant, sans scan O(n²) hors index déjà produit.
 */
export function buildAhpStructuralFacts({
  snapshot = null,
  window = null,
  getExerciseNameById = null,
  discoveries = []
} = {}) {
  if (!snapshot || !window?.start || !window?.end) {
    return {
      resistanceFacts: null,
      formatShiftFacts: null,
      meta: { ran: false, reason: 'window_or_snapshot_missing' }
    };
  }

  const profiles = buildSessionWorkProfiles(snapshot, window, getExerciseNameById);
  const rises = collectResistanceProgressions(profiles.days || []);
  const resistanceFacts =
    rises.length > 0
      ? {
          rises: rises.slice(0, 8),
          coverageOk: true,
          modalityCompatible: true,
          count: rises.length,
          sportKnowledgeRefs: [{ id: 'sk.load_increase_comparable_format', version: '1' }]
        }
      : null;

  const formatFromDiscovery = extractFormatShiftFromDiscoveries(discoveries);
  const volumeConstant = detectVolumeConstantFormatFromProfiles(profiles);
  const formatShiftFacts = formatFromDiscovery || volumeConstant;

  return {
    resistanceFacts,
    formatShiftFacts,
    meta: {
      ran: true,
      strengthDays: profiles.strengthDayCount || 0,
      resistanceRiseCount: rises.length,
      formatFactsSource: formatShiftFacts?.source || null
    }
  };
}

function extractFormatShiftFromDiscoveries(discoveries = []) {
  for (const d of discoveries || []) {
    const m = d?.metrics || {};
    const kind = String(d?.kind || '');
    if (/format|consolidation/i.test(kind) && m.meanRepsA != null && m.meanRepsB != null) {
      return {
        meanRepsA: Number(m.meanRepsA),
        meanRepsB: Number(m.meanRepsB),
        meanSetsA: Number(m.meanSetsA),
        meanSetsB: Number(m.meanSetsB),
        totalRepsA: Number(m.totalRepsA ?? m.volumeBefore),
        totalRepsB: Number(m.totalRepsB ?? m.volumeAfter),
        modalityCompatible: m.modalityCompatible !== false,
        coverageOk: true,
        source: 'existing_discovery',
        redundantWithExistingDetector: true
      };
    }
    if (m.sameVolumeDifferentFormat === true && m.setsTrusted !== false) {
      return {
        meanRepsA: Number(m.repsPerSetBefore ?? m.meanRepsA),
        meanRepsB: Number(m.repsPerSetAfter ?? m.meanRepsB),
        meanSetsA: Number(m.setCountBefore ?? m.meanSetsA),
        meanSetsB: Number(m.setCountAfter ?? m.meanSetsB),
        totalRepsA: Number(m.totalBefore ?? m.totalRepsA),
        totalRepsB: Number(m.totalAfter ?? m.totalRepsB),
        modalityCompatible: true,
        coverageOk: Boolean(m.setsTrusted !== false),
        source: 'same_volume_different_format_metric',
        redundantWithExistingDetector: /format|consolidation/i.test(kind)
      };
    }
  }
  return null;
}

/** Heuristique bornée : même exercice, deux séances trusted, totaux proches, schéma différent. */
function detectVolumeConstantFormatFromProfiles(profiles) {
  const byId = new Map();
  for (const day of profiles?.days || []) {
    for (const ex of day.exercises || []) {
      if (!ex.setsRecorded || ex.setCount == null || ex.repsPerSet == null) continue;
      if (ex.setSource && String(ex.setSource).startsWith('reconstructed')) continue;
      const id = String(ex.id);
      const list = byId.get(id) || [];
      list.push({
        date: day.date,
        name: ex.name,
        setCount: ex.setCount,
        repsPerSet: ex.repsPerSet,
        reps: ex.reps,
        scheme: `${ex.setCount}×${Math.round(ex.repsPerSet)}`
      });
      byId.set(id, list);
    }
  }

  for (const [exerciseId, list] of byId) {
    if (list.length < 2) continue;
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
    const before = sorted[sorted.length - 2];
    const after = sorted[sorted.length - 1];
    if (!before.reps || !after.reps) continue;
    const totalStable = Math.abs(after.reps - before.reps) / before.reps <= 0.08;
    const formatMoved =
      before.setCount !== after.setCount ||
      Math.abs(after.repsPerSet - before.repsPerSet) / Math.max(1, before.repsPerSet) >= 0.12;
    if (!totalStable || !formatMoved) continue;
    return {
      meanRepsA: before.repsPerSet,
      meanRepsB: after.repsPerSet,
      meanSetsA: before.setCount,
      meanSetsB: after.setCount,
      totalRepsA: before.reps,
      totalRepsB: after.reps,
      modalityCompatible: true,
      coverageOk: true,
      setsTrusted: true,
      exerciseId,
      name: after.name || before.name,
      fromDate: before.date,
      toDate: after.date,
      schemeBefore: before.scheme,
      schemeAfter: after.scheme,
      source: 'trusted_session_profiles',
      redundantWithExistingDetector: false,
      sportKnowledgeRefs: [{ id: 'sk.volume_freq_not_capacity', version: '1' }]
    };
  }
  return null;
}
