import { describe, expect, it } from 'vitest';
import { ANSWER_STATES, makeAnswer } from '../sessionFeedbackCatalog.js';
import { selectFeedbackQuestions } from '../sessionFeedbackSelection.js';
import { DECISION_REASONS as R } from '../sessionFeedbackSelectionConfig.js';
import {
  ADAPTIVE_STATES,
  MEMORY_EVENT_TYPES,
  PREFERENCE_KINDS,
  UTILITY_VOTES,
  appendMemoryEvent,
  clearQuestionPreference,
  emptySessionFeedbackMemory,
  filterEventsAsOf,
  makeMemoryEventId,
  makeUtilityLogicalKey,
  mergeSessionFeedbackMemory,
  rebuildProjections,
  setQuestionPreference
} from '../sessionFeedbackMemory.js';
import {
  annotatePersonalization,
  buildAf3HooksFromMemory,
  buildFeedbackContextKey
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

describe('AF3.1 — sommeil = blocage publication', () => {
  it('D: dormant sans réactivation → excluded, pas sélectionné malgré score AF2', () => {
    let mem = emptySessionFeedbackMemory();
    for (let i = 0; i < 2; i++) {
      mem = appendMemoryEvent(mem, {
        id: `du-${i}`,
        type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
        questionId: 'effort_demand_reason',
        at: `2026-11-0${i + 1}T10:00:00.000Z`,
        payload: { vote: UTILITY_VOTES.USELESS_IN_CONTEXT, contextKey: 'effort_need' }
      }).memory;
    }
    expect(mem.projections.effort_demand_reason.adaptiveState).toBe(ADAPTIVE_STATES.DORMANT);

    const hooks = buildAf3HooksFromMemory(mem, { now: '2026-12-10T10:00:00.000Z' });
    expect(hooks.resolvePreference('effort_demand_reason', { answers: { effort: answered(9) } })).toBe(
      'dormant_block'
    );

    const r = selectFeedbackQuestions({
      answers: { effort: answered(9) },
      af3Hooks: hooks,
      referenceDate: '2026-12-10'
    });
    expect(ids(r)).not.toContain('effort_demand_reason');
    expect(r.excluded.some((e) => e.id === 'effort_demand_reason')).toBe(true);
    expect(r.excluded.find((e) => e.id === 'effort_demand_reason')?.decision).toBe(
      R.DORMANT_NO_PUBLICATION
    );
  });

  it('réactivation contextuelle autorise la publication sans contourner hard_block', () => {
    let mem = emptySessionFeedbackMemory();
    for (let i = 0; i < 2; i++) {
      mem = appendMemoryEvent(mem, {
        id: `fd-${i}`,
        type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
        questionId: 'focus_disruptors',
        at: `2026-11-0${i + 1}T10:00:00.000Z`,
        payload: { vote: UTILITY_VOTES.USELESS_IN_CONTEXT }
      }).memory;
    }
    const hooks = buildAf3HooksFromMemory(mem, { now: '2026-12-10T10:00:00.000Z' });
    const ctx = {
      answers: {
        execution_quality: answered(3),
        energy_before: answered(8),
        effort: answered(5)
      }
    };
    expect(hooks.resolvePreference('focus_disruptors', ctx)).toBe('allow');

    mem = setQuestionPreference(mem, 'focus_disruptors', {
      kind: PREFERENCE_KINDS.AUTO_DISABLE
    }).memory;
    const hooks2 = buildAf3HooksFromMemory(mem);
    expect(hooks2.resolvePreference('focus_disruptors', ctx)).toBe('hard_block');
  });
});

describe('AF3.1 — temporalité asOf', () => {
  it('événement futur n’influence pas une décision historique', () => {
    const events = [
      {
        id: 'past',
        type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
        questionId: 'effort_demand_reason',
        at: '2026-11-01T10:00:00.000Z',
        payload: { vote: UTILITY_VOTES.USELESS_IN_CONTEXT }
      },
      {
        id: 'future',
        type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
        questionId: 'effort_demand_reason',
        at: '2099-01-02T10:00:00.000Z',
        payload: { vote: UTILITY_VOTES.USELESS_IN_CONTEXT }
      }
    ];
    const mem = memWith(events);
    expect(mem.projections.effort_demand_reason.votesUseless).toBe(2);

    const asOf = '2026-12-01T00:00:00.000Z';
    expect(filterEventsAsOf(mem.events, asOf)).toHaveLength(1);
    const hist = rebuildProjections(mem.events, {}, { asOf });
    expect(hist.effort_demand_reason.votesUseless).toBe(1);
    expect(hist.effort_demand_reason.adaptiveState).toBe(ADAPTIVE_STATES.ACTIVE);

    const hooks = buildAf3HooksFromMemory(mem, { asOf, now: asOf });
    expect(hooks.resolvePreference('effort_demand_reason')).toBe('allow');
  });

  it('frontière exacte : event.at === asOf inclus', () => {
    const at = '2026-12-10T12:00:00.000Z';
    const mem = memWith([
      {
        id: 'edge',
        type: MEMORY_EVENT_TYPES.EXPOSED,
        questionId: 'x',
        at
      }
    ]);
    const proj = rebuildProjections(mem.events, {}, { asOf: at });
    expect(proj.x.exposures).toBe(1);
    const after = rebuildProjections(mem.events, {}, { asOf: '2026-12-10T11:59:59.000Z' });
    expect(after.x?.exposures || 0).toBe(0);
  });
});

describe('AF3.1 — exclusions tracées', () => {
  it('G: désactivation explicite produit excluded identifiable', () => {
    let mem = emptySessionFeedbackMemory();
    mem = setQuestionPreference(mem, 'effort_demand_reason', {
      kind: PREFERENCE_KINDS.AUTO_DISABLE,
      at: '2026-12-10T08:00:00.000Z'
    }).memory;
    const r = selectFeedbackQuestions({
      answers: { effort: answered(9) },
      af3Hooks: buildAf3HooksFromMemory(mem)
    });
    expect(ids(r)).not.toContain('effort_demand_reason');
    expect(r.selected).toEqual([]);
    expect(r.excluded.some((e) => e.decision === R.EXPLICITLY_DISABLED)).toBe(true);
    const ann = annotatePersonalization(r, mem, { answers: { effort: answered(9) } });
    expect(ann.personalizationMeta.explicitlyDisabled.length).toBeGreaterThan(0);
  });
});

describe('AF3.1 — votes modification / annulation', () => {
  it('modification d’un vote ne multiplie pas les appréciations', () => {
    let mem = emptySessionFeedbackMemory();
    const logicalKey = makeUtilityLogicalKey('effort_demand_reason', '2026-12-01');
    mem = appendMemoryEvent(mem, {
      id: 'v1',
      type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
      questionId: 'effort_demand_reason',
      sessionDate: '2026-12-01',
      at: '2026-12-01T10:00:00.000Z',
      payload: { vote: UTILITY_VOTES.USEFUL, logicalKey }
    }).memory;
    mem = appendMemoryEvent(mem, {
      id: 'v2',
      type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
      questionId: 'effort_demand_reason',
      sessionDate: '2026-12-01',
      at: '2026-12-01T10:05:00.000Z',
      payload: { vote: UTILITY_VOTES.USELESS_IN_CONTEXT, logicalKey }
    }).memory;
    expect(mem.projections.effort_demand_reason.votesUseful).toBe(0);
    expect(mem.projections.effort_demand_reason.votesUseless).toBe(1);
  });

  it('annulation puis fusion ne ressuscite pas le vote', () => {
    let local = emptySessionFeedbackMemory();
    const logicalKey = makeUtilityLogicalKey('effort_demand_reason', '2026-12-01');
    local = appendMemoryEvent(local, {
      id: 'vote-a',
      type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
      questionId: 'effort_demand_reason',
      at: '2026-12-01T10:00:00.000Z',
      payload: { vote: UTILITY_VOTES.USELESS_IN_CONTEXT, logicalKey }
    }).memory;
    local = appendMemoryEvent(local, {
      id: 'vote-clear',
      type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
      questionId: 'effort_demand_reason',
      at: '2026-12-01T10:10:00.000Z',
      payload: { cleared: true, logicalKey }
    }).memory;
    expect(local.projections.effort_demand_reason.votesUseless).toBe(0);

    const remote = memWith([
      {
        id: 'vote-a',
        type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
        questionId: 'effort_demand_reason',
        at: '2026-12-01T10:00:00.000Z',
        payload: { vote: UTILITY_VOTES.USELESS_IN_CONTEXT, logicalKey }
      }
    ]);
    const merged = mergeSessionFeedbackMemory(local, remote);
    expect(merged.events.some((e) => e.id === 'vote-clear')).toBe(true);
    expect(merged.projections.effort_demand_reason.votesUseless).toBe(0);
  });
});

describe('AF3.1 — contextualisation minimale', () => {
  it('même question dormante dans un contexte, pertinente dans un autre', () => {
    let mem = emptySessionFeedbackMemory();
    for (let i = 0; i < 2; i++) {
      mem = appendMemoryEvent(mem, {
        id: `ctx-u-${i}`,
        type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
        questionId: 'effort_demand_reason',
        at: `2026-11-0${i + 1}T10:00:00.000Z`,
        payload: {
          vote: UTILITY_VOTES.USELESS_IN_CONTEXT,
          contextKey: 'effort_need'
        }
      }).memory;
    }
    expect(mem.projections.effort_demand_reason.adaptiveState).toBe(ADAPTIVE_STATES.DORMANT);
    expect(mem.projections.effort_demand_reason.adaptiveStateByContext.effort_need).toBe(
      ADAPTIVE_STATES.DORMANT
    );

    const hooks = buildAf3HooksFromMemory(mem);
    // Contexte effort → bloque
    expect(
      hooks.resolvePreference('effort_demand_reason', {
        answers: { effort: answered(9) },
        memoryContextKey: 'effort_need'
      })
    ).toBe('dormant_block');

    // Autre contexte (tech) sans votes locaux → pas de généralisation abusive
    expect(
      hooks.resolvePreference('effort_demand_reason', {
        answers: { execution_quality: answered(3) },
        memoryContextKey: 'tech_need'
      })
    ).toBe('allow');
  });

  it('buildFeedbackContextKey ne invente pas le matériel', () => {
    expect(buildFeedbackContextKey({ answers: { effort: answered(9) } })).toBe('effort_need');
    expect(buildFeedbackContextKey({ answers: {} })).toBe('habitual');
    expect(
      buildFeedbackContextKey({
        answers: { equipment_changed: answered('yes') }
      })
    ).toBe('equipment_changed');
  });
});

describe('AF3.1 — préférences clear vs mémoire apprise', () => {
  it('clearQuestionPreference retire la pref sans effacer les events', () => {
    let mem = memWith([
      {
        id: 'e1',
        type: MEMORY_EVENT_TYPES.EXPOSED,
        questionId: 'effort_demand_reason',
        at: '2026-12-01T10:00:00.000Z'
      }
    ]);
    mem = setQuestionPreference(mem, 'effort_demand_reason', {
      kind: PREFERENCE_KINDS.AUTO_DISABLE
    }).memory;
    expect(mem.preferences.effort_demand_reason).toBeTruthy();
    const cleared = clearQuestionPreference(mem, 'effort_demand_reason');
    expect(cleared.memory.preferences.effort_demand_reason).toBeUndefined();
    expect(cleared.memory.events.some((e) => e.type === MEMORY_EVENT_TYPES.EXPOSED)).toBe(true);
  });
});

describe('AF3.1 — exposition ≠ sélection', () => {
  it('SELECTED event n’incrémente pas exposures ; EXPOSED oui', () => {
    let mem = emptySessionFeedbackMemory();
    mem = appendMemoryEvent(mem, {
      id: 'sel',
      type: MEMORY_EVENT_TYPES.SELECTED,
      questionId: 'effort_demand_reason',
      at: '2026-12-01T10:00:00.000Z'
    }).memory;
    expect(mem.projections.effort_demand_reason?.exposures || 0).toBe(0);
    mem = appendMemoryEvent(mem, {
      id: 'exp',
      type: MEMORY_EVENT_TYPES.EXPOSED,
      questionId: 'effort_demand_reason',
      at: '2026-12-01T10:01:00.000Z',
      payload: { proof: 'intersection' }
    }).memory;
    expect(mem.projections.effort_demand_reason.exposures).toBe(1);
  });
});
