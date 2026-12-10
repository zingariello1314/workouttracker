import { describe, expect, it } from 'vitest';
import { ANSWER_STATES, makeAnswer } from '../sessionFeedbackCatalog.js';
import { selectFeedbackQuestions } from '../sessionFeedbackSelection.js';
import {
  ADAPTIVE_STATES,
  MEMORY_EVENT_TYPES,
  PREFERENCE_KINDS,
  UTILITY_VOTES,
  appendMemoryEvent,
  emptySessionFeedbackMemory,
  makeMemoryEventId,
  mergeSessionFeedbackMemory,
  setQuestionPreference
} from '../sessionFeedbackMemory.js';
import {
  annotatePersonalization,
  buildAf3HooksFromMemory
} from '../sessionFeedbackPersonalization.js';

const answered = (v) => makeAnswer(ANSWER_STATES.ANSWERED, v);
const ids = (r) => (r.selected || []).map((q) => q.id);

function memWith(events = [], preferences = {}) {
  let m = emptySessionFeedbackMemory();
  for (const e of events) {
    m = appendMemoryEvent(m, e).memory;
  }
  for (const [qid, pref] of Object.entries(preferences)) {
    m = setQuestionPreference(m, qid, pref).memory;
  }
  return m;
}

describe('AF2 prérequis sémantiques (porte AF3)', () => {
  it('B2: technique_limiter connu ≠ couverture de technique_sacrificed', () => {
    const r = selectFeedbackQuestions({
      answers: {
        execution_quality: answered(3),
        technique_limiter: answered('coordination')
      },
      budget: 2
    });
    expect(r.covered.some((c) => c.id === 'technique_sacrificed')).toBe(false);
    expect(ids(r)).toContain('technique_sacrificed');
  });

  it('effort_demand n’est pas équivalent à technique_limiter', () => {
    const r = selectFeedbackQuestions({
      answers: {
        execution_quality: answered(3),
        effort: answered(9),
        technique_limiter: answered('pain')
      },
      budget: 3
    });
    // Peut être soft-pénalisé mais pas already_covered / hard redundant d’équivalence
    expect(r.covered.some((c) => c.id === 'effort_demand_reason')).toBe(false);
    const effortTrace = r.traces.find((t) => t.id === 'effort_demand_reason');
    expect(effortTrace?.coverageStatus).not.toBe('complete');
  });

  it('B6: exercices déjà identifiés → pas de re-identification', () => {
    const r = selectFeedbackQuestions({
      answers: {},
      allowedExerciseIds: ['a', 'b'],
      exerciseAssessments: {
        schemaVersion: 1,
        items: {
          a: { exerciseId: 'a', dimensions: { execution_quality: answered(3) } },
          b: { exerciseId: 'b', dimensions: { execution_quality: answered(9) } }
        }
      },
      budget: 2
    });
    expect(ids(r)).not.toContain('execution_hard_exercises');
    expect(r.exerciseHints.lowExerciseIds).toContain('a');
  });

  it('C6: concentration déjà basse → focus_disruptors, pas maintained', () => {
    const r = selectFeedbackQuestions({
      answers: {
        concentration_quality: answered(3),
        execution_quality: answered(3)
      },
      budget: 3
    });
    expect(ids(r)).toContain('focus_disruptors');
    expect(ids(r)).not.toContain('concentration_maintained');
  });
});

describe('AF3 mémoire — scénarios A–H (synthétiques)', () => {
  it('A: sans mémoire = décisions AF2', () => {
    const base = selectFeedbackQuestions({ answers: { effort: answered(9) } });
    const withEmpty = selectFeedbackQuestions({
      answers: { effort: answered(9) },
      af3Hooks: buildAf3HooksFromMemory(emptySessionFeedbackMemory())
    });
    expect(ids(withEmpty)).toEqual(ids(base));
  });

  it('B: réponses none répétées → espacement (soft)', () => {
    const events = [];
    for (let i = 0; i < 4; i++) {
      events.push({
        id: makeMemoryEventId({
          type: MEMORY_EVENT_TYPES.EXPOSED,
          questionId: 'equipment_changed',
          sessionDate: `2099-01-0${i + 1}`,
          opportunityKey: 'e'
        }),
        type: MEMORY_EVENT_TYPES.EXPOSED,
        questionId: 'equipment_changed',
        sessionDate: `2099-01-0${i + 1}`,
        at: `2099-01-0${i + 1}T12:00:00.000Z`
      });
      events.push({
        id: makeMemoryEventId({
          type: MEMORY_EVENT_TYPES.ANSWERED,
          questionId: 'equipment_changed',
          sessionDate: `2099-01-0${i + 1}`,
          opportunityKey: 'a'
        }),
        type: MEMORY_EVENT_TYPES.ANSWERED,
        questionId: 'equipment_changed',
        sessionDate: `2099-01-0${i + 1}`,
        at: `2099-01-0${i + 1}T12:05:00.000Z`,
        payload: { semantic: 'negative_none', value: 'no' }
      });
    }
    const mem = memWith(events);
    expect(mem.projections.equipment_changed.adaptiveState).toBe(ADAPTIVE_STATES.SPACED);
  });

  it('C: absences douleur ne dormissent pas la dimension douleur', () => {
    const hooks = buildAf3HooksFromMemory(
      memWith(
        Array.from({ length: 5 }).flatMap((_, i) => [
          {
            id: `pain-exp-${i}`,
            type: MEMORY_EVENT_TYPES.ANSWERED,
            questionId: 'pain_presence',
            at: `2099-02-0${i + 1}T10:00:00.000Z`,
            payload: { semantic: 'negative_none', value: 'no' }
          }
        ])
      )
    );
    const adj = hooks.relevanceAdjust('pain_presence', {});
    expect(adj).toBeGreaterThanOrEqual(-4);
  });

  it('D/G: votes inutiles → dormant ; désactivation explicite = hard_block', () => {
    let mem = emptySessionFeedbackMemory();
    for (let i = 0; i < 2; i++) {
      mem = appendMemoryEvent(mem, {
        id: `u-${i}`,
        type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
        questionId: 'low_energy_reason',
        at: `2099-03-0${i + 1}T10:00:00.000Z`,
        payload: { vote: UTILITY_VOTES.USELESS_IN_CONTEXT }
      }).memory;
    }
    expect(mem.projections.low_energy_reason.adaptiveState).toBe(ADAPTIVE_STATES.DORMANT);

    mem = setQuestionPreference(mem, 'low_energy_reason', {
      kind: PREFERENCE_KINDS.AUTO_DISABLE
    }).memory;
    const hooks = buildAf3HooksFromMemory(mem);
    expect(hooks.resolvePreference('low_energy_reason')).toBe('hard_block');

    const blocked = selectFeedbackQuestions({
      answers: { energy_before: answered(2) },
      af3Hooks: hooks
    });
    expect(ids(blocked)).not.toContain('low_energy_reason');
  });

  it('E: utile + trop répétitive coexistent', () => {
    let mem = emptySessionFeedbackMemory();
    mem = appendMemoryEvent(mem, {
      id: 'vu',
      type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
      questionId: 'effort_demand_reason',
      at: '2099-04-01T10:00:00.000Z',
      payload: { vote: UTILITY_VOTES.USEFUL }
    }).memory;
    mem = appendMemoryEvent(mem, {
      id: 'vr',
      type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
      questionId: 'effort_demand_reason',
      at: '2099-04-02T10:00:00.000Z',
      payload: { vote: UTILITY_VOTES.TOO_REPETITIVE }
    }).memory;
    expect(mem.projections.effort_demand_reason.votesUseful).toBe(1);
    expect(mem.projections.effort_demand_reason.votesRepetitive).toBe(1);
    // Un seul vote « répétitif » n’impose pas encore le sommeil — les deux signaux coexistent
    expect(mem.projections.effort_demand_reason.adaptiveState).toBe(ADAPTIVE_STATES.ACTIVE);
    mem = appendMemoryEvent(mem, {
      id: 'vr2',
      type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
      questionId: 'effort_demand_reason',
      at: '2099-04-03T10:00:00.000Z',
      payload: { vote: UTILITY_VOTES.TOO_REPETITIVE }
    }).memory;
    expect(mem.projections.effort_demand_reason.votesUseful).toBe(1);
    expect(mem.projections.effort_demand_reason.adaptiveState).toBe(ADAPTIVE_STATES.SPACED);
  });

  it('F: réactivation contextuelle après sommeil', () => {
    let mem = emptySessionFeedbackMemory();
    for (let i = 0; i < 2; i++) {
      mem = appendMemoryEvent(mem, {
        id: `du-${i}`,
        type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
        questionId: 'focus_disruptors',
        at: `2099-05-0${i + 1}T10:00:00.000Z`,
        payload: { vote: UTILITY_VOTES.USELESS_IN_CONTEXT }
      }).memory;
    }
    expect(mem.projections.focus_disruptors.adaptiveState).toBe(ADAPTIVE_STATES.DORMANT);
    const hooks = buildAf3HooksFromMemory(mem, { now: '2099-06-01T10:00:00.000Z' });
    const delta = hooks.relevanceAdjust('focus_disruptors', {
      answers: {
        execution_quality: answered(3),
        energy_before: answered(8),
        effort: answered(5)
      }
    });
    // Signal de réactivation → pénalité sommeil compensée
    expect(delta).toBeGreaterThan(-28);
  });

  it('H: une seule observation ne produit pas de préférence forte', () => {
    const mem = memWith([
      {
        id: 'one',
        type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
        questionId: 'main_satisfaction',
        at: '2099-07-01T10:00:00.000Z',
        payload: { vote: UTILITY_VOTES.USELESS_IN_CONTEXT }
      }
    ]);
    const hooks = buildAf3HooksFromMemory(mem);
    const adj = hooks.relevanceAdjust('main_satisfaction', {});
    expect(Math.abs(adj)).toBeLessThanOrEqual(12);
  });

  it('L: idempotence des events', () => {
    const evt = {
      id: 'same-id',
      type: MEMORY_EVENT_TYPES.EXPOSED,
      questionId: 'effort_demand_reason',
      at: '2099-08-01T10:00:00.000Z'
    };
    let m = emptySessionFeedbackMemory();
    m = appendMemoryEvent(m, evt).memory;
    const second = appendMemoryEvent(m, evt);
    expect(second.deduped).toBe(true);
    expect(second.memory.events).toHaveLength(1);
  });

  it('fusion mémoire locale/remote sans doublon', () => {
    const a = memWith([
      {
        id: 'e1',
        type: MEMORY_EVENT_TYPES.EXPOSED,
        questionId: 'x',
        at: '2099-09-01T10:00:00.000Z'
      }
    ]);
    const b = memWith([
      {
        id: 'e1',
        type: MEMORY_EVENT_TYPES.EXPOSED,
        questionId: 'x',
        at: '2099-09-01T10:00:00.000Z'
      },
      {
        id: 'e2',
        type: MEMORY_EVENT_TYPES.EXPOSED,
        questionId: 'y',
        at: '2099-09-02T10:00:00.000Z'
      }
    ]);
    const merged = mergeSessionFeedbackMemory(a, b);
    expect(merged.events).toHaveLength(2);
  });

  it('annotation personalization présente', () => {
    const af2 = selectFeedbackQuestions({ answers: { effort: answered(9) } });
    const annotated = annotatePersonalization(af2, emptySessionFeedbackMemory(), {});
    expect(annotated.selected[0].personalization).toBeTruthy();
    expect(annotated.personalizationMeta.memoryPresent).toBe(false);
  });
});
