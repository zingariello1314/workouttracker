/**
 * AnalyticalHypothesisPlanner — chantier Mission 3 / post-P8 recalcul.
 * Non livré : contrat de feuille de route uniquement.
 * Aucune hypothèse non vérifiée ne doit être publiée.
 */

export const HYPOTHESIS_PLANNER_STATUS = 'vertical_v1_ready';

export const HYPOTHESIS_PLANNER_ROADMAP = Object.freeze({
  schema: 'momentum.analyticalHypothesisPlanner.roadmap.v1',
  status: HYPOTHESIS_PLANNER_STATUS,
  name: 'AnalyticalHypothesisPlanner',
  mission: 'Mission 3 — exploration analytique avancée',
  implementation: 'src/utils/sport/p8AnalyticalHypothesisPlanner.js',
  blockedUntil: [],
  noteClosure:
    'Recalcul dynamique P8 décidé séparément. Mission 3 ≠ clôture P8 recalcul.',
  sourcesCanoniques: [
    'phénomènes P6 (discoveries + phenomenonId)',
    'implications P7 (sportKnowledgeRules)',
    'faits partagés / populations',
    'catalogue de détecteurs',
    'empreintes et fenêtres P8'
  ],
  phenomenesDeclencheursExemples: [
    'fréquence générale en baisse',
    'volume moyen par séance en hausse',
    'répartition musculaire modifiée',
    'programme historiquement réorganisé'
  ],
  registreQuestions: {
    candidates: [],
    verified: [],
    rejected: [],
    note: 'Vide jusqu’au premier parcours vertical du planner'
  },
  methodesVerification: [
    'retour aux faits (métriques / fenêtres)',
    'contrôles ComparisonPolicyRegistry',
    'abstention si couverture insuffisante'
  ],
  politiqueAntiOpportunisme: [
    'jamais publier une hypothèse non vérifiée',
    'bornes de calcul (pas de plafond d’admission des découvertes)',
    'pas de LLM externe obligatoire',
    'pas d’API payante'
  ],
  bornesCalcul: {
    maxExploratoryQuestionsPerPass: 5,
    deferToIncrementalRevision: true,
    note: 'Les révisions P8 invalident les questions dont les faits sources ont changé'
  },
  dependancesP8: [
    'sportEventJournal (knownAt)',
    'resolveP8RecapInvalidation',
    'decideProductPublication'
  ],
  premierParcoursVertical: {
    id: 'ahp-v1-organization-shift',
    titre: 'Transformation commune de l’organisation des entraînements',
    entree: '≥2 phénomènes co-occurrents (fréquence↓ + volume/séance↑ + répartition)',
    sortie: 'question vérifiée ou rejetée avec preuves — jamais carte spéculative',
    statut: 'vertical_v1_ready',
    api: [
      'formulateOrganizationShiftQuestion',
      'verifyOrganizationShiftHypothesis',
      'runOrganizationShiftVertical'
    ]
  }
});

export function getHypothesisPlannerRoadmap() {
  return { ...HYPOTHESIS_PLANNER_ROADMAP };
}
