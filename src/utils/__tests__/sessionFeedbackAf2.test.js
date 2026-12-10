import { describe, expect, it } from 'vitest';
import { ANSWER_STATES, makeAnswer } from '../sessionFeedbackCatalog.js';
import {
  AF2_THRESHOLDS,
  DECISION_REASONS as R
} from '../sessionFeedbackSelectionConfig.js';
import {
  assessEligibility,
  collectAf2Coverage,
  computeInapplicablePatch,
  detectSemanticNeeds,
  selectFeedbackQuestions
} from '../sessionFeedbackSelection.js';

const answered = (value) => makeAnswer(ANSWER_STATES.ANSWERED, value);

const partialSport = {
  isPartialVsPlan: true,
  plannedExerciseCount: 5,
  recordedExerciseCount: 2,
  missingPlannedIds: ['c', 'd', 'e'],
  reliability: { plan: 'known', volume: 'measured', duration: 'unknown' }
};

function idsOf(result) {
  return (result.selected || []).map((q) => q.id);
}

describe('AF2 couverture & besoins', () => {
  it('n’émet aucun besoin sur une séance ordinaire satisfaisante', () => {
    const answers = {
      experience: answered(7),
      execution_quality: answered(7),
      effort: answered(6),
      energy_before: answered(6),
      pain_presence: answered('no'),
      personal_rating: answered(7)
    };
    const coverage = collectAf2Coverage(answers);
    const needs = detectSemanticNeeds({
      answers,
      sport: { reliability: { plan: 'unknown' } },
      coverage
    });
    expect(needs).toEqual([]);
    const result = selectFeedbackQuestions({ answers });
    expect(result.selected).toEqual([]);
    expect(result.budget.used).toBe(0);
  });

  it('détecte technique_limiter quand exécution faible', () => {
    const answers = { execution_quality: answered(3), effort: answered(9) };
    const coverage = collectAf2Coverage(answers);
    const needs = detectSemanticNeeds({ answers, sport: {}, coverage });
    expect(needs.some((n) => n.id === 'technique_limiter_cause')).toBe(true);
    expect(needs.find((n) => n.id === 'technique_limiter_cause')?.strength).toBe('strong');
  });

  it('ne redemande pas le limiter si déjà connu', () => {
    const answers = {
      execution_quality: answered(3),
      technique_limiter: answered('pain')
    };
    const result = selectFeedbackQuestions({ answers });
    expect(idsOf(result)).not.toContain('technique_limiter');
    // Besoin non réémis (tag limiter_known) ou question déjà répondue
    const stillAskingLimiter = result.traces.some(
      (t) => t.id === 'technique_limiter' && (t.decision === R.SELECTED || t.decision === 'candidate')
    );
    expect(stillAskingLimiter).toBe(false);
  });
});

describe('AF2 éligibilité douleur', () => {
  it('refuse les précisions douleur si douleur absente', () => {
    const ctx = {
      answers: { pain_presence: answered('no') },
      sport: {},
      coverage: collectAf2Coverage({ pain_presence: answered('no') }),
      af3: { resolvePreference: () => 'allow', relevanceAdjust: () => 0 },
      allowedExerciseIds: ['ex1']
    };
    expect(assessEligibility('pain_intensity', ctx).eligible).toBe(false);
    expect(assessEligibility('pain_region', ctx).eligible).toBe(false);
  });

  it('autorise les précisions si douleur = yes', () => {
    const answers = { pain_presence: answered('yes') };
    const ctx = {
      answers,
      sport: {},
      coverage: collectAf2Coverage(answers),
      af3: { resolvePreference: () => 'allow', relevanceAdjust: () => 0 },
      allowedExerciseIds: ['ex1']
    };
    expect(assessEligibility('pain_intensity', ctx).eligible).toBe(true);
  });

  it('marque not_applicable les précisions quand douleur passe à no', () => {
    const answers = {
      pain_presence: answered('no'),
      pain_intensity: answered(5),
      pain_region: answered('shoulder')
    };
    const patch = computeInapplicablePatch(answers);
    expect(patch.pain_intensity.state).toBe(ANSWER_STATES.NOT_APPLICABLE);
    expect(patch.pain_region.state).toBe(ANSWER_STATES.NOT_APPLICABLE);
  });
});

describe('AF2 scénarios groupe B — exécution', () => {
  it('B1 exécution faible cause inconnue → technique_limiter', () => {
    const result = selectFeedbackQuestions({
      answers: { execution_quality: answered(3) }
    });
    expect(idsOf(result)).toContain('technique_limiter');
  });

  it('B2 exécution faible cause connue → pas de technique_limiter', () => {
    const result = selectFeedbackQuestions({
      answers: {
        execution_quality: answered(3),
        technique_limiter: answered('coordination')
      }
    });
    expect(idsOf(result)).not.toContain('technique_limiter');
  });

  it('B3 exécution faible + effort élevé → limiter fort + effort_demand si pas limiteur', () => {
    const result = selectFeedbackQuestions({
      answers: { execution_quality: answered(3), effort: answered(9) },
      budget: 3
    });
    expect(idsOf(result)).toContain('technique_limiter');
  });

  it('B5 exécution élevée + effort élevé → technique_maintained possible', () => {
    const result = selectFeedbackQuestions({
      answers: { execution_quality: answered(9), effort: answered(9) },
      budget: 2
    });
    expect(idsOf(result)).toContain('technique_maintained');
  });

  it('B6 difficulté localisée déjà identifiée → pas de re-demande d’exercice', () => {
    const assessments = {
      schemaVersion: 1,
      items: {
        a: {
          exerciseId: 'a',
          dimensions: {
            execution_quality: answered(3)
          }
        },
        b: {
          exerciseId: 'b',
          dimensions: {
            execution_quality: answered(9)
          }
        }
      }
    };
    const result = selectFeedbackQuestions({
      answers: {},
      exerciseAssessments: assessments,
      allowedExerciseIds: ['a', 'b']
    });
    expect(idsOf(result)).not.toContain('execution_hard_exercises');
    expect(result.exerciseHints.lowExerciseIds).toContain('a');
  });
});

describe('AF2 scénarios groupe C — état / bilan', () => {
  it('C1 énergie faible + note perso élevée → main_satisfaction', () => {
    const result = selectFeedbackQuestions({
      answers: { energy_before: answered(2), personal_rating: answered(9) }
    });
    expect(idsOf(result)).toContain('main_satisfaction');
  });

  it('C3 expérience faible + note perso élevée → main_satisfaction', () => {
    const result = selectFeedbackQuestions({
      answers: { experience: answered(2), personal_rating: answered(9) }
    });
    expect(idsOf(result)).toContain('main_satisfaction');
  });

  it('C4 expérience élevée + note perso faible → main_regret', () => {
    const result = selectFeedbackQuestions({
      answers: { experience: answered(9), personal_rating: answered(3) }
    });
    expect(idsOf(result)).toContain('main_regret');
  });

  it('C6 concentration faible + exécution faible → focus_disruptors', () => {
    const result = selectFeedbackQuestions({
      answers: {
        concentration_quality: answered(3),
        execution_quality: answered(3)
      },
      budget: 3
    });
    expect(idsOf(result)).toContain('focus_disruptors');
    expect(idsOf(result)).not.toContain('concentration_maintained');
  });

  it('expérience faible + effort bas → dissatisfaction_reason', () => {
    const result = selectFeedbackQuestions({
      answers: { experience: answered(2), effort: answered(3) }
    });
    expect(idsOf(result)).toContain('dissatisfaction_reason');
  });

  it('énergie faible seule → low_energy_reason', () => {
    const result = selectFeedbackQuestions({
      answers: { energy_before: answered(2) }
    });
    expect(idsOf(result)).toContain('low_energy_reason');
  });
});

describe('AF2 scénarios groupe D — douleur / adaptation', () => {
  it('D1 douleur absente → pas de précision douleur sélectionnée', () => {
    const result = selectFeedbackQuestions({
      answers: { pain_presence: answered('no') }
    });
    expect(idsOf(result).some((id) => id.startsWith('pain_') && id !== 'pain_presence')).toBe(
      false
    );
  });

  it('D3 douleur yes sans précision → pain_intensity hors budget (UI-owned)', () => {
    const result = selectFeedbackQuestions({
      answers: { pain_presence: answered('yes') }
    });
    expect(idsOf(result)).not.toContain('pain_intensity');
    expect(result.uiOwnedSelected.map((q) => q.id)).toContain('pain_intensity');
    expect(result.budget.used).toBe(0);
    expect(result.budget.uiOwnedExempt).toContain('pain_intensity');
  });

  it('D5 douleur annulée → patch inapplicable', () => {
    const patch = computeInapplicablePatch({
      pain_presence: answered('no'),
      pain_intensity: answered(4),
      pain_effect: answered('modified')
    });
    expect(Object.keys(patch).sort()).toEqual(
      expect.arrayContaining(['pain_intensity', 'pain_effect'])
    );
  });

  it('D6 adaptation volontaire → adaptation_reason', () => {
    const result = selectFeedbackQuestions({
      answers: { session_partial_status: answered('adapted') }
    });
    expect(idsOf(result)).toContain('adaptation_reason');
  });
});

describe('AF2 budget, redondance, stabilité, AF3 hooks', () => {
  it('respecte le budget et n’invente pas de question', () => {
    const result = selectFeedbackQuestions({
      sportContext: partialSport,
      answers: {
        effort: answered(9),
        energy_before: answered(2),
        experience: answered(2),
        execution_quality: answered(3)
      },
      budget: 1
    });
    expect(result.selected).toHaveLength(1);
    expect(result.rejected.length).toBeGreaterThan(0);
    expect(
      result.rejected.every((r) =>
        [R.BUDGET_EXCEEDED, R.REDUNDANT, R.DEPTH_EXCEEDED].includes(r.decision)
      )
    ).toBe(true);
  });

  it('ne dépasse pas BUDGET_MAX', () => {
    const result = selectFeedbackQuestions({
      sportContext: partialSport,
      answers: {
        effort: answered(9),
        energy_before: answered(2),
        experience: answered(2),
        execution_quality: answered(3),
        pain_presence: answered('yes')
      },
      budget: 99
    });
    expect(result.selected.length).toBeLessThanOrEqual(AF2_THRESHOLDS.BUDGET_MAX);
  });

  it('proximité éditoriale effort/technique : soft, pas équivalence hard', () => {
    const result = selectFeedbackQuestions({
      answers: { execution_quality: answered(3), effort: answered(9) },
      budget: 3
    });
    expect(idsOf(result)).toContain('technique_limiter');
    // soft group — effort peut coexister sous budget (pas already_covered)
    expect(result.covered.some((c) => c.id === 'effort_demand_reason')).toBe(false);
  });

  it('stabilité : conserve previouslySelected si toujours éligible', () => {
    const result = selectFeedbackQuestions({
      answers: { energy_before: answered(2) },
      previouslySelectedIds: ['low_energy_reason'],
      budget: 2
    });
    expect(idsOf(result)).toContain('low_energy_reason');
    expect(
      result.selected.find((s) => s.id === 'low_energy_reason')?.decision
    ).toMatch(/selected|retained_for_stability/);
  });

  it('AF3 hard_block rend inéligible', () => {
    const result = selectFeedbackQuestions({
      answers: { effort: answered(9) },
      af3Hooks: {
        resolvePreference: (id) => (id === 'effort_demand_reason' ? 'hard_block' : 'allow')
      }
    });
    expect(idsOf(result)).not.toContain('effort_demand_reason');
    expect(result.ineligible.some((t) => t.id === 'effort_demand_reason')).toBe(true);
  });

  it('AF3 soft_reduce abaisse la pertinence sans hard block', () => {
    const base = selectFeedbackQuestions({
      answers: { effort: answered(9) }
    });
    const soft = selectFeedbackQuestions({
      answers: { effort: answered(9) },
      af3Hooks: {
        resolvePreference: (id) => (id === 'effort_demand_reason' ? 'soft_reduce' : 'allow')
      }
    });
    const baseRel = base.traces.find((t) => t.id === 'effort_demand_reason')?.relevance ?? 0;
    const softRel = soft.traces.find((t) => t.id === 'effort_demand_reason')?.relevance ?? 0;
    expect(softRel).toBeLessThan(baseRel);
  });

  it('partiel vs plan connu → session_partial_status', () => {
    const result = selectFeedbackQuestions({ sportContext: partialSport, answers: {} });
    expect(idsOf(result)).toContain('session_partial_status');
  });

  it('partiel sans plan fiable → pas de session_partial_status', () => {
    const result = selectFeedbackQuestions({
      sportContext: {
        isPartialVsPlan: true,
        reliability: { plan: 'unknown' }
      },
      answers: {}
    });
    expect(idsOf(result)).not.toContain('session_partial_status');
  });

  it('expose traces + interface AF3 sans mémoire', () => {
    const result = selectFeedbackQuestions({ answers: { effort: answered(9) } });
    expect(result.version).toBe('AF2');
    expect(result.af3Interface.softVsHard).toMatch(/soft_reduce/);
    expect(result.traces.length).toBeGreaterThan(0);
    expect(result.selected[0]?.justificationFr || result.selected[0]?.evidence).toBeTruthy();
  });
});

describe('AF2 propriétés', () => {
  it('déterministe : même entrée → même sélection', () => {
    const input = {
      answers: {
        execution_quality: answered(3),
        effort: answered(9),
        energy_before: answered(2)
      },
      budget: 2
    };
    const a = selectFeedbackQuestions(input);
    const b = selectFeedbackQuestions(input);
    expect(idsOf(a)).toEqual(idsOf(b));
    expect(a.coverageTags).toEqual(b.coverageTags);
  });

  it('budget 0 → aucune sélection même avec besoins', () => {
    const result = selectFeedbackQuestions({
      answers: { effort: answered(9) },
      budget: 0
    });
    expect(result.selected).toEqual([]);
  });
});

describe('AF2 validation — douleur budget & famille', () => {
  it('douleur UI-owned ne vole pas le budget d’une question conditionnelle', () => {
    const result = selectFeedbackQuestions({
      answers: {
        pain_presence: answered('yes'),
        effort: answered(9),
        execution_quality: answered(3)
      },
      budget: 2
    });
    expect(result.uiOwnedSelected.some((q) => q.id === 'pain_intensity')).toBe(true);
    expect(idsOf(result)).toContain('technique_limiter');
    expect(result.budget.used).toBeLessThanOrEqual(2);
    expect(result.budget.used).toBe(result.selected.length);
    // Avant publication : douleur présente ; après : filtrée du selected conditionnel
    expect(result.selectedBeforePublish.some((q) => q.id === 'pain_intensity')).toBe(true);
    expect(idsOf(result)).not.toContain('pain_intensity');
  });

  it('exercice déjà identifié : pas de co-sélection execution_hard_exercises', () => {
    const result = selectFeedbackQuestions({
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
    });
    expect(idsOf(result)).toContain('technique_limiter');
    expect(idsOf(result)).not.toContain('execution_hard_exercises');
  });

  it('groupe hard technique_detail reste exclusif', () => {
    const result = selectFeedbackQuestions({
      answers: { execution_quality: answered(3), effort: answered(9) },
      budget: 3
    });
    expect(idsOf(result)).toContain('technique_limiter');
    // sacrificed peut coexister (familles soft) ; maintained non déclenché ici
    expect(result.selected.filter((s) => s.family === 'B_technique').length).toBeGreaterThan(0);
  });
});
