/**
 * Observations silencieuses APE → faits Analyse (§13.3)
 * indépendantes des propositions / décisions utilisateur.
 */

import { APE_FACT_FAMILIES, buildAdaptationFactPacket } from './apeAnalyticalFacts.js';
import { collectEvidenceForOccurrence, findProgramTargetsForOccurrence } from './apeEvidenceFromWorkout.js';
import { signatureFromPrescriptionSeries, formatsConcordant, structureFingerprint } from './apeFormatSignature.js';
import { hardExcludeEvidence } from './apeComparability.js';
import {
  buildEmergenceConsolidationFacts,
  detectObservedProgressionStrategies,
  buildFormatEpisodeTimeline,
  annotateEpisodeLifecycle
} from './apeHistoricalEpisodes.js';

const DOMINANT_MIN_SHARE = 0.6;
const DOMINANT_MIN_COUNT = 3;
const BELOW_MIN_SHARE = 0.5;
const BELOW_MIN_COUNT = 3;
const SINGLE_OUTLIER_MAX = 1;

/**
 * Parcourt le programme + workoutData et produit des faits sans recommandation.
 */
export function collectSilentApeObservations({
  workoutData,
  program,
  occurrenceIds = null,
  window = null
} = {}) {
  if (!program?.schedule || !workoutData) return [];
  const ids =
    Array.isArray(occurrenceIds) && occurrenceIds.length
      ? occurrenceIds
      : collectIds(program);
  const facts = [];

  for (const occurrenceId of ids) {
    const targets = findProgramTargetsForOccurrence(program, occurrenceId);
    if (!targets.length) continue;
    const rows = collectEvidenceForOccurrence({
      workoutData,
      exerciseOccurrenceId: occurrenceId,
      bodyweightKnown: true
    });
    const eligible = [];
    const excluded = [];
    for (const row of rows) {
      const hard = hardExcludeEvidence(row);
      if (hard.excluded) {
        excluded.push({ date: row.date, reason: hard.reason });
        continue;
      }
      eligible.push(row);
    }
    if (!eligible.length) continue;

    const bySeries = new Map();
    for (const t of targets) {
      const key = t.prescriptionSeries || '';
      if (!bySeries.has(key)) bySeries.set(key, []);
      bySeries.get(key).push(t);
    }

    for (const [series, groupTargets] of bySeries.entries()) {
      const prescription = signatureFromPrescriptionSeries(series);
      const phenomenonBase = `${program.id}|${occurrenceId}|${series || 'empty'}`;
      const ranked = rankFormats(eligible, prescription);
      const dominant = ranked.dominant;

      // 2.1 Inadéquation : format dominant ≠ plan, même si quelques séances respectent le plan
      if (
        dominant &&
        !dominant.concordantToPlan &&
        dominant.count >= DOMINANT_MIN_COUNT &&
        dominant.share >= DOMINANT_MIN_SHARE &&
        eligible.length >= 4
      ) {
        facts.push(
          packet({
            phenomenonId: `silent:mismatch:${phenomenonBase}`,
            family: APE_FACT_FAMILIES.PROGRAM_PRACTICE_MISMATCH,
            occurrenceId,
            window,
            beforeSignature: prescription,
            afterSignature: dominant.signature,
            counts: {
              eligible: eligible.length,
              concordant: ranked.concordantCount,
              dominantCount: dominant.count,
              dominantShare: round2(dominant.share),
              excluded: excluded.length,
              planRespectCount: ranked.concordantCount
            },
            measures: {
              dominantFingerprint: dominant.fingerprint,
              recentDominant: ranked.recentDominantFingerprint,
              rule: 'dominant_share_not_requiring_zero_concordance'
            },
            limitations: ['silent_observation', 'no_recommendation']
          })
        );
      }

      // Un seul outlier ≠ inadéquation
      if (
        eligible.length >= 3 &&
        ranked.nonPlanCount === SINGLE_OUTLIER_MAX &&
        ranked.concordantCount === eligible.length - 1
      ) {
        // pas de fait mismatch — variation ponctuelle seulement (peut enrichir variabilité faible)
      }

      // 2.2 Mécanismes de progression (historique, pas propositions)
      facts.push(
        ...buildProgressionMechanismFacts({
          eligible,
          prescription,
          occurrenceId,
          window,
          phenomenonBase
        })
      );

      // 2.3 Émergence / consolidation
      facts.push(
        ...buildEmergenceConsolidationFacts({
          evidenceRows: eligible,
          prescription,
          occurrenceId,
          window,
          phenomenonBase
        })
      );

      // 2.5 Variabilité / coexistence (dominante + fréquences)
      facts.push(
        ...buildVariabilityFacts({
          ranked,
          eligible,
          occurrenceId,
          window,
          phenomenonBase,
          prescription
        })
      );

      // 2.10 Écarts persistants à la baisse (proportion + récence, pas 2 bruts)
      facts.push(
        ...buildPersistentBelowFacts({
          eligible,
          prescription,
          occurrenceId,
          window,
          phenomenonBase,
          ranked
        })
      );

      // 2.11 Stratégies observées
      facts.push(
        ...detectObservedProgressionStrategies({
          evidenceRows: eligible,
          prescription,
          occurrenceId,
          window,
          phenomenonBase
        })
      );

      // 2.4 Spécialisation progressive (pratique divergente entre slots, pas seulement prescriptions)
      if (groupTargets.length >= 2) {
        facts.push(
          ...buildSlotSpecializationFromPractice({
            workoutData,
            occurrenceId,
            groupTargets,
            window,
            phenomenonBase
          })
        );
      }
    }
  }

  return facts;
}

function buildProgressionMechanismFacts({
  eligible,
  prescription,
  occurrenceId,
  window,
  phenomenonBase
}) {
  if (eligible.length < 3) return [];
  const { episodes } = annotateEpisodeLifecycle(
    buildFormatEpisodeTimeline(eligible, { prescription }).episodes
  );
  const progressing = episodes.filter((e) => e.maturity === 'repeated' || e.maturity === 'consolidated');
  if (!progressing.length) return [];

  const last = progressing[progressing.length - 1];
  const mechanisms = [];
  if (prescription && last.signature) {
    if (
      Number.isFinite(prescription.sets) &&
      Number.isFinite(last.signature.sets) &&
      last.signature.sets > prescription.sets
    ) {
      mechanisms.push('sets');
    }
    if (
      Number.isFinite(prescription.repsPerSet) &&
      Number.isFinite(last.signature.repsPerSet) &&
      last.signature.repsPerSet > prescription.repsPerSet
    ) {
      mechanisms.push('reps_per_set');
    }
    if (
      Number.isFinite(prescription.total) &&
      Number.isFinite(last.signature.total) &&
      last.signature.total > prescription.total
    ) {
      mechanisms.push('total_volume');
    }
  }

  return [
    packet({
      phenomenonId: `silent:progression:${phenomenonBase}`,
      family: APE_FACT_FAMILIES.PROGRESSION_MECHANISM,
      occurrenceId,
      window,
      beforeSignature: prescription,
      afterSignature: last.signature,
      counts: {
        eligible: eligible.length,
        episodeMaturity: last.maturity,
        episodeCount: last.count
      },
      measures: {
        mechanisms,
        independentOfDecisions: true,
        source: 'realizations_only'
      },
      limitations: ['silent_observation', 'decision_independent']
    })
  ];
}

function buildVariabilityFacts({
  ranked,
  eligible,
  occurrenceId,
  window,
  phenomenonBase,
  prescription
}) {
  if (ranked.formats.length < 2) return [];
  const dominant = ranked.dominant;
  const variants = ranked.formats.filter((f) => f.fingerprint !== dominant?.fingerprint);
  const maxVariantShare = variants.reduce((m, f) => Math.max(m, f.share), 0);
  const punctualOnly = variants.every((f) => f.count <= 1);
  const coexistence =
    dominant &&
    variants.some((f) => f.count >= 2 && f.share >= 0.25 && f.share <= 0.5);

  return [
    packet({
      phenomenonId: `silent:variability:${phenomenonBase}`,
      family: APE_FACT_FAMILIES.FORMAT_VARIABILITY,
      occurrenceId,
      window,
      beforeSignature: prescription,
      afterSignature: dominant?.signature || null,
      counts: {
        eligible: eligible.length,
        distinctFormats: ranked.formats.length,
        dominantShare: dominant ? round2(dominant.share) : 0,
        maxVariantShare: round2(maxVariantShare),
        formats: Object.fromEntries(ranked.formats.map((f) => [f.fingerprint, f.count]))
      },
      measures: {
        punctualOnly,
        coexistenceDurable: Boolean(coexistence),
        dominantFingerprint: dominant?.fingerprint || null
      },
      limitations: punctualOnly
        ? ['silent_observation', 'punctual_variants_only']
        : ['silent_observation']
    })
  ];
}

function buildPersistentBelowFacts({
  eligible,
  prescription,
  occurrenceId,
  window,
  phenomenonBase,
  ranked
}) {
  if (!prescription || !Number.isFinite(prescription.total)) return [];
  const belowRows = eligible.filter((row) => {
    if (!Number.isFinite(row.signature?.total)) return false;
    // Ne pas traiter une hausse de lest comme « below » sur le seul total reps
    const loadUp =
      loadWeight(row.load) != null &&
      loadWeight(ranked.planLoadRef) != null &&
      loadWeight(row.load) > loadWeight(ranked.planLoadRef);
    if (loadUp) return false;
    return row.signature.total < prescription.total;
  });
  const share = belowRows.length / eligible.length;
  const recent = eligible.slice(-3);
  const recentBelow = recent.filter((r) => belowRows.some((b) => b.date === r.date)).length;

  if (belowRows.length < BELOW_MIN_COUNT || share < BELOW_MIN_SHARE) return [];
  if (recentBelow === 0 && eligible.length >= 5) {
    // écarts anciens seulement — insuffisant pour « persistant »
    return [];
  }

  return [
    packet({
      phenomenonId: `silent:below:${phenomenonBase}`,
      family: APE_FACT_FAMILIES.PERSISTENT_BELOW,
      occurrenceId,
      window,
      beforeSignature: prescription,
      counts: {
        below: belowRows.length,
        eligible: eligible.length,
        share: round2(share),
        recentBelow
      },
      measures: { rule: 'share_and_recency_not_raw_count_2' },
      limitations: ['silent_observation']
    })
  ];
}

function buildSlotSpecializationFromPractice({
  workoutData,
  occurrenceId,
  groupTargets,
  window,
  phenomenonBase
}) {
  // Compare fingerprints moyens par slotId sur l'historique
  const bySlot = new Map();
  for (const t of groupTargets) {
    bySlot.set(t.slotId, []);
  }
  const rows = collectEvidenceForOccurrence({
    workoutData,
    exerciseOccurrenceId: occurrenceId,
    bodyweightKnown: true
  });
  for (const row of rows) {
    if (hardExcludeEvidence(row).excluded) continue;
    const slotId = row.slotId;
    if (!slotId || !bySlot.has(slotId)) continue;
    bySlot.get(slotId).push(structureFingerprint(row.signature) || 'unknown');
  }

  const dominantBySlot = [];
  for (const [slotId, fps] of bySlot.entries()) {
    if (fps.length < 2) continue;
    const counts = new Map();
    for (const fp of fps) counts.set(fp, (counts.get(fp) || 0) + 1);
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    dominantBySlot.push({ slotId, fingerprint: top[0], count: top[1], n: fps.length });
  }
  if (dominantBySlot.length < 2) return [];
  const distinct = new Set(dominantBySlot.map((d) => d.fingerprint));
  const plannedDistinct = new Set(groupTargets.map((t) => t.prescriptionSeries || '')).size >= 2;
  if (distinct.size < 2) return [];

  return [
    packet({
      phenomenonId: `silent:specialization:${phenomenonBase}`,
      family: APE_FACT_FAMILIES.SLOT_SPECIALIZATION,
      occurrenceId,
      window,
      counts: {
        slots: dominantBySlot.length,
        distinctPracticeFormats: distinct.size,
        plannedDistinctPrescriptions: plannedDistinct ? 1 : 0
      },
      measures: {
        bySlot: dominantBySlot,
        progressiveSpecialization: !plannedDistinct,
        plannedDifferentiation: plannedDistinct
      },
      limitations: plannedDistinct
        ? ['silent_observation', 'may_reflect_planned_difference']
        : ['silent_observation', 'practice_diverged']
    })
  ];
}

function rankFormats(eligible, prescription) {
  const map = new Map();
  let concordantCount = 0;
  for (const row of eligible) {
    const fp = structureFingerprint(row.signature) || row.signature?.kind || 'unknown';
    const concordant =
      prescription != null
        ? formatsConcordant(row.signature, row.load, prescription, row.load)
        : false;
    if (concordant) concordantCount += 1;
    if (!map.has(fp)) {
      map.set(fp, {
        fingerprint: fp,
        signature: row.signature,
        count: 0,
        concordantToPlan: concordant,
        lastDate: row.date
      });
    }
    const entry = map.get(fp);
    entry.count += 1;
    entry.lastDate = row.date;
    entry.concordantToPlan = entry.concordantToPlan || concordant;
  }
  const formats = [...map.values()]
    .map((f) => ({ ...f, share: f.count / eligible.length }))
    .sort((a, b) => b.count - a.count || String(b.lastDate).localeCompare(String(a.lastDate)));
  const recent = eligible.slice(-3);
  const recentCounts = new Map();
  for (const row of recent) {
    const fp = structureFingerprint(row.signature) || 'unknown';
    recentCounts.set(fp, (recentCounts.get(fp) || 0) + 1);
  }
  const recentDominantFingerprint =
    [...recentCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;

  return {
    formats,
    dominant: formats[0] || null,
    concordantCount,
    nonPlanCount: eligible.length - concordantCount,
    recentDominantFingerprint,
    planLoadRef: null
  };
}

function packet({
  phenomenonId,
  family,
  occurrenceId,
  window,
  beforeSignature = null,
  afterSignature = null,
  counts = {},
  measures = {},
  limitations = []
}) {
  return {
    ...buildAdaptationFactPacket({
      phenomenonId,
      family,
      occurrenceIds: occurrenceId ? [occurrenceId] : [],
      window,
      beforeSignature,
      afterSignature,
      counts,
      measures,
      limitations
    }),
    epistemic: {
      isRecommendation: false,
      isSilentObservation: true,
      isDecision: false,
      isRevision: false,
      isRealization: false
    }
  };
}

function collectIds(program) {
  const ids = new Set();
  for (const day of Object.values(program.schedule || {})) {
    for (const list of [
      day?.exercises,
      day?.salleVariants?.semaineA?.exercises,
      day?.salleVariants?.semaineB?.exercises
    ]) {
      if (!Array.isArray(list)) continue;
      for (const ex of list) {
        if (ex?.id != null) ids.add(String(ex.id));
      }
    }
  }
  return [...ids];
}

function loadWeight(load) {
  if (!load || typeof load !== 'object') return null;
  const v = load.weight ?? load.kg ?? load.addedKg ?? load.totalKg ?? load.value;
  return Number.isFinite(Number(v)) ? Number(v) : null;
}

function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}
