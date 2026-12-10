/**
 * Cartographie exhaustive exposition catalogue AF2.
 * Usage: node diagnostics/mafe-af2/generate-catalog-exposure-map.mjs
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SESSION_FEEDBACK_QUESTIONS,
  RAPID_QUESTION_IDS,
  getQuestion
} from '../../src/utils/sessionFeedbackCatalog.js';
import { QUESTION_MAFE_META } from '../../src/utils/sessionFeedbackMafeMeta.js';
import {
  AF2_THRESHOLDS,
  UI_OWNED_PAIN_QUESTION_IDS,
  TRIGGER_KIND_CONTRACT
} from '../../src/utils/sessionFeedbackSelectionConfig.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const NEED_TO_QUESTION = {
  technique_limiter_cause: 'technique_limiter',
  technique_degradation: 'technique_sacrificed',
  technique_maintained_to_end: 'technique_maintained',
  technically_hard_exercises: 'execution_hard_exercises',
  effort_demand_reason: 'effort_demand_reason',
  low_energy_reason: 'low_energy_reason',
  dissatisfaction_reason: 'dissatisfaction_reason',
  main_satisfaction: 'main_satisfaction',
  main_regret: 'main_regret',
  concentration_maintained: 'concentration_maintained',
  pain_intensity: 'pain_intensity',
  pain_effect_on_session: 'pain_effect',
  partial_session_status: 'session_partial_status',
  adaptation_reason: 'adaptation_reason',
  intent_blocker: 'intent_blocker'
};

const AF2_AUTO = new Set(Object.values(NEED_TO_QUESTION));
const RAPID = new Set(RAPID_QUESTION_IDS);
const PAIN_UI = new Set(UI_OWNED_PAIN_QUESTION_IDS);
const LONGITUDINAL = new Set([
  'pain_unusual',
  'pain_followup_evolution',
  'prochain_objectif'
]);

const DEPENDENT_EXTRA = new Set(['intent_attained', 'equipment_changed_note']);

function classify(q) {
  const meta = QUESTION_MAFE_META[q.id] || {};
  const enabled = q.enabled !== false;
  const labels = [];
  if (!enabled) labels.push('disabled');
  if (RAPID.has(q.id)) labels.push('rapid_core');
  if (PAIN_UI.has(q.id) || DEPENDENT_EXTRA.has(q.id)) labels.push('answer_dependent');
  if (AF2_AUTO.has(q.id) && enabled) labels.push('af2_auto_selectable');
  if (PAIN_UI.has(q.id) && AF2_AUTO.has(q.id)) labels.push('af2_traced_ui_owned_budget_exempt');
  if (
    enabled &&
    (LONGITUDINAL.has(q.id) ||
      meta.activationLot === 'AF4' ||
      String(meta.activationLot || '').includes('AF4'))
  ) {
    labels.push('longitudinal_reserved');
  }
  if (
    enabled &&
    !RAPID.has(q.id) &&
    !AF2_AUTO.has(q.id) &&
    !PAIN_UI.has(q.id) &&
    !DEPENDENT_EXTRA.has(q.id) &&
    !labels.includes('longitudinal_reserved') &&
    (q.exposure === 'detailed' ||
      q.tier === 'detailed' ||
      meta.exposure === 'detailed' ||
      q.tier === 'complementary')
  ) {
    labels.push('voluntary_complementary');
  }
  if (enabled && q.tier === 'conditional' && !AF2_AUTO.has(q.id)) {
    labels.push('conditional_not_auto_wired');
  }
  if (enabled && labels.length === 0) labels.push('not_auto_selectable');
  return labels;
}

const exclusionJustifications = {
  disabled:
    'Stubs AF1/AF4 — dépendances ou sémantique non prises en charge ; pas d’activation automatique.',
  voluntary_complementary:
    'Accessibles via « Ajouter des détails » ; coût réponse élevé si forcées en conditionnel.',
  longitudinal_reserved: 'Suivis multi-séances (AF4+) — hors AF2.',
  conditional_not_auto_wired:
    'primary_limiter proche de technique_limiter / effort_demand ; non câblé pour éviter doublon sémantique.',
  not_auto_selectable: 'Contexte ambiant (musique, météo) — faible valeur pour l’intelligence d’exécution.',
  answer_dependent: 'Éligibles seulement après une réponse mère (douleur, intention, matériel).',
  af2_traced_ui_owned_budget_exempt:
    'Déjà exposées dans le bloc douleur rapide ; tracées AF2 sans consommer le budget conditionnel.'
};

const realGaps = [
  {
    id: 'difficulty_moment',
    gap: 'Moment d’apparition d’une difficulté — pas dans NEED_TO_QUESTION',
    impact: 'Cause technique peut être demandée sans le timing',
    action: 'Candidat AF2+/AF3 si besoin timing confirmé ; disponible en complémentaire'
  },
  {
    id: 'premature_fatigue',
    gap: 'Fatigue prématurée — pas auto-sélectionnée',
    impact: 'Nuance timing vs cause',
    action: 'Groupe fatigue_timing préparé ; déclencheur non câblé volontairement'
  },
  {
    id: 'primary_limiter',
    gap: 'Conditionnel historique non branché AF2',
    impact: 'Faible — technique_limiter / effort_demand couvrent l’essentiel',
    action: 'Conserver hors auto pour éviter redondance limiter_cluster'
  },
  {
    id: 'energy_high_personal_low',
    gap: 'Pas de besoin dédié',
    impact: 'Faible — hors main_regret expérience',
    action: 'Documenté ; pas de question forcée'
  }
];

const all = Object.values(SESSION_FEEDBACK_QUESTIONS);
const rows = all.map((q) => {
  const meta = QUESTION_MAFE_META[q.id] || {};
  return {
    id: q.id,
    enabled: q.enabled !== false,
    family: q.family || meta.family || null,
    exposure: q.exposure || meta.exposure || null,
    tier: q.tier || null,
    activationLot: meta.activationLot || null,
    labels: classify(q),
    semanticNeeds: meta.semanticNeeds || q.semanticNeeds || []
  };
});

const byLabel = {};
for (const r of rows) {
  for (const lab of r.labels) {
    (byLabel[lab] ||= []).push(r.id);
  }
}

const out = {
  generatedAt: new Date().toISOString(),
  revision: 'AF2-validation-2026-12-10',
  totals: {
    catalog: all.length,
    enabled: all.filter((q) => q.enabled !== false).length,
    disabled: all.filter((q) => q.enabled === false).length,
    rapid: RAPID.size,
    af2AutoOrTraced: AF2_AUTO.size
  },
  thresholds: AF2_THRESHOLDS,
  triggerKindContract: TRIGGER_KIND_CONTRACT,
  needToQuestion: NEED_TO_QUESTION,
  uiOwnedPain: [...PAIN_UI],
  byLabel: Object.fromEntries(
    Object.entries(byLabel).map(([k, ids]) => [k, { count: ids.length, ids: ids.sort() }])
  ),
  exclusionJustifications,
  realContextualGaps: realGaps,
  questions: rows.sort((a, b) => a.id.localeCompare(b.id))
};

writeFileSync(join(__dirname, 'catalog-exposure-map.json'), JSON.stringify(out, null, 2), 'utf8');
console.log(JSON.stringify({ path: 'catalog-exposure-map.json', totals: out.totals }, null, 2));
