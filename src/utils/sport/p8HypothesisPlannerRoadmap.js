/**
 * AnalyticalHypothesisPlanner — chantier Mission 3 / post-P8 recalcul.
 * Non livré : contrat de feuille de route uniquement.
 * Aucune hypothèse non vérifiée ne doit être publiée.
 */

export const HYPOTHESIS_PLANNER_STATUS = 'pipeline_generalized';

export const HYPOTHESIS_PLANNER_ROADMAP = Object.freeze({
  schema: 'momentum.analyticalHypothesisPlanner.roadmap.v1',
  status: HYPOTHESIS_PLANNER_STATUS,
  name: 'AnalyticalHypothesisPlanner',
  mission: 'Mission 3 — exploration analytique avancée',
  implementation: 'src/utils/sport/p8AnalyticalHypothesisPlanner.js',
  pipelineHook: 'buildPeriodDiscoveryBundle → runAhpDiscoveryPass → pool P6',
  comparisonPolicies: 'comparisonPolicy.js (qualifyAhpOrganizationSignals)',
  blockedUntil: [],
  noteClosure:
    'Passe 2 : composition de questions depuis phénomènes + familles format/reprise + verdict analytique/éditorial.',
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
    candidates: ['ahp-v1-organization-shift:q1', 'ahp-v1-organization-shift:q2-stable-redistribution'],
    verified: 'via runAhpDiscoveryPass.investigations[].testResult',
    rejected: 'mêmes investigations (faits insuffisants / redondance / indétermination)',
    note: 'Registre attaché à bundle.ahp.investigations à chaque passe découverte'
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
    statut: 'pipeline_generalized',
    api: [
      'formulateOrganizationShiftQuestion',
      'formulateStableTotalRedistributionQuestion',
      'formulateFormatRedistributionQuestion',
      'formulateInterruptionResumeQuestion',
      'composeCandidateQuestions',
      'verifyOrganizationShiftHypothesis',
      'runOrganizationShiftVertical',
      'runAhpDiscoveryPass',
      'extractOrganizationShiftSignals',
      'splitAnalyticalAndEditorial'
    ]
  }
});

export function getHypothesisPlannerRoadmap() {
  return { ...HYPOTHESIS_PLANNER_ROADMAP };
}
