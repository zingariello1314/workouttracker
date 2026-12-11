/**
 * Contexte APE pour enrichir les analyses progression existantes (§13.4)
 * sans réécrire le moteur volume/résistance.
 */

import { APE_FACT_FAMILIES } from './apeAnalyticalFacts.js';
import { collectApeAnalyticalFacts } from './apeAnalyseEnrichment.js';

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

  return { byOccurrence, resistanceUpWithRepsDown, facts, families: bundle.families };
}

/**
 * Si APE documente une hausse de résistance, une baisse de reps n’est pas une régression.
 */
export function shouldSuppressRepRegression(insight, apeContext) {
  if (!insight || insight.progressionType !== 'regression') return false;
  if (!apeContext) return false;
  const occ = insight.exerciseId != null ? String(insight.exerciseId) : null;
  const related = occ ? apeContext.byOccurrence.get(occ) || [] : apeContext.facts || [];
  for (const fact of related) {
    const strategies = fact.measures?.strategies || [];
    const mechanisms = fact.measures?.mechanisms || [];
    const hasResistance = [...strategies, ...mechanisms].some(
      (m) => m === 'resistance' || m?.dimension === 'resistance'
    );
    if (hasResistance) return true;
    if (fact.measures?.loadUpRepsDown === true) return true;
  }
  if (apeContext.resistanceUpWithRepsDown) return true;
  return false;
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
