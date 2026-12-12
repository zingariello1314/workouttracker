/**
 * Contexte APE pour enrichir les analyses progression existantes (§13.4)
 * sans réécrire le moteur volume/résistance.
 */

import { APE_FACT_FAMILIES } from './apeAnalyticalFacts.js';
import { collectApeAnalyticalFacts } from './apeAnalyseEnrichment.js';
import { buildEvidenceRowFromStorageKey } from './apeEvidenceFromWorkout.js';
import { hardExcludeEvidence } from './apeComparability.js';

/**
 * Indexe les faits APE utiles aux trajectoires volume/résistance.
 * @returns {{ byOccurrence: Map<string, object[]>, resistanceUpWithRepsDown: boolean, facts: object[] }}
 */
export function buildApeProgressionContext(workoutData, { program = null, window = null } = {}) {
  const bundle = collectApeAnalyticalFacts(workoutData || {}, {
    program,
    window,
    includeSilent: true
  });
  const facts = bundle.facts || [];
  const byOccurrence = new Map();
  let resistanceUpWithRepsDown = false;

  for (const fact of facts) {
    for (const occ of fact.occurrenceIds || []) {
      const key = String(occ);
      if (!byOccurrence.has(key)) byOccurrence.set(key, []);
      byOccurrence.get(key).push(fact);
    }
    const mechs = fact.measures?.mechanisms || fact.measures?.strategies || [];
    const list = Array.isArray(mechs) ? mechs : [];
    if (
      fact.family === APE_FACT_FAMILIES.PROGRESSION_MECHANISM ||
      fact.family === APE_FACT_FAMILIES.PROGRESSION_STRATEGIES
    ) {
      if (
        list.some((m) => m === 'resistance' || m?.dimension === 'resistance') &&
        (fact.counts?.reps != null || list.some((m) => m === 'reps' || m?.dimension === 'reps'))
      ) {
        // combinaison possible — le consommateur décide
      }
      if (list.some((m) => m === 'resistance' || m?.dimension === 'resistance')) {
        resistanceUpWithRepsDown = resistanceUpWithRepsDown || Boolean(fact.measures?.loadUpRepsDown);
      }
    }
  }

  return {
    byOccurrence,
    resistanceUpWithRepsDown,
    facts,
    families: bundle.families,
    stepsByOccurrence: buildStepsByOccurrence(workoutData)
  };
}

function exerciseIdOfKey(key) {
  const m = String(key).match(/^\d{4}-\d{2}-\d{2}_(.+)$/);
  return m ? m[1].replace(/_semaineA$|_semaineB$/, '') : null;
}

/** Séances confirmées par exercice : date, slot, total reps, charge — base du contexte localisé. */
function buildStepsByOccurrence(workoutData) {
  const out = new Map();
  for (const key of Object.keys(workoutData?.checkedExercises || {})) {
    if (!workoutData.checkedExercises[key]) continue;
    const id = exerciseIdOfKey(key);
    if (!id) continue;
    const row = buildEvidenceRowFromStorageKey(workoutData, key, { bodyweightKnown: true });
    if (!row || hardExcludeEvidence(row).excluded) continue;
    const w = row.load?.weight ?? row.load?.kg ?? row.load?.addedKg ?? row.load?.totalKg ?? row.load?.value;
    if (!out.has(id)) out.set(id, []);
    out.get(id).push({
      storageKey: key,
      date: row.date,
      slotId: row.slotId || null,
      total: Number.isFinite(row.signature?.total) ? row.signature.total : null,
      weight: Number.isFinite(Number(w)) ? Number(w) : null
    });
  }
  for (const list of out.values()) {
    list.sort((a, b) => a.date.localeCompare(b.date) || a.storageKey.localeCompare(b.storageKey));
  }
  return out;
}

/**
 * Explication locale (exercice + créneau + horizon prev→curr de l'insight) :
 * hausse de charge ET baisse de reps entre ces deux séances précisément.
 */
export function explainLocalResistanceStep(insight, apeContext) {
  const none = { resistanceUpRepsDown: false, reason: 'no_local_step' };
  if (!insight || !apeContext?.stepsByOccurrence) return none;
  const id = insight.exerciseId != null ? String(insight.exerciseId) : null;
  const steps = id ? apeContext.stepsByOccurrence.get(id) || [] : [];
  const prev = steps.find(
    (s) => s.storageKey === insight.prevStorageKey || (!insight.prevStorageKey && s.date === insight.prevDate)
  );
  const curr = steps.find(
    (s) => s.storageKey === insight.currStorageKey || (!insight.currStorageKey && s.date === insight.currDate)
  );
  if (!prev || !curr) return none;
  if (prev.slotId && curr.slotId && prev.slotId !== curr.slotId) {
    return { resistanceUpRepsDown: false, reason: 'different_slots' };
  }
  if (prev.weight == null || curr.weight == null || prev.total == null || curr.total == null) {
    return { resistanceUpRepsDown: false, reason: 'load_or_reps_unknown' };
  }
  const up = curr.weight > prev.weight && curr.total < prev.total;
  return {
    resistanceUpRepsDown: up,
    reason: up ? 'local_resistance_up_reps_down' : 'no_local_resistance_increase',
    prev,
    curr
  };
}

/**
 * Variante tendance (récap) : sur l'horizon des horizon dernières séances de CET exercice,
 * la charge moyenne récente est supérieure à l'ancienne alors que les reps baissent.
 */
export function explainTrendResistanceContext(exerciseId, apeContext, horizon = 6) {
  const steps = (apeContext?.stepsByOccurrence?.get(String(exerciseId)) || []).slice(-horizon);
  const known = steps.filter((s) => s.weight != null && s.total != null);
  if (known.length < 4) return { resistanceUpRepsDown: false, reason: 'insufficient_load_history' };
  const mid = Math.floor(known.length / 2);
  const avg = (arr, k) => arr.reduce((s, x) => s + x[k], 0) / arr.length;
  const early = known.slice(0, mid);
  const recent = known.slice(mid);
  const up = avg(recent, 'weight') > avg(early, 'weight') && avg(recent, 'total') < avg(early, 'total');
  return { resistanceUpRepsDown: up, reason: up ? 'local_trend_resistance_up_reps_down' : 'no_local_resistance_increase' };
}

/**
 * Si APE documente une hausse de résistance, une baisse de reps n’est pas une régression.
 */
export function shouldSuppressRepRegression(insight, apeContext) {
  if (!insight || insight.progressionType !== 'regression') return false;
  if (!apeContext) return false;
  // Localisé : seule la hausse de charge entre les deux séances comparées explique la baisse de reps.
  // Une hausse de résistance ancienne/ailleurs ne masque pas une vraie régression.
  return explainLocalResistanceStep(insight, apeContext).resistanceUpRepsDown;
}

/**
 * Annotates progression insights with APE context (mutates shallow copy).
 */
export function enrichProgressionInsightsWithApe(insights, apeContext) {
  if (!Array.isArray(insights) || !apeContext) return insights || [];
  return insights
    .filter((ins) => !shouldSuppressRepRegression(ins, apeContext))
    .map((ins) => {
      const occ = ins.exerciseId != null ? String(ins.exerciseId) : null;
      const related = occ ? apeContext.byOccurrence.get(occ) || [] : [];
      if (!related.length) return ins;
      return {
        ...ins,
        apeContext: {
          families: [...new Set(related.map((f) => f.family))],
          phenomenonIds: related.map((f) => f.phenomenonId).slice(0, 4)
        }
      };
    });
}
