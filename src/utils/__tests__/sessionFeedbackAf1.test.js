import { describe, expect, it } from 'vitest';
import {
  ANSWER_STATES,
  CATALOG_ANSWER_KEYS,
  RAPID_QUESTION_IDS,
  SESSION_FEEDBACK_QUESTIONS,
  getQuestion,
  listQuestions,
  makeAnswer
} from '../sessionFeedbackCatalog.js';
import { QUESTION_MAFE_META } from '../sessionFeedbackMafeMeta.js';
import {
  normalizeCatalogAnswers,
  validateQuestionAnswer,
  hasSignificantCatalogAnswers
} from '../sessionFeedbackValidate.js';
import {
  catalogAnswersFromStored,
  commitCatalogFeedback,
  mapCatalogAnswersToHistorical,
  reconcileSessionFeedbackEntry
} from '../sessionFeedbackSchema.js';
import { computeSessionFeedbackWeightedScore10 as weightedFromUtils } from '../sessionFeedbackUtils.js';
import {
  EXERCISE_ASSESSMENT_ACTIVE_DIMS,
  EXERCISE_ASSESSMENT_FUTURE_DIMS,
  commitExerciseAssessments,
  emptyExerciseAssessmentItem,
  exerciseAssessmentsFromStored,
  hasSignificantExerciseAssessments,
  normalizeExerciseAssessmentsDraft,
  PRESENTATION_COUNTING_RULES_AF3
} from '../sessionFeedbackExerciseAssessments.js';

const cell = (state, value = null) => makeAnswer(state, value);
const NOW = '2026-12-09T21:00:00.000Z';

describe('AF1 catalogue', () => {
  it('garantit l’unicité des identifiants', () => {
    const ids = Object.keys(SESSION_FEEDBACK_QUESTIONS);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual([...CATALOG_ANSWER_KEYS]);
  });

  it('expose le parcours rapide AF1 sans rendre les notes obligatoires', () => {
    expect(RAPID_QUESTION_IDS).toEqual([
      'experience',
      'execution_quality',
      'effort',
      'energy_before',
      'pain_presence',
      'personal_rating'
    ]);
    for (const id of RAPID_QUESTION_IDS) {
      expect(getQuestion(id)?.enabled).toBe(true);
    }
  });

  it('ajoute exécution, note personnelle et concentration indépendantes', () => {
    expect(getQuestion('execution_quality').type).toBe('scale');
    expect(getQuestion('personal_rating').notMeasures).toContain('experience_alias');
    expect(getQuestion('concentration_quality').exposure).toBe('detailed');
    expect(getQuestion('experience').id).toBe('experience');
  });

  it('distingue questions actives et futures', () => {
    expect(getQuestion('prior_fatigue_type').enabled).toBe(false);
    expect(getQuestion('session_obstacles').enabled).toBe(false);
    expect(listQuestions({ enabledOnly: true }).every((q) => q.enabled !== false)).toBe(true);
  });

  it('attache des métadonnées MAFE sans doublon sémantique expérience/note perso', () => {
    expect(QUESTION_MAFE_META.experience.semanticNeeds).toContain('session_experience');
    expect(QUESTION_MAFE_META.personal_rating.semanticNeeds).toContain('personal_session_rating');
    expect(QUESTION_MAFE_META.pain_presence.negativeAnswerPolicy).toBe('always_informative');
    expect(QUESTION_MAFE_META.equipment_changed.negativeAnswerPolicy).toBe('spacing_candidate');
  });
});

describe('AF1 autoévaluation', () => {
  it('accepte 1–10 et refuse les invalides ; aucune valeur par défaut', () => {
    for (const id of ['execution_quality', 'personal_rating', 'concentration_quality']) {
      expect(validateQuestionAnswer(id, null).state).toBe(ANSWER_STATES.NOT_ANSWERED);
      expect(validateQuestionAnswer(id, cell('answered', 7)).value).toBe(7);
      expect(validateQuestionAnswer(id, cell('answered', 0)).ok).toBe(false);
      expect(validateQuestionAnswer(id, cell('answered', 11)).ok).toBe(false);
    }
    expect(validateQuestionAnswer('effort', cell('answered', 0)).value).toBe(0);
  });

  it('conserve l’indépendance des dimensions dans un même patch', () => {
    const { answers } = normalizeCatalogAnswers({
      experience: cell('answered', 4),
      execution_quality: cell('answered', 9),
      effort: cell('answered', 9),
      energy_before: cell('answered', 3),
      personal_rating: cell('answered', 8)
    });
    expect(answers.experience.value).toBe(4);
    expect(answers.execution_quality.value).toBe(9);
    expect(answers.effort.value).toBe(9);
    expect(answers.energy_before.value).toBe(3);
    expect(answers.personal_rating.value).toBe(8);
  });

  it('ne crée pas de miroir historique pour les nouvelles notes', () => {
    const { root, answers } = mapCatalogAnswersToHistorical({
      execution_quality: cell('answered', 8),
      personal_rating: cell('answered', 7),
      experience: cell('answered', 5)
    });
    expect(root.ressenti).toBe(5);
    expect(root.execution_quality).toBeUndefined();
    expect(root.personal_rating).toBeUndefined();
    expect(answers.execution_quality.value).toBe(8);
    expect(answers.personal_rating.value).toBe(7);
  });
});

describe('AF1 sémantique', () => {
  it('représente aucun / unknown / declined / not_answered / not_applicable', () => {
    expect(validateQuestionAnswer('main_regret', cell('answered', 'none')).ok).toBe(true);
    expect(validateQuestionAnswer('fed_enough', cell('answered', 'unknown')).ok).toBe(true);
    expect(validateQuestionAnswer('pain_presence', cell('declined')).state).toBe('declined');
    expect(validateQuestionAnswer('execution_quality', cell('not_answered')).value).toBe(null);
    expect(validateQuestionAnswer('technique_limiter', cell('not_applicable')).state).toBe(
      'not_applicable'
    );
  });

  it('applique l’exclusivité Aucun sur multi_enum', () => {
    const r = validateQuestionAnswer(
      'technical_aspects',
      cell('answered', ['amplitude', 'none'])
    );
    expect(r.ok).toBe(true);
    expect(r.value).toEqual(['amplitude']);
    const onlyNone = validateQuestionAnswer('technical_aspects', cell('answered', ['none']));
    expect(onlyNone.value).toEqual(['none']);
  });

  it('accepte des ids d’exercices de séance dans multi_enum dynamique', () => {
    const r = validateQuestionAnswer(
      'execution_hard_exercises',
      cell('answered', ['ex_pull', 'none']),
      { allowedExerciseIds: ['ex_pull', 'ex_dip'] }
    );
    expect(r.value).toEqual(['ex_pull']);
  });
});

describe('AF1 persistance catalogue', () => {
  it('sauve, rouvre, modifie et efface les nouvelles notes', () => {
    const first = commitCatalogFeedback(
      null,
      {
        experience: cell('answered', 6),
        execution_quality: cell('answered', 8),
        personal_rating: cell('answered', 9)
      },
      { date: '2026-12-09', now: NOW }
    );
    expect(first.ok).toBe(true);
    expect(first.stored.answers.execution_quality.value).toBe(8);
    expect(first.stored.answers.personal_rating.value).toBe(9);

    const restored = catalogAnswersFromStored(first.stored);
    expect(restored.execution_quality.value).toBe(8);

    const cleared = commitCatalogFeedback(
      first.stored,
      { personal_rating: cell('not_answered') },
      { date: '2026-12-09', now: '2026-12-09T22:00:00.000Z' }
    );
    expect(cleared.ok).toBe(true);
    expect(cleared.stored.answers.personal_rating.state).toBe('not_answered');
    expect(cleared.stored.answers.execution_quality.value).toBe(8);
  });

  it('préserve un feedback ancien sans inventer les nouvelles dimensions', () => {
    const legacy = {
      date: '2026-01-01',
      ressenti: 7,
      difficulte: 6,
      completionState: 'recorded',
      answers: {
        experience: cell('answered', 7),
        effort: cell('answered', 6)
      }
    };
    const restored = catalogAnswersFromStored(legacy);
    expect(restored.experience.value).toBe(7);
    expect(restored.execution_quality?.state || ANSWER_STATES.NOT_ANSWERED).toBe(
      ANSWER_STATES.NOT_ANSWERED
    );
    expect(restored.personal_rating?.state || ANSWER_STATES.NOT_ANSWERED).toBe(
      ANSWER_STATES.NOT_ANSWERED
    );
  });

  it('réconcilie sans perdre exerciseAssessments', () => {
    const local = {
      date: '2026-12-09',
      updatedAt: '2026-12-09T10:00:00.000Z',
      answers: { experience: cell('answered', 5) },
      exerciseAssessments: {
        schemaVersion: 1,
        items: {
          ex1: {
            exerciseId: 'ex1',
            dimensions: { execution_quality: cell('answered', 7) }
          }
        }
      }
    };
    const remote = {
      date: '2026-12-09',
      updatedAt: '2026-12-09T09:00:00.000Z',
      answers: { effort: cell('answered', 4) }
    };
    const merged = reconcileSessionFeedbackEntry(local, remote);
    expect(merged.exerciseAssessments.items.ex1.dimensions.execution_quality.value).toBe(7);
  });
});

describe('AF1 évaluations individuelles', () => {
  it('normalise une évaluation partielle par exerciseId stable', () => {
    const draft = {
      items: {
        pullups: {
          exerciseId: 'pullups',
          displayNameSnapshot: 'Tractions',
          dimensions: {
            execution_quality: cell('answered', 6),
            technical_difficulty: cell('answered', 'amplitude'),
            limiter: cell('answered', 'grip'),
            comment: cell('answered', 'Fin de série difficile')
          }
        }
      }
    };
    const norm = normalizeExerciseAssessmentsDraft(draft, {
      allowedExerciseIds: ['pullups', 'dips']
    });
    expect(norm.errors).toEqual([]);
    expect(norm.items.pullups.dimensions.execution_quality.value).toBe(6);
    expect(hasSignificantExerciseAssessments(norm)).toBe(true);
  });

  it('refuse un exercice hors séance et ignore les non évalués', () => {
    const norm = normalizeExerciseAssessmentsDraft(
      {
        items: {
          ghost: {
            exerciseId: 'ghost',
            dimensions: { execution_quality: cell('answered', 5) }
          }
        }
      },
      { allowedExerciseIds: ['pullups'] }
    );
    expect(norm.items.ghost).toBeUndefined();
    expect(norm.errors[0].error).toBe('exercise_not_in_session');
  });

  it('ne collisionne pas avec exercisePerceivedRatings (contrat séparé)', () => {
    expect(EXERCISE_ASSESSMENT_ACTIVE_DIMS).toContain('execution_quality');
    expect(EXERCISE_ASSESSMENT_FUTURE_DIMS).toContain('muscle_feel');
    const stored = commitExerciseAssessments(
      null,
      {
        items: {
          a: {
            ...emptyExerciseAssessmentItem('a'),
            dimensions: {
              ...emptyExerciseAssessmentItem('a').dimensions,
              execution_quality: cell('answered', 9)
            }
          }
        }
      },
      { now: NOW, context: { allowedExerciseIds: ['a'] } }
    );
    expect(stored.stored.items.a.provenance).toBe('session_feedback_af1');
    const roundtrip = exerciseAssessmentsFromStored({
      exerciseAssessments: stored.stored
    });
    expect(roundtrip.items.a.dimensions.execution_quality.value).toBe(9);
  });

  it('documente les règles de présentation AF3 sans télémétrie', () => {
    expect(PRESENTATION_COUNTING_RULES_AF3.presentationEventRequires).toBe('exposed');
    expect(PRESENTATION_COUNTING_RULES_AF3.reactRerenderDoesNotCreateEvent).toBe(true);
  });
});

describe('AF1 non-régression score legacy / XP', () => {
  it('n’étend pas le score pondéré legacy aux nouvelles notes', () => {
    const fb = {
      completionState: 'recorded',
      ressenti: 8,
      difficulte: 7,
      answers: {
        experience: cell('answered', 8),
        effort: cell('answered', 7),
        execution_quality: cell('answered', 2),
        personal_rating: cell('answered', 10)
      }
    };
    const score = weightedFromUtils(fb);
    const withoutNew = weightedFromUtils({
      completionState: 'recorded',
      ressenti: 8,
      difficulte: 7
    });
    expect(score).toBe(withoutNew);
  });

  it('ne mappe pas personal_rating vers ressenti', () => {
    const { root } = mapCatalogAnswersToHistorical({
      personal_rating: cell('answered', 10)
    });
    expect(root.ressenti).toBeUndefined();
  });
});

describe('AF1 significativité', () => {
  it('reconnaît une réponse AF1 seule comme significative', () => {
    expect(
      hasSignificantCatalogAnswers({
        execution_quality: cell('answered', 7)
      })
    ).toBe(true);
    expect(
      hasSignificantCatalogAnswers({
        personal_rating: cell('answered', 5)
      })
    ).toBe(true);
  });
});
