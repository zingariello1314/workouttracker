/**
 * P7 — Nutrition : parcours prudent ou abstention documentée.
 * Ne déduit jamais carence / déficit énergétique de l’absence de saisie.
 */

import { summarizeNutritionPlanChecks } from './recapCrossCoachAggregate';
import { CLAIM_TYPE } from './analyticalClaim';
import { getSportingKnowledgeRule, isRuleCurrentlyValid } from './sportingKnowledgeRules';

const P7_SCHEMA = 'momentum.p7Actionability.v1';

function ruleRef(id) {
  const rule = getSportingKnowledgeRule(id);
  if (!rule || !isRuleCurrentlyValid(rule)) return null;
  return {
    id: rule.id,
    version: rule.version,
    status: rule.status,
    statement: rule.statement,
    conditions: rule.conditions,
    limitations: rule.limitations
  };
}

/**
 * Inspecte les sources nutritionnelles réellement présentes sur le snapshot Analyses.
 */
export function inspectNutritionCoverage(snapshot, window) {
  const checks = summarizeNutritionPlanChecks(snapshot, {
    startYmd: window?.start,
    endYmd: window?.end
  });
  const hasPlanTree =
    snapshot?.nutritionPlanChecks && typeof snapshot.nutritionPlanChecks === 'object';
  const hasQuantities =
    snapshot?.nutritionLogs ||
    snapshot?.nutritionEntries ||
    snapshot?.dailyNutrition;
  const quantityKeys = hasQuantities && typeof hasQuantities === 'object'
    ? Object.keys(hasQuantities).length
    : 0;

  return {
    planChecksPresent: Boolean(hasPlanTree),
    daysWithAnyPlanCheck: checks.daysWithAnyPlanCheck || 0,
    checkedLeafTotal: checks.checkedLeafTotal || 0,
    quantityEntries: quantityKeys,
    hasQuantifiedIntakes: quantityKeys > 0,
    window: window || null
  };
}

/**
 * Implication nutritionnelle P7 — abstention par défaut si pas de quantités fiables.
 */
export function buildP7NutritionImplication({
  snapshot = null,
  window = null,
  userObjective = null
} = {}) {
  const coverage = inspectNutritionCoverage(snapshot, window);
  const rule = ruleRef('sk.nutrition_coverage_abstention');

  if (!coverage.planChecksPresent && !coverage.hasQuantifiedIntakes) {
    return {
      schema: P7_SCHEMA,
      claimType: CLAIM_TYPE.SPORTING_IMPLICATION,
      abstained: true,
      abstainReason: 'nutrition_sources_absent',
      abstainClass: 'aucune_donnee',
      implication: null,
      advice: null,
      coverage,
      sportKnowledgeRefs: rule ? [rule] : [],
      limits: [
        'Aucune saisie nutritionnelle exploitable sur la fenêtre.',
        'Absence de saisie ≠ carence, déficit énergétique ou apport protéique insuffisant.',
        ...(rule?.limitations || [])
      ],
      layer: 'p7',
      visible: false
    };
  }

  if (!coverage.hasQuantifiedIntakes) {
    // Seulement des coches de plan : on peut parler d’adhésion au plan, pas de macronutriments
    if (coverage.daysWithAnyPlanCheck >= 3) {
      return {
        schema: P7_SCHEMA,
        claimType: CLAIM_TYPE.SPORTING_IMPLICATION,
        abstained: false,
        abstainReason: null,
        abstainClass: null,
        implication: {
          code: 'nutrition_plan_check_adherence_only',
          text: `Sur la fenêtre, ${coverage.daysWithAnyPlanCheck} jour(s) comportent au moins une coche de plan nutritionnel (${coverage.checkedLeafTotal} élément(s)). Cela documente un suivi de plan, pas des apports quantifiés. Aucune conclusion sur protéines, calories ou carences n’est possible à partir de ces seules coches.`
        },
        advice: userObjective
          ? {
              type: 'nutrition',
              code: 'quantify_if_objective_needs_intake',
              text: 'Si tu veux relier la nutrition à ton objectif Analyses, des saisies quantifiées (dates + quantités) seraient nécessaires — les coches seules ne suffisent pas.',
              conditions: ['objectif_analyses_connu', 'pas_de_quantites']
            }
          : null,
        coverage,
        sportKnowledgeRefs: rule ? [rule] : [],
        limits: [
          'Coches de plan ≠ apports mesurés.',
          'Pas de carence inventée.',
          ...(rule?.limitations || [])
        ],
        layer: 'p7',
        visible: true
      };
    }
    return {
      schema: P7_SCHEMA,
      claimType: CLAIM_TYPE.SPORTING_IMPLICATION,
      abstained: true,
      abstainReason: 'nutrition_checks_insufficient',
      abstainClass: 'observation_insuffisante',
      implication: null,
      advice: null,
      coverage,
      sportKnowledgeRefs: rule ? [rule] : [],
      limits: [
        'Coches trop rares pour une implication utile.',
        'Pas de quantités nutritionnelles rattachables.',
        ...(rule?.limitations || [])
      ],
      layer: 'p7',
      visible: false
    };
  }

  // Quantités présentes mais moteur d’implication macronutriments non calibré ici → abstention précise
  return {
    schema: P7_SCHEMA,
    claimType: CLAIM_TYPE.SPORTING_IMPLICATION,
    abstained: true,
    abstainReason: 'nutrition_quantities_unparsed_for_p7',
    abstainClass: 'donnees_partielles',
    implication: null,
    advice: null,
    coverage,
    sportKnowledgeRefs: rule ? [rule] : [],
    limits: [
      `${coverage.quantityEntries} entrée(s) quantitatives détectées, mais P7 n’applique pas encore de règle macronutriments calibrée.`,
      'Pas de carence ni de déficit énergétique affirmés.',
      ...(rule?.limitations || [])
    ],
    layer: 'p7',
    visible: false
  };
}
