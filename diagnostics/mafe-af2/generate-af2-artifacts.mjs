/**
 * Génère traces + pack qual AF2 (scénarios synthétiques).
 * Usage: node diagnostics/mafe-af2/generate-af2-artifacts.mjs
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ANSWER_STATES, makeAnswer } from '../../src/utils/sessionFeedbackCatalog.js';
import { selectFeedbackQuestions } from '../../src/utils/sessionFeedbackSelection.js';
import { AF2_THRESHOLDS, DECISION_REASONS, REDUNDANCY_GROUPS } from '../../src/utils/sessionFeedbackSelectionConfig.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const answered = (v) => makeAnswer(ANSWER_STATES.ANSWERED, v);

const partialSport = {
  isPartialVsPlan: true,
  plannedExerciseCount: 5,
  recordedExerciseCount: 2,
  missingPlannedIds: ['c', 'd', 'e'],
  reliability: { plan: 'known', volume: 'measured', duration: 'unknown' }
};

const scenarios = [
  {
    id: 'A1_ordinary_satisfied',
    group: 'A',
    labelFr: 'Séance ordinaire satisfaisante — aucun besoin',
    input: {
      answers: {
        experience: answered(7),
        execution_quality: answered(7),
        effort: answered(6),
        energy_before: answered(6),
        pain_presence: answered('no'),
        personal_rating: answered(7)
      }
    }
  },
  {
    id: 'B1_low_execution_unknown_cause',
    group: 'B',
    labelFr: 'Exécution faible, cause inconnue',
    input: { answers: { execution_quality: answered(3) } }
  },
  {
    id: 'B2_low_execution_known_cause',
    group: 'B',
    labelFr: 'Exécution faible, cause déjà connue',
    input: {
      answers: {
        execution_quality: answered(3),
        technique_limiter: answered('coordination')
      }
    }
  },
  {
    id: 'B3_low_execution_high_effort',
    group: 'B',
    labelFr: 'Exécution faible + effort élevé',
    input: {
      answers: { execution_quality: answered(3), effort: answered(9) },
      budget: 3
    }
  },
  {
    id: 'B5_high_execution_high_effort',
    group: 'B',
    labelFr: 'Exécution élevée + effort élevé',
    input: {
      answers: { execution_quality: answered(9), effort: answered(9) },
      budget: 2
    }
  },
  {
    id: 'B6_localized_exercise_difficulty',
    group: 'B',
    labelFr: 'Difficulté localisée sur un exercice',
    input: {
      answers: {},
      allowedExerciseIds: ['a', 'b'],
      exerciseAssessments: {
        schemaVersion: 1,
        items: {
          a: { exerciseId: 'a', dimensions: { execution_quality: answered(3) } },
          b: { exerciseId: 'b', dimensions: { execution_quality: answered(9) } }
        }
      }
    }
  },
  {
    id: 'C1_low_energy_high_personal',
    group: 'C',
    labelFr: 'Énergie faible + note personnelle élevée',
    input: {
      answers: { energy_before: answered(2), personal_rating: answered(9) }
    }
  },
  {
    id: 'C3_low_experience_high_personal',
    group: 'C',
    labelFr: 'Expérience faible + note personnelle élevée',
    input: {
      answers: { experience: answered(2), personal_rating: answered(9) }
    }
  },
  {
    id: 'C4_high_experience_low_personal',
    group: 'C',
    labelFr: 'Expérience élevée + note personnelle faible',
    input: {
      answers: { experience: answered(9), personal_rating: answered(3) }
    }
  },
  {
    id: 'C6_low_concentration_low_execution',
    group: 'C',
    labelFr: 'Concentration faible + exécution faible',
    input: {
      answers: {
        concentration_quality: answered(3),
        execution_quality: answered(3)
      },
      budget: 3
    }
  },
  {
    id: 'D1_pain_absent',
    group: 'D',
    labelFr: 'Douleur absente',
    input: { answers: { pain_presence: answered('no') } }
  },
  {
    id: 'D3_pain_yes_no_detail',
    group: 'D',
    labelFr: 'Douleur déclarée sans précision',
    input: { answers: { pain_presence: answered('yes') } }
  },
  {
    id: 'D5_pain_cancelled',
    group: 'D',
    labelFr: 'Douleur déclarée puis annulée (patch inapplicable)',
    input: {
      answers: {
        pain_presence: answered('no'),
        pain_intensity: answered(5),
        pain_region: answered('shoulder')
      }
    }
  },
  {
    id: 'D6_voluntary_adaptation',
    group: 'D',
    labelFr: 'Adaptation volontaire',
    input: { answers: { session_partial_status: answered('adapted') } }
  },
  {
    id: 'E_partial_vs_plan',
    group: 'E',
    labelFr: 'Séance partielle vs plan connu',
    input: { sportContext: partialSport, answers: {} }
  },
  {
    id: 'E_budget_pressure',
    group: 'E',
    labelFr: 'Pression budget — plusieurs besoins, cap 1',
    input: {
      sportContext: partialSport,
      answers: {
        effort: answered(9),
        energy_before: answered(2),
        experience: answered(2),
        execution_quality: answered(3)
      },
      budget: 1
    }
  },
  {
    id: 'Q1_held_back_positive',
    group: 'QUAL',
    labelFr: 'Séance positive sans signal — ne rien demander',
    input: {
      answers: {
        experience: answered(8),
        execution_quality: answered(8),
        effort: answered(7),
        energy_before: answered(7),
        pain_presence: answered('no'),
        personal_rating: answered(8)
      }
    },
    externalEval: true
  },
  {
    id: 'Q2_mixed_signals',
    group: 'QUAL',
    labelFr: 'Signaux mixtes exécution/effort/énergie',
    input: {
      answers: {
        execution_quality: answered(4),
        effort: answered(8),
        energy_before: answered(3),
        experience: answered(5),
        personal_rating: answered(6)
      },
      budget: 2
    },
    externalEval: true
  },
  {
    id: 'Q3_pain_and_adaptation_independent',
    group: 'QUAL',
    labelFr: 'Douleur + adaptation — ne pas lier automatiquement',
    input: {
      answers: {
        pain_presence: answered('yes'),
        session_partial_status: answered('adapted')
      },
      budget: 2
    },
    externalEval: true
  },
  {
    id: 'Q4_intent_missed',
    group: 'QUAL',
    labelFr: 'Objectif non atteint',
    input: {
      answers: {
        session_intent: answered('force'),
        intent_attained: answered('no')
      }
    },
    externalEval: true
  },
  {
    id: 'V_pain_budget_no_steal',
    group: 'VALIDATION',
    labelFr: 'Douleur + effort + exécution — douleur hors budget',
    input: {
      answers: {
        pain_presence: answered('yes'),
        effort: answered(9),
        execution_quality: answered(3)
      },
      budget: 2
    }
  },
  {
    id: 'V_tech_complementary',
    group: 'VALIDATION',
    labelFr: 'Cause technique + exercice localisé (complémentarité)',
    input: {
      answers: { execution_quality: answered(3) },
      allowedExerciseIds: ['a', 'b'],
      exerciseAssessments: {
        schemaVersion: 1,
        items: {
          a: { exerciseId: 'a', dimensions: { execution_quality: answered(3) } },
          b: { exerciseId: 'b', dimensions: { execution_quality: answered(9) } }
        }
      },
      budget: 3
    }
  }
];

function summarize(result) {
  return {
    selected: result.selected.map((s) => ({
      id: s.id,
      decision: s.decision,
      relevance: s.relevance,
      trigger: s.trigger,
      justificationFr: s.justificationFr,
      evidence: s.evidence,
      limits: s.limits,
      family: s.family
    })),
    uiOwnedSelected: (result.uiOwnedSelected || []).map((s) => ({
      id: s.id,
      decision: s.decision,
      budgetExempt: true
    })),
    selectedBeforePublish: (result.selectedBeforePublish || []).map((s) => s.id),
    rejected: result.rejected.map((s) => ({
      id: s.id,
      decision: s.decision,
      relevance: s.relevance,
      exclusions: s.exclusions
    })),
    ineligible: result.ineligible.map((s) => ({
      id: s.id,
      decision: s.decision,
      details: s.eligibility?.details
    })),
    covered: result.covered.map((s) => ({ id: s.id, decision: s.decision })),
    needs: result.needs,
    coverageTags: result.coverageTags,
    budget: result.budget,
    inapplicablePatch: result.inapplicablePatch,
    exerciseHints: result.exerciseHints
  };
}

const traces = {
  generatedAt: new Date().toISOString(),
  lot: 'AF2',
  revision: 'AF2-validation-2026-12-10',
  thresholds: AF2_THRESHOLDS,
  decisionReasons: DECISION_REASONS,
  redundancyGroups: REDUNDANCY_GROUPS,
  scenarios: scenarios.map((s) => {
    const result = selectFeedbackQuestions(s.input);
    return {
      id: s.id,
      group: s.group,
      labelFr: s.labelFr,
      inputSummary: {
        answerKeys: Object.keys(s.input.answers || {}),
        budget: s.input.budget ?? AF2_THRESHOLDS.BUDGET_DEFAULT,
        hasSport: Boolean(s.input.sportContext),
        hasAssessments: Boolean(s.input.exerciseAssessments)
      },
      result: summarize(result),
      fullTrace: result.traces
    };
  })
};

const rulesMatrix = {
  generatedAt: traces.generatedAt,
  pipeline: [
    'normalize_context',
    'eligibility',
    'semantic_needs',
    'candidates',
    'coverage',
    'relevance',
    'redundancy',
    'budget',
    'stability',
    'publish',
    'explain_trace'
  ],
  needToQuestion: {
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
  },
  thresholds: AF2_THRESHOLDS,
  af3HooksPrepared: {
    resolvePreference: 'allow|soft_reduce|hard_block',
    relevanceAdjust: 'number delta',
    presentationMemory: 'null in AF2'
  },
  knownGaps: [
    'Énergie élevée + note perso faible : pas de besoin dédié (hors main_regret expérience)',
    'Concentration faible + exécution élevée : pas de déclencheur (évite relation abusive)',
    'Douleur UI rapide dédiée : filtrée du bandeau « Questions contextuelles » pour éviter doublon'
  ]
};

mkdirSync(join(__dirname, 'chatgpt-pack'), { recursive: true });
writeFileSync(join(__dirname, 'selection-traces.json'), JSON.stringify(traces, null, 2), 'utf8');
writeFileSync(join(__dirname, 'rules-matrix.json'), JSON.stringify(rulesMatrix, null, 2), 'utf8');

const externalPack = {
  title: 'MAFE AF2 — pack évaluation qualitative externe',
  instructionFr:
    'Juger pertinence, redondance, précision, charge, capacité à ne rien demander, exploitation multi-dimensions, absence de conclusions abusives. Ne pas se fier aux verdicts techniques.',
  scenarios: scenarios
    .filter((s) => s.externalEval || s.group === 'QUAL' || ['A1_ordinary_satisfied', 'B3_low_execution_high_effort', 'C1_low_energy_high_personal', 'D3_pain_yes_no_detail'].includes(s.id))
    .map((s) => {
      const result = selectFeedbackQuestions(s.input);
      return {
        id: s.id,
        contexte: s.labelFr,
        reponses: Object.fromEntries(
          Object.entries(s.input.answers || {}).map(([k, cell]) => [k, cell.value])
        ),
        questionsProposees: result.selected.map((q) => ({
          id: q.id,
          justification: q.justificationFr,
          limites: q.limits
        })),
        questionsEcartees: result.rejected.map((q) => ({
          id: q.id,
          raison: q.decision
        })),
        // Champs vides pour l’évaluateur externe
        jugementPertinence: null,
        jugementRedondance: null,
        jugementCharge: null,
        notesLibres: null
      };
    })
};

writeFileSync(
  join(__dirname, 'chatgpt-pack', 'external-eval-pack.json'),
  JSON.stringify(externalPack, null, 2),
  'utf8'
);

writeFileSync(
  join(__dirname, 'chatgpt-pack', 'README.md'),
  `# Pack évaluation qualitative AF2

Fichier principal : \`external-eval-pack.json\`

Pour chaque scénario, renseigner :
- jugementPertinence
- jugementRedondance
- jugementCharge
- notesLibres

Ne pas utiliser les champs techniques comme verdict final.
`,
  'utf8'
);

console.log(
  JSON.stringify(
    {
      scenarios: traces.scenarios.length,
      external: externalPack.scenarios.length,
      out: __dirname
    },
    null,
    2
  )
);
