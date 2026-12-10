/**
 * MAFE AF3.1 — pack diagnostique reproductible (profils A–J + perf).
 * Données 100 % synthétiques. Aucun secret.
 *
 * Usage: node diagnostics/mafe-af3-1/generate-af31-pack.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '../..');

const { ANSWER_STATES, makeAnswer } = await import(
  pathToFileURL(join(root, 'src/utils/sessionFeedbackCatalog.js')).href
);
const { selectFeedbackQuestions } = await import(
  pathToFileURL(join(root, 'src/utils/sessionFeedbackSelection.js')).href
);
const {
  ADAPTIVE_STATES,
  AF3_STATE_POLICY,
  ADAPTIVE_TRANSITION_TABLE,
  MEMORY_EVENT_TYPES,
  PREFERENCE_KINDS,
  UTILITY_VOTES,
  appendMemoryEvent,
  emptySessionFeedbackMemory,
  makeMemoryEventId,
  makeUtilityLogicalKey,
  mergeSessionFeedbackMemory,
  rebuildProjections,
  setQuestionPreference,
  clearQuestionPreference
} = await import(pathToFileURL(join(root, 'src/utils/sessionFeedbackMemory.js')).href);
const {
  annotatePersonalization,
  buildAf3HooksFromMemory,
  buildFeedbackContextKey
} = await import(pathToFileURL(join(root, 'src/utils/sessionFeedbackPersonalization.js')).href);

const answered = (v) => makeAnswer(ANSWER_STATES.ANSWERED, v);
const GENERATED_AT = new Date().toISOString();
const REVISION = 'AF3.1-2026-12-10';
const FIXTURE_EPOCH = '2099'; // convention fixtures historiques AF3 — pas la date réelle

function decide(answers, mem, opts = {}) {
  const decisionAt = opts.decisionAt || '2026-12-10T12:00:00.000Z';
  const referenceDate = opts.referenceDate || decisionAt.slice(0, 10);
  const sessionDate = opts.sessionDate || referenceDate;
  const hooks = buildAf3HooksFromMemory(mem, {
    now: decisionAt,
    asOf: opts.asOf || null,
    referenceDate
  });
  const memoryContextKey =
    opts.memoryContextKey || buildFeedbackContextKey({ answers, sport: opts.sport || {} });
  const raw = selectFeedbackQuestions({
    answers,
    sportContext: opts.sport || {},
    af3Hooks: hooks,
    budget: opts.budget ?? 2,
    referenceDate,
    decisionAt,
    memoryContextKey,
    allowedExerciseIds: opts.allowedExerciseIds || [],
    exerciseAssessments: opts.exerciseAssessments
  });
  const annotated = annotatePersonalization(raw, mem, {
    answers,
    sport: opts.sport || {},
    memoryContextKey,
    asOf: opts.asOf || null,
    decisionAt,
    referenceDate
  });
  return {
    sessionDate,
    decisionAt,
    referenceDate,
    diagnosticGeneratedAt: GENERATED_AT,
    memoryContextKey,
    policy: { ...AF3_STATE_POLICY },
    answersExact: Object.fromEntries(
      Object.entries(answers).map(([k, c]) => [k, { state: c.state, value: c.value }])
    ),
    sportContext: opts.sport || null,
    projectionsBefore: structuredClone(mem.projections || {}),
    preferences: structuredClone(mem.preferences || {}),
    selected: (annotated.selected || []).map((s) => ({
      id: s.id,
      af2Relevance: s.relevance,
      decision: s.decision,
      adaptiveState: s.personalization?.adaptiveState,
      reactivation: s.personalization?.reactivation || null,
      justificationFr: s.justificationFr
    })),
    rejected: (annotated.rejected || []).map((s) => ({
      id: s.id,
      decision: s.decision,
      relevance: s.relevance
    })),
    excluded: (annotated.excluded || annotated.ineligible || [])
      .filter(
        (t) =>
          t.decision === 'explicitly_disabled' || t.decision === 'dormant_no_publication'
      )
      .map((t) => ({
        id: t.id,
        decision: t.decision,
        details: t.eligibility?.details || t.details || []
      })),
    personalizationMeta: annotated.personalizationMeta,
    filterLevels: raw.filterLevels
  };
}

function addVote(mem, questionId, vote, at, ctxKey) {
  return appendMemoryEvent(mem, {
    id: makeMemoryEventId({
      type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
      questionId,
      sessionDate: at.slice(0, 10),
      opportunityKey: `${vote}:${at}`,
      suffix: at
    }),
    type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
    questionId,
    sessionDate: at.slice(0, 10),
    businessDate: at.slice(0, 10),
    at,
    payload: { vote, contextKey: ctxKey || null }
  }).memory;
}

function addExposure(mem, questionId, at, proof = 'intersection') {
  const opportunityKey = `${at.slice(0, 10)}:${questionId}:exposed`;
  return appendMemoryEvent(mem, {
    id: makeMemoryEventId({
      type: MEMORY_EVENT_TYPES.EXPOSED,
      questionId,
      sessionDate: at.slice(0, 10),
      opportunityKey
    }),
    type: MEMORY_EVENT_TYPES.EXPOSED,
    questionId,
    sessionDate: at.slice(0, 10),
    businessDate: at.slice(0, 10),
    at,
    payload: { proof, surface: 'synthetic' }
  }).memory;
}

function addAnswer(mem, questionId, value, semantic, at, ctxKey) {
  return appendMemoryEvent(mem, {
    id: makeMemoryEventId({
      type: MEMORY_EVENT_TYPES.ANSWERED,
      questionId,
      sessionDate: at.slice(0, 10),
      opportunityKey: `answer:${at.slice(0, 10)}:${questionId}`
    }),
    type: MEMORY_EVENT_TYPES.ANSWERED,
    questionId,
    sessionDate: at.slice(0, 10),
    at,
    payload: { semantic, value, contextKey: ctxKey || null }
  }).memory;
}

/** Profils longitudinaux A–J */
const profiles = {};

// A — sans historique
{
  const mem = emptySessionFeedbackMemory();
  const sessions = [];
  const answers = { effort: answered(9) };
  sessions.push({
    label: 'séance_1_sans_mémoire',
    events: [],
    ...decide(answers, mem, {
      sessionDate: '2026-12-01',
      decisionAt: '2026-12-01T18:00:00.000Z'
    })
  });
  profiles.A = {
    id: 'A',
    label: 'Utilisateur sans historique',
    kind: 'synthetic',
    sessions
  };
}

// B — none matériel puis changement déclaré
{
  let mem = emptySessionFeedbackMemory();
  const sessions = [];
  for (let i = 1; i <= 4; i++) {
    const day = `2026-11-0${i}`;
    const at = `${day}T18:00:00.000Z`;
    const before = structuredClone(mem.projections);
    mem = addExposure(mem, 'equipment_changed', at);
    mem = addAnswer(mem, 'equipment_changed', 'no', 'negative_none', at, 'habitual');
    const d = decide({ equipment_changed: answered('no') }, mem, {
      sessionDate: day,
      decisionAt: at,
      memoryContextKey: 'habitual'
    });
    sessions.push({
      label: `none_stable_${i}`,
      projectionsBefore: before,
      projectionsAfter: structuredClone(mem.projections),
      ...d
    });
  }
  // Changement déclaré
  const at = '2026-12-05T18:00:00.000Z';
  mem = addAnswer(mem, 'equipment_changed', 'yes', 'informative', at, 'equipment_changed');
  sessions.push({
    label: 'changement_materiel_declare',
    ...decide({ equipment_changed: answered('yes') }, mem, {
      sessionDate: '2026-12-05',
      decisionAt: at,
      memoryContextKey: 'equipment_changed'
    }),
    projectionsAfter: structuredClone(mem.projections)
  });
  profiles.B = {
    id: 'B',
    label: 'Réponses négatives matériel puis changement déclaré',
    kind: 'synthetic',
    sessions
  };
}

// C — douleur absente puis déclarée
{
  let mem = emptySessionFeedbackMemory();
  const sessions = [];
  for (let i = 1; i <= 3; i++) {
    const at = `2026-11-1${i}T18:00:00.000Z`;
    mem = addAnswer(mem, 'pain_presence', 'no', 'negative_none', at);
    sessions.push({
      label: `douleur_absente_${i}`,
      ...decide({ pain_presence: answered('no') }, mem, {
        sessionDate: at.slice(0, 10),
        decisionAt: at
      }),
      note: 'dimension douleur non dormie automatiquement'
    });
  }
  const at = '2026-12-08T18:00:00.000Z';
  sessions.push({
    label: 'douleur_declaree',
    ...decide({ pain_presence: answered('yes') }, mem, {
      sessionDate: '2026-12-08',
      decisionAt: at
    })
  });
  profiles.C = { id: 'C', label: 'Douleur absente puis déclarée', kind: 'synthetic', sessions };
}

// D — inutile effort → sommeil effectif → contexte ordinaire → nouveau contexte
{
  let mem = emptySessionFeedbackMemory();
  const sessions = [];
  for (let i = 1; i <= 2; i++) {
    const at = `2026-11-0${i}T10:00:00.000Z`;
    mem = addVote(mem, 'effort_demand_reason', UTILITY_VOTES.USELESS_IN_CONTEXT, at, 'effort_need');
  }
  sessions.push({
    label: 'apres_2_votes_inutiles',
    ...decide({ effort: answered(9) }, mem, {
      sessionDate: '2026-12-01',
      decisionAt: '2026-12-01T18:00:00.000Z',
      memoryContextKey: 'effort_need'
    }),
    adaptiveState: mem.projections.effort_demand_reason?.adaptiveState
  });
  sessions.push({
    label: 'contexte_ordinaire_pas_de_reactivation',
    ...decide({ effort: answered(9) }, mem, {
      sessionDate: '2026-12-08',
      decisionAt: '2026-12-08T18:00:00.000Z',
      memoryContextKey: 'effort_need'
    })
  });
  sessions.push({
    label: 'nouveau_contexte_exercice',
    ...decide(
      { effort: answered(9), execution_quality: answered(3) },
      mem,
      {
        sessionDate: '2026-12-09',
        decisionAt: '2026-12-09T18:00:00.000Z',
        sport: { hasNewExercise: true },
        memoryContextKey: 'new_exercise'
      }
    )
  });
  profiles.D = {
    id: 'D',
    label: 'Question effort jugée inutile → sommeil / réactivation',
    kind: 'synthetic',
    anomalyFixed: 'dormant_no_publication',
    sessions
  };
}

// E — utile + répétitive → spaced
{
  let mem = emptySessionFeedbackMemory();
  mem = addVote(
    mem,
    'effort_demand_reason',
    UTILITY_VOTES.USEFUL,
    '2026-11-01T10:00:00.000Z',
    'effort_need'
  );
  mem = addVote(
    mem,
    'effort_demand_reason',
    UTILITY_VOTES.TOO_REPETITIVE,
    '2026-11-02T10:00:00.000Z',
    'effort_need'
  );
  mem = addVote(
    mem,
    'effort_demand_reason',
    UTILITY_VOTES.TOO_REPETITIVE,
    '2026-11-03T10:00:00.000Z',
    'effort_need'
  );
  profiles.E = {
    id: 'E',
    label: 'Utile mais répétitive → espacement',
    kind: 'synthetic',
    sessions: [
      {
        label: 'spaced_with_useful',
        ...decide({ effort: answered(9) }, mem, {
          sessionDate: '2026-11-04',
          decisionAt: '2026-11-04T18:00:00.000Z'
        }),
        adaptiveState: mem.projections.effort_demand_reason?.adaptiveState,
        votes: {
          useful: mem.projections.effort_demand_reason.votesUseful,
          repetitive: mem.projections.effort_demand_reason.votesRepetitive
        }
      }
    ]
  };
}

// F — désactivation explicite
{
  let mem = emptySessionFeedbackMemory();
  mem = setQuestionPreference(mem, 'effort_demand_reason', {
    kind: PREFERENCE_KINDS.AUTO_DISABLE,
    at: '2026-12-01T10:00:00.000Z',
    reason: 'user_explicit'
  }).memory;
  const blocked = decide({ effort: answered(9) }, mem, {
    sessionDate: '2026-12-02',
    decisionAt: '2026-12-02T18:00:00.000Z'
  });
  // Signal fort ultérieur
  mem = addAnswer(mem, 'effort', 10, 'informative', '2026-12-03T18:00:00.000Z');
  const stillBlocked = decide({ effort: answered(10) }, mem, {
    sessionDate: '2026-12-03',
    decisionAt: '2026-12-03T18:00:00.000Z'
  });
  mem = setQuestionPreference(mem, 'effort_demand_reason', {
    kind: PREFERENCE_KINDS.AUTO_ENABLE,
    at: '2026-12-04T10:00:00.000Z',
    reason: 'user_explicit_reactivate'
  }).memory;
  const afterManual = decide({ effort: answered(9) }, mem, {
    sessionDate: '2026-12-04',
    decisionAt: '2026-12-04T18:00:00.000Z'
  });
  profiles.F = {
    id: 'F',
    label: 'Désactivation explicite + réactivation manuelle',
    kind: 'synthetic',
    sessions: [
      { label: 'disabled', ...blocked },
      { label: 'strong_signal_still_blocked', ...stillBlocked },
      { label: 'manual_reactivate', ...afterManual }
    ]
  };
}

// G — contextes distincts
{
  let mem = emptySessionFeedbackMemory();
  mem = addVote(
    mem,
    'effort_demand_reason',
    UTILITY_VOTES.USELESS_IN_CONTEXT,
    '2026-11-01T10:00:00.000Z',
    'effort_need'
  );
  mem = addVote(
    mem,
    'effort_demand_reason',
    UTILITY_VOTES.USELESS_IN_CONTEXT,
    '2026-11-02T10:00:00.000Z',
    'effort_need'
  );
  profiles.G = {
    id: 'G',
    label: 'Même question, deux contextes',
    kind: 'synthetic',
    sessions: [
      {
        label: 'effort_need_dormant',
        ...decide({ effort: answered(9) }, mem, {
          sessionDate: '2026-12-01',
          decisionAt: '2026-12-01T18:00:00.000Z',
          memoryContextKey: 'effort_need'
        })
      },
      {
        label: 'tech_need_not_generalized',
        ...decide({ execution_quality: answered(3), effort: answered(9) }, mem, {
          sessionDate: '2026-12-02',
          decisionAt: '2026-12-02T18:00:00.000Z',
          memoryContextKey: 'tech_need'
        })
      }
    ]
  };
}

// H — fuite temporelle
{
  let mem = emptySessionFeedbackMemory();
  mem = addVote(
    mem,
    'effort_demand_reason',
    UTILITY_VOTES.USELESS_IN_CONTEXT,
    '2026-11-01T10:00:00.000Z'
  );
  mem = addVote(
    mem,
    'effort_demand_reason',
    UTILITY_VOTES.USELESS_IN_CONTEXT,
    '2099-01-02T10:00:00.000Z'
  );
  const hist = decide({ effort: answered(9) }, mem, {
    sessionDate: '2026-12-01',
    decisionAt: '2026-12-01T18:00:00.000Z',
    asOf: '2026-12-01T18:00:00.000Z'
  });
  const live = decide({ effort: answered(9) }, mem, {
    sessionDate: '2099-01-03',
    decisionAt: '2099-01-03T18:00:00.000Z'
  });
  profiles.H = {
    id: 'H',
    label: 'Temporalité — past/future vs décision',
    kind: 'synthetic',
    note: `Dates ${FIXTURE_EPOCH}-* = convention fixture, pas date de génération diagnostic`,
    sessions: [
      { label: 'historique_sans_futur', ...hist },
      { label: 'live_avec_tous_events', ...live }
    ]
  };
}

// I — modification / fusion
{
  let local = emptySessionFeedbackMemory();
  const logicalKey = makeUtilityLogicalKey('effort_demand_reason', '2026-12-01');
  local = appendMemoryEvent(local, {
    id: 'vote-a',
    type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
    questionId: 'effort_demand_reason',
    at: '2026-12-01T10:00:00.000Z',
    payload: { vote: UTILITY_VOTES.USEFUL, logicalKey }
  }).memory;
  local = appendMemoryEvent(local, {
    id: 'vote-b',
    type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
    questionId: 'effort_demand_reason',
    at: '2026-12-01T10:05:00.000Z',
    payload: { vote: UTILITY_VOTES.USELESS_IN_CONTEXT, logicalKey }
  }).memory;
  local = appendMemoryEvent(local, {
    id: 'vote-clear',
    type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
    questionId: 'effort_demand_reason',
    at: '2026-12-01T10:10:00.000Z',
    payload: { cleared: true, logicalKey }
  }).memory;
  const remote = emptySessionFeedbackMemory();
  const remoteMem = appendMemoryEvent(remote, {
    id: 'vote-a',
    type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
    questionId: 'effort_demand_reason',
    at: '2026-12-01T10:00:00.000Z',
    payload: { vote: UTILITY_VOTES.USEFUL, logicalKey }
  }).memory;
  const merged = mergeSessionFeedbackMemory(local, remoteMem);
  profiles.I = {
    id: 'I',
    label: 'Modification, annulation, fusion',
    kind: 'synthetic',
    sessions: [
      {
        label: 'after_modify_clear_merge',
        votesUseless: merged.projections.effort_demand_reason?.votesUseless || 0,
        votesUseful: merged.projections.effort_demand_reason?.votesUseful || 0,
        eventCount: merged.events.length,
        resurrected: false,
        projectionsAfter: merged.projections
      }
    ]
  };
}

// J — exposition réelle vs sélection
{
  let mem = emptySessionFeedbackMemory();
  mem = appendMemoryEvent(mem, {
    id: 'sel-only',
    type: MEMORY_EVENT_TYPES.SELECTED,
    questionId: 'effort_demand_reason',
    at: '2026-12-01T10:00:00.000Z'
  }).memory;
  const afterSelect = structuredClone(mem.projections);
  mem = addExposure(mem, 'effort_demand_reason', '2026-12-01T10:01:00.000Z', 'intersection');
  mem = addAnswer(mem, 'effort_demand_reason', 'volume', 'informative', '2026-12-01T10:02:00.000Z');
  profiles.J = {
    id: 'J',
    label: 'Exposition réelle vs sélection',
    kind: 'synthetic',
    sessions: [
      {
        label: 'selected_not_exposed',
        exposures: afterSelect.effort_demand_reason?.exposures || 0,
        note: 'SELECTED n’incrémente pas exposures'
      },
      {
        label: 'exposed_then_answered',
        exposures: mem.projections.effort_demand_reason.exposures,
        answers: mem.projections.effort_demand_reason.answers,
        projectionsAfter: mem.projections
      }
    ]
  };
}

/** Perf synthétique — construction en lot puis rebuild (évite O(n²) append+rebuild). */
function bench(n) {
  const events = [];
  const t0 = performance.now();
  for (let i = 0; i < n; i++) {
    const at = new Date(Date.UTC(2020, 0, 1 + (i % 365), 12, 0, 0)).toISOString();
    events.push({
      id: `perf-${n}-${i}`,
      type: i % 3 === 0 ? MEMORY_EVENT_TYPES.EXPOSED : MEMORY_EVENT_TYPES.UTILITY_VOTE,
      questionId: `q${i % 40}`,
      at,
      payload:
        i % 3 === 0
          ? { proof: 'synthetic' }
          : { vote: UTILITY_VOTES.USEFUL, logicalKey: `lk-${i % 40}-${Math.floor(i / 40)}` }
    });
  }
  const tBuild = performance.now() - t0;
  const t1 = performance.now();
  const proj = rebuildProjections(events, {});
  const tRebuild = performance.now() - t1;
  const mem = {
    ...emptySessionFeedbackMemory(),
    events,
    projections: proj
  };
  const t2 = performance.now();
  const hooks = buildAf3HooksFromMemory(mem, { now: '2026-12-10T12:00:00.000Z' });
  selectFeedbackQuestions({
    answers: { effort: answered(9) },
    af3Hooks: hooks
  });
  const tSelect = performance.now() - t2;
  const t3 = performance.now();
  const oneMore = appendMemoryEvent(mem, {
    id: `perf-extra-${n}`,
    type: MEMORY_EVENT_TYPES.EXPOSED,
    questionId: 'q0',
    at: '2026-12-10T12:00:00.000Z'
  });
  const tAppendOne = performance.now() - t3;
  const persisted = JSON.stringify(oneMore.memory);
  return {
    events: n,
    msBuildArray: Math.round(tBuild * 100) / 100,
    msRebuild: Math.round(tRebuild * 100) / 100,
    msSelect: Math.round(tSelect * 100) / 100,
    msAppendOneWithRebuild: Math.round(tAppendOne * 100) / 100,
    persistedBytes: persisted.length,
    projectionKeys: Object.keys(proj).length
  };
}

const perf = {
  env: {
    node: process.version,
    platform: process.platform,
    generatedAt: GENERATED_AT
  },
  protocol:
    'build N events array + rebuildProjections + select + appendMemoryEvent(1) avec rebuild',
  sizes: [100, 1000, 10000, 50000].map(bench)
};

/** Scénarios compactés type AF3 selection-traces */
const selectionTraces = {
  generatedAt: GENERATED_AT,
  revision: REVISION,
  temporalNote:
    'diagnosticGeneratedAt ≠ sessionDate/decisionAt. Dates 2099-* = fixtures AF3 héritées si présentes.',
  scenarios: [
    {
      id: 'A_no_memory',
      ...profiles.A.sessions[0]
    },
    {
      id: 'D_dormant_effort',
      ...profiles.D.sessions[0]
    },
    {
      id: 'G_explicit_disable',
      ...profiles.F.sessions[0]
    },
    {
      id: 'G_contexts',
      ...profiles.G.sessions[0],
      sibling: profiles.G.sessions[1]
    },
    {
      id: 'H_temporal',
      ...profiles.H.sessions[0]
    }
  ]
};

const outDir = __dirname;
mkdirSync(outDir, { recursive: true });
mkdirSync(join(outDir, 'profiles'), { recursive: true });

writeFileSync(join(outDir, 'selection-traces.json'), JSON.stringify(selectionTraces, null, 2));
writeFileSync(join(outDir, 'longitudinal-profiles.json'), JSON.stringify(profiles, null, 2));
writeFileSync(join(outDir, 'performance.json'), JSON.stringify(perf, null, 2));
writeFileSync(
  join(outDir, 'adaptive-policy.json'),
  JSON.stringify(
    {
      revision: REVISION,
      policy: AF3_STATE_POLICY,
      transitions: ADAPTIVE_TRANSITION_TABLE,
      preferenceContract: ['allow', 'soft_reduce', 'dormant_block', 'hard_block'],
      exposureProofs: ['intersection', 'direct_interaction', 'answer_proof']
    },
    null,
    2
  )
);

for (const [k, v] of Object.entries(profiles)) {
  writeFileSync(join(outDir, 'profiles', `${k}.json`), JSON.stringify(v, null, 2));
}

// AF2 traces régénérées (B2/B3/B6/C6) — échantillon
const af2Checks = {
  generatedAt: GENERATED_AT,
  B2_technique_sacrificed: selectFeedbackQuestions({
    answers: {
      execution_quality: answered(3),
      technique_limiter: answered('coordination')
    },
    budget: 2
  }),
  B6_no_reask_exercises: selectFeedbackQuestions({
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
  }),
  C6_focus_disruptors: selectFeedbackQuestions({
    answers: {
      concentration_quality: answered(3),
      execution_quality: answered(3)
    },
    budget: 3
  })
};
writeFileSync(
  join(outDir, 'af2-regression-traces.json'),
  JSON.stringify(
    {
      generatedAt: GENERATED_AT,
      B2: {
        selected: af2Checks.B2_technique_sacrificed.selected.map((s) => s.id),
        covered: af2Checks.B2_technique_sacrificed.covered.map((c) => c.id)
      },
      B6: {
        selected: af2Checks.B6_no_reask_exercises.selected.map((s) => s.id),
        lowExerciseIds: af2Checks.B6_no_reask_exercises.exerciseHints.lowExerciseIds
      },
      C6: {
        selected: af2Checks.C6_focus_disruptors.selected.map((s) => s.id)
      }
    },
    null,
    2
  )
);

console.log(
  JSON.stringify(
    {
      ok: true,
      revision: REVISION,
      profiles: Object.keys(profiles),
      perfSizes: perf.sizes.map((s) => s.events),
      dormantBlocked: profiles.D.sessions[0].excluded,
      explicitExcluded: profiles.F.sessions[0].excluded
    },
    null,
    2
  )
);
