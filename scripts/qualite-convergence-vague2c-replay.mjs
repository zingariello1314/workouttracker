/**
 * Convergence qualitative — Vague 2C
 * Fidélité narrative : rejeu 8 horizons + census 52 parallèles + packs.
 * Usage: node scripts/qualite-convergence-vague2c-replay.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analysisEditionKey } from '../src/utils/sport/analysisEdition.js';
import { snapshotFingerprint } from '../src/utils/sport/analysisEnvironmentDossier.js';
import {
  buildAnalyticalAudit,
  validateAnalyticalAudit
} from '../src/utils/sport/evaluation/buildAnalyticalAudit.js';
import { windowFor } from '../src/utils/sport/evaluation/incrementalP6Replay.js';
import { buildPeriodDiscoveryBundle } from '../src/utils/sport/recapPeriodDiscoveries.js';
import { insightsFromP6 } from '../src/utils/sport/p6Publication.js';
import { buildPeriodAuditDossier } from '../src/utils/sport/analysisPeriodExport.js';
import { auditInsightsProse } from '../src/utils/sport/editorialProseGuard.js';
import { classifyUnderexplorationRelation } from '../src/utils/sport/evaluation/underexplorationClassify.js';
import { validateNarrativeAgainstObservedValues } from '../src/utils/sport/evaluation/claimAssertionIdentity.js';
import { exerciseDatabase } from '../src/data/exerciseDatabase.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'diagnostics/qualite-convergence-2026-12-10/vague-2c');
const BEFORE_2B = path.join(root, 'diagnostics/qualite-convergence-2026-12-10/vague-2b');
const pack = JSON.parse(
  fs.readFileSync(path.join(root, 'diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json'), 'utf8')
);
const bak = JSON.parse(
  fs.readFileSync(
    path.join(root, 'diagnostics/l1e-backup-2026-12-09-ro/momentum-sport-backup-2026-12-09.json'),
    'utf8'
  )
);

const sources = pack.sources || {};
const enduranceBase = { ...(sources.enduranceData || {}) };
enduranceBase.challenges = bak?.data?.enduranceData?.challenges;
const program = pack.program;
const garmin = pack.garmin;
const nameMapObj = pack.identities?.nameMap || {};
const snapshot = {
  reps: sources.reps || {},
  checkedExercises: sources.checkedExercises || {},
  exerciseWeights: sources.exerciseWeights || {},
  exerciseSetLogs: sources.exerciseSetLogs || {},
  enduranceData: enduranceBase,
  challenges: enduranceBase.challenges,
  sessionDurations: sources.sessionDurations || {},
  activeProgram: program,
  garminData: garmin,
  nameMap: nameMapObj,
  analyticalMemory: pack.memoryInitial || null
};
const getName = (id) => nameMapObj[id] || exerciseDatabase?.[id]?.name || '';
const end = '2026-12-10';
const first = '2026-01-05';
const PERIODS = ['today', '7d', '30d', '3m', '6m', '1y', '2y', 'all'];
const EXPECTED_FP = 'a58e35de';

function ovMap(ovs) {
  const m = {};
  for (const o of ovs || []) {
    if (o?.id != null) m[o.id] = o.value;
  }
  return m;
}

function checkParallelCard(card, period) {
  const title = card.title || '';
  const body = card.body || '';
  const text = `${title}\n${body}`;
  const ovs = card.observedValues || card.metrics?.observedValues || [];
  const map = ovMap(ovs);
  const narr = validateNarrativeAgainstObservedValues({ title, body, observedValues: ovs });
  const parallelCount = Number(map.parallelCount);
  const slotTotals = ovs.filter((o) => /^slotWindowTotal:/.test(o.id || ''));
  const slotMeans = ovs.filter((o) => /^slotMeanPerSession:/.test(o.id || ''));
  const sessionCounts = ovs.filter((o) => /^slotSessionCount:/.test(o.id || ''));
  const controls = {
    titleBodyCoherent: Boolean(title) && Boolean(body),
    bodyClaimNarrative: narr.status,
    claimObservedValues: narr.ok,
    occurrenceIdentities: Number.isFinite(parallelCount) ? parallelCount : null,
    sessionCounts: sessionCounts.map((o) => ({ id: o.id, n: o.value })),
    totals: slotTotals.map((o) => ({ id: o.id, value: o.value })),
    means: slotMeans.map((o) => ({ id: o.id, value: o.value, n: o.n })),
    habitualModal: map.habitualModalLevel ?? null,
    habitualExceptions: map.habitualExceptionCount ?? null,
    twoPlacementWordingOk:
      !(parallelCount > 2 && /Les deux emplacements restent|deux emplacements/i.test(body)),
    temporalScopeDocumented:
      !card.metrics?.observationBeyondPublication ||
      /Fenêtre d’observation|contexte historique|période affichée/i.test(body),
    unjustifiedProgressClaim: /Chacun progresse par rapport à sa propre période antérieure/i.test(
      body
    ),
    narrativeAuthority: card.metrics?.narrativeAuthority || null,
    fingerprintTotalsInText: (() => {
      const fps = card.metrics?.memberFingerprints || card.metrics?.trajectories || [];
      const recent = fps.map((f) => f.recentReps ?? f.reps).filter((n) => Number.isFinite(n));
      const structured = new Set(slotTotals.map((o) => Number(o.value)));
      return recent.filter((n) => !structured.has(n) && new RegExp(`\\b${n}\\b`).test(text));
    })()
  };
  const fails = [];
  if (!narr.ok) fails.push('narrative_vs_ov');
  if (!controls.twoPlacementWordingOk) fails.push('multi_occ_wording');
  if (!controls.temporalScopeDocumented) fails.push('temporal_scope');
  if (controls.unjustifiedProgressClaim) fails.push('unjustified_progress');
  if ((controls.fingerprintTotalsInText || []).length) fails.push('fingerprint_leak_in_text');
  return {
    period,
    id: card.id || null,
    title,
    body,
    kind: card.kind,
    controls,
    narrativeCheck: narr,
    verdict: fails.length ? 'FAIL' : 'PASS',
    fails
  };
}

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.join(OUT, 'chatgpt-pack'), { recursive: true });

const eight = {
  schema: 'momentum.analysisEightPeriodExport.v1',
  periods: {},
  complete: false,
  executionMode: 'instrumented_recompute',
  provenance: 'vague2c_final'
};
const periodSummaries = {};
const reasoningByPeriod = {};
const proseByPeriod = {};
const parallelLive = {};
const beforeAfter = {};
let primaryInsights = null;
let primaryP6 = null;
const t0 = Date.now();

console.log('Vague 2C replay starting…');

for (const period of PERIODS) {
  const t = Date.now();
  const window = windowFor(period, end, first);
  const bundle = buildPeriodDiscoveryBundle({
    snapshot,
    period,
    window,
    getExerciseNameById: getName,
    activeProgram: program,
    garminData: garmin,
    analyticalMemory: pack.memoryInitial || null
  });
  const insights = insightsFromP6(bundle.p6, { period });
  const prose = auditInsightsProse(insights || {});
  proseByPeriod[period] = {
    cardCount: prose.cardCount,
    issueCount: prose.issueCount,
    findings: prose.findings
  };
  const dossier = buildPeriodAuditDossier({
    requestedPeriod: period,
    requestedWindow: window,
    bundle: {
      recapAssessment: {
        insights,
        periodDiscoveries: {
          p6: bundle.p6,
          all: bundle.all || [],
          selected: bundle.selected || [],
          dropped: bundle.dropped || []
        },
        insightsPublication: { status: 'ready', period }
      }
    },
    provenance: 'computed_not_rendered',
    snapshot,
    timings: { ms: Date.now() - t }
  });
  eight.periods[period] = dossier;
  if (period === '7d') {
    primaryInsights = insights;
    primaryP6 = bundle.p6;
  }
  periodSummaries[period] = {
    window,
    ms: Date.now() - t,
    candidates: (bundle.all || []).length,
    priority: (dossier.userAccessible?.priority || []).length,
    reserve: (dossier.userAccessible?.reserve || []).length
  };
  reasoningByPeriod[period] = {
    relations: (bundle.p6?.underexploration?.coverageMatrix?.rows || []).map((r) => ({
      relation: r.relation,
      rawStatus: r.status,
      classification: classifyUnderexplorationRelation(r),
      methodExecuted: r.methodExecuted || null,
      abstentionReason: r.abstentionReason || null
    }))
  };
  const parallels = (bundle.all || [])
    .map((r) => r.discovery || r)
    .filter((d) => d.kind === 'disc_composed_parallel_trajectories');
  parallelLive[period] = parallels.map((d) => ({
    title: d.title,
    body: d.body,
    id: d.id,
    metrics: {
      habitualLevel: d.metrics?.habitualLevel || null,
      slotPopulations: d.metrics?.slotPopulations || null,
      observedValues: d.metrics?.observedValues || null,
      parallelSubjects: d.metrics?.parallelSubjects || null,
      narrativeAuthority: d.metrics?.narrativeAuthority || null,
      observationWindow: d.metrics?.observationWindow || null,
      publicationWindow: d.metrics?.publicationWindow || null,
      historicalContext: d.metrics?.historicalContext || null,
      observationBeyondPublication: d.metrics?.observationBeyondPublication || false,
      memberFingerprints: d.metrics?.memberFingerprints || null,
      trajectories: d.metrics?.trajectories || null
    },
    observedValues: d.metrics?.observedValues || null
  }));
  console.log(`[${period}] ${Date.now() - t}ms cand=${periodSummaries[period].candidates} parallel=${parallels.length}`);
}

eight.complete = true;
const audit = buildAnalyticalAudit({
  eightPeriodExport: eight,
  insights: primaryInsights,
  p6: primaryP6,
  snapshot,
  activeProgram: program,
  memorySummary: pack.memoryInitial || null,
  underexploration: primaryP6?.underexploration || null,
  currentPeriod: '7d',
  computedAt: new Date().toISOString()
});
const validation = validateAnalyticalAudit(audit);
const fp = snapshotFingerprint(snapshot, {
  activeProgram: program,
  garminData: garmin,
  nameMap: nameMapObj
});

const cards = Object.values(audit.cardRegistry || {});
const parallelCards = cards.filter(
  (c) => c.kind === 'disc_composed_parallel_trajectories' || String(c.id || '').includes('parallel_traj')
);

const census = parallelCards.map((c) =>
  checkParallelCard(
    {
      ...c,
      metrics: c.metrics || {},
      observedValues: c.observedValues
    },
    c.period
  )
);

const narrativeChecks = {
  schema: 'momentum.vague2c.narrativeClaimValueChecks.v1',
  summary: {
    parallelCards: census.length,
    pass: census.filter((r) => r.verdict === 'PASS').length,
    fail: census.filter((r) => r.verdict === 'FAIL').length,
    byFail: census
      .filter((r) => r.verdict === 'FAIL')
      .reduce((acc, r) => {
        for (const f of r.fails) acc[f] = (acc[f] || 0) + 1;
        return acc;
      }, {})
  },
  dipsFocus: census.filter((r) => /Dips/i.test(r.title)),
  rows: census
};

const temporalChecks = {
  schema: 'momentum.vague2c.temporalScopeChecks.v1',
  cases: census
    .filter(
      (r) =>
        /Hyperextension|Curl marteau/i.test(r.title) ||
        r.controls.temporalScopeDocumented === false ||
        /Fenêtre d’observation|contexte historique/i.test(r.body || '')
    )
    .map((r) => ({
      period: r.period,
      title: r.title,
      temporalScopeDocumented: r.controls.temporalScopeDocumented,
      bodyExcerpt: String(r.body || '').slice(0, 280),
      observationWindow: r.controls /* placeholder */,
      verdict: r.fails.includes('temporal_scope') ? 'FAIL' : 'PASS'
    }))
};

// Enrich temporal from live metrics
temporalChecks.cases = [];
for (const [period, list] of Object.entries(parallelLive)) {
  for (const d of list) {
    if (!/Hyperextension|Curl marteau|Dips/i.test(d.title || '')) continue;
    const beyond = Boolean(d.metrics?.observationBeyondPublication);
    const bodyOk =
      !beyond || /Fenêtre d’observation|contexte historique|période affichée/i.test(d.body || '');
    temporalChecks.cases.push({
      period,
      title: d.title,
      publicationWindow: d.metrics?.publicationWindow || null,
      observationWindow: d.metrics?.observationWindow || null,
      historicalContext: d.metrics?.historicalContext || null,
      observationBeyondPublication: beyond,
      proseDistinguishesWindows: bodyOk,
      verdict: beyond && !bodyOk ? 'FAIL' : 'PASS'
    });
  }
}

const multiOcc = {
  schema: 'momentum.vague2c.multiOccurrenceChecks.v1',
  cases: census
    .filter((r) => (r.controls.occurrenceIdentities || 0) >= 3)
    .map((r) => ({
      period: r.period,
      title: r.title,
      occurrenceCount: r.controls.occurrenceIdentities,
      twoPlacementWordingOk: r.controls.twoPlacementWordingOk,
      sessionCounts: r.controls.sessionCounts,
      bodyExcerpt: String(r.body || '').slice(0, 360),
      verdict: r.controls.twoPlacementWordingOk ? 'PASS' : 'FAIL'
    }))
};

// Prose requalification
const proseFindings = [];
for (const [period, p] of Object.entries(proseByPeriod)) {
  for (const f of p.findings || []) {
    const text = `${f.title || ''} ${f.body || ''} ${f.match || ''}`;
    let realDefect = f.realDefect;
    let requalification = null;
    if (f.id === 'personal_threshold_overclaim' || f.type === 'overclaim') {
      if (f.type === 'overclaim_negated' || f.realDefect === false) {
        realDefect = false;
        requalification = 'negation_or_abstention';
      } else if (/ne (?:permet|démontre|établit) pas|non démontré|non fiable/i.test(text)) {
        realDefect = false;
        requalification = 'negation_detected_in_export';
      }
    }
    if (/streak|pushPull|push.?pull/i.test(String(f.match || f.id || ''))) {
      realDefect = false;
      requalification = requalification || 'known_false_positive_pattern_family';
    }
    proseFindings.push({
      period,
      ...f,
      realDefect: realDefect !== false && f.type === 'overclaim' ? true : Boolean(realDefect),
      requalification
    });
  }
}

const proseAudit = {
  schema: 'momentum.vague2c.proseAuditRequalified.v1',
  summary: {
    findings: proseFindings.length,
    realDefects: proseFindings.filter((f) => f.realDefect === true).length,
    requalifiedFalsePositives: proseFindings.filter((f) => f.requalification).length
  },
  findings: proseFindings
};

// Before/after from 2B audit if present
let before2bCards = [];
try {
  const beforeAudit = JSON.parse(fs.readFileSync(path.join(BEFORE_2B, 'ANALYTICAL_AUDIT.json'), 'utf8'));
  before2bCards = Object.values(beforeAudit.cardRegistry || {}).filter(
    (c) => c.kind === 'disc_composed_parallel_trajectories'
  );
} catch {
  before2bCards = [];
}

const focusNames = /Dips|Curl marteau|Hyperextension|Tractions/i;
beforeAfter.focus = [];
for (const after of census.filter((r) => focusNames.test(r.title))) {
  const before = before2bCards.find(
    (b) => b.period === after.period && (b.title || '').split(':')[0] === after.title.split(':')[0]
  );
  beforeAfter.focus.push({
    period: after.period,
    titleAfter: after.title,
    titleBefore: before?.title || null,
    bodyAfter: after.body,
    bodyBefore: before?.body || null,
    observedValuesAfter: after.controls.totals,
    observedValuesBefore: (before?.observedValues || [])
      .filter((o) => /^slotWindowTotal:/.test(o.id || ''))
      .map((o) => ({ id: o.id, value: o.value })),
    verdictAfter: after.verdict
  });
}

const rootCause = {
  schema: 'momentum.vague2c.rootCauseCodeAudit.v1',
  fingerprint: fp,
  expectedFingerprint: EXPECTED_FP,
  fingerprintMatch: String(fp?.digest || fp || '').startsWith(EXPECTED_FP) || String(fp).includes(EXPECTED_FP),
  contradictions: [
    {
      id: 'dips_window_totals_fingerprint_vs_session_sum',
      symptoms: {
        '3m': { text: [528, 48], ov: [384, 360], extras: [447, 42] },
        '6m': { text: [975, 'non_chiffre'], ov: [612, 660] },
        '1y': { text: [1151, 1087], ov: [1187, 1087] }
      },
      producers: {
        textPath:
          'parallelTrajectoryComposition.js → trajBits / exactTotalsBit / proximityBit via trajectories[].recentReps (sessionFingerprint / extractWindowTotalReps)',
        observedValuesPath:
          'parallelTrajectoryComposition.js → slotPopulations.windowTotalReps (sum of sessionTotals / snapshot session reps)',
        claimsPath: 'buildAnalyticalAudit slimCard copies metrics.observedValues'
      },
      cause:
        'Narration used fingerprint window totals (or mean-as-total) while OV used occurrence session sums — two aggregations under the same prose label « total de fenêtre ».',
      fix:
        'trajBits, exactTotalsBit, proximityBit, meanReps narrative now read slotPopulations only; narrativeAuthority=slot_session_totals; prev fingerprint deltas omitted from body; population label occurrence_session_sum.',
      tests: {
        positive: 'composition publie les totaux de séances, pas le fingerprint recentReps',
        negative: 'FAIL si total de fenêtre du texte ≠ slotWindowTotal (528 vs 384, 48 vs 360)'
      }
    },
    {
      id: 'multi_occurrence_two_placement_template',
      cause: 'Hardcoded « Les deux emplacements » / pairBit for any composition size.',
      fix: 'occurrenceCount-aware wording; pairBit abstains for n>2.',
      tests: {
        positive: '3 occurrences : pas de « deux emplacements »',
        negative: 'FAIL wording deux emplacements si parallelCount > 2'
      }
    },
    {
      id: 'unjustified_allRising_progress_sentence',
      cause: 'allRising from fingerprint deltas → « Chacun progresse… » even under stability thesis.',
      fix: 'provenAllRising from early/late session means only; suppressed under habitual thesis.'
    },
    {
      id: 'temporal_obs_vs_publication',
      cause: 'obsStart/obsEnd from union of session dates could precede publication window without prose distinction.',
      fix: 'historicalContext + temporalScopeBit when observationBeyondPublication.'
    }
  ],
  validator: {
    file: 'claimAssertionIdentity.js#validateNarrativeAgainstObservedValues',
    auditWiring: 'buildAnalyticalAudit populationMetricChecks v2 with verificationStrength'
  }
};

const horizonSummary = {
  schema: 'momentum.vague2c.eightHorizonReplaySummary.v1',
  generatedAt: new Date().toISOString(),
  executionMode: 'instrumented_recompute',
  edition: analysisEditionKey(),
  fingerprint: fp,
  expectedFingerprint: EXPECTED_FP,
  schemaOk: validation?.schemaValidation?.ok ?? null,
  integrityOk: validation?.integrityValidation?.ok ?? null,
  integrityErrors: validation?.integrityValidation?.errors || [],
  cardCount: cards.length,
  claimCount: Object.keys(audit.claimRegistry || {}).length,
  parallelCardCount: parallelCards.length,
  censusPass: narrativeChecks.summary.pass,
  censusFail: narrativeChecks.summary.fail,
  populationMetricChecks: audit?.diagnostics?.populationMetricChecks?.counts || null,
  periodSummaries,
  elapsedMs: Date.now() - t0,
  performanceNote:
    'elapsedMs includes Node discovery+audit instrumentation; not equal to browser fluidité cost.'
};

const openIssues = {
  schema: 'momentum.vague2c.openIssues.v1',
  items: [
    ...(narrativeChecks.summary.fail
      ? [
          {
            severity: 'P0',
            id: 'remaining_parallel_narrative_fails',
            count: narrativeChecks.summary.fail,
            byFail: narrativeChecks.summary.byFail
          }
        ]
      : []),
    {
      severity: 'P1',
      id: 'browser_render_not_automated',
      note: 'Rendu navigateur non rejoué automatiquement dans ce script.'
    },
    {
      severity: 'info',
      id: 'mission3_untouched',
      note: 'Mission 3 non rouverte / non signée.'
    }
  ]
};

const hyperextensionHorizons = {};
for (const [period, list] of Object.entries(parallelLive)) {
  const h = list.find((d) => /Hyperextension/i.test(d.title || ''));
  if (h) {
    hyperextensionHorizons[period] = {
      title: h.title,
      body: h.body,
      observationWindow: h.metrics?.observationWindow,
      publicationWindow: h.metrics?.publicationWindow,
      habitualLevel: h.metrics?.habitualLevel
    };
  }
}

fs.writeFileSync(path.join(OUT, 'ANALYTICAL_AUDIT.json'), JSON.stringify(audit));
fs.writeFileSync(path.join(OUT, 'ANALYTICAL_AUDIT.validation.json'), JSON.stringify(validation, null, 2));
fs.writeFileSync(path.join(OUT, 'eight-period-export.json'), JSON.stringify(eight));
fs.writeFileSync(path.join(OUT, 'EIGHT_HORIZON_REPLAY_SUMMARY.json'), JSON.stringify(horizonSummary, null, 2));
fs.writeFileSync(path.join(OUT, 'ROOT_CAUSE_CODE_AUDIT.json'), JSON.stringify(rootCause, null, 2));
fs.writeFileSync(
  path.join(OUT, 'PARALLEL_CARDS_CENSUS.json'),
  JSON.stringify(
    {
      schema: 'momentum.vague2c.parallelCardsCensus.v1',
      count: census.length,
      pass: narrativeChecks.summary.pass,
      fail: narrativeChecks.summary.fail,
      rows: census
    },
    null,
    2
  )
);
fs.writeFileSync(path.join(OUT, 'NARRATIVE_CLAIM_VALUE_CHECKS.json'), JSON.stringify(narrativeChecks, null, 2));
fs.writeFileSync(path.join(OUT, 'TEMPORAL_SCOPE_CHECKS.json'), JSON.stringify(temporalChecks, null, 2));
fs.writeFileSync(path.join(OUT, 'MULTI_OCCURRENCE_CHECKS.json'), JSON.stringify(multiOcc, null, 2));
fs.writeFileSync(path.join(OUT, 'PROSE_AUDIT_REQUALIFIED.json'), JSON.stringify(proseAudit, null, 2));
fs.writeFileSync(
  path.join(OUT, 'BEFORE_AFTER_FULL_TEXTS.json'),
  JSON.stringify(
    {
      schema: 'momentum.vague2c.beforeAfterFullTexts.v1',
      compareAgainst: 'vague-2b',
      hyperextensionByHorizon: hyperextensionHorizons,
      focus: beforeAfter.focus,
      dipsCurlHyperTractionsLive: Object.fromEntries(
        Object.entries(parallelLive).map(([p, list]) => [
          p,
          list.filter((d) => focusNames.test(d.title || ''))
        ])
      )
    },
    null,
    2
  )
);
fs.writeFileSync(path.join(OUT, 'OPEN_ISSUES.json'), JSON.stringify(openIssues, null, 2));
fs.writeFileSync(path.join(OUT, 'period-summaries.json'), JSON.stringify(periodSummaries, null, 2));
fs.writeFileSync(path.join(OUT, 'PARALLEL_CASES_LIVE.json'), JSON.stringify(parallelLive, null, 2));

for (const name of [
  'EIGHT_HORIZON_REPLAY_SUMMARY.json',
  'ROOT_CAUSE_CODE_AUDIT.json',
  'PARALLEL_CARDS_CENSUS.json',
  'NARRATIVE_CLAIM_VALUE_CHECKS.json',
  'TEMPORAL_SCOPE_CHECKS.json',
  'MULTI_OCCURRENCE_CHECKS.json',
  'PROSE_AUDIT_REQUALIFIED.json',
  'BEFORE_AFTER_FULL_TEXTS.json',
  'OPEN_ISSUES.json'
]) {
  fs.copyFileSync(path.join(OUT, name), path.join(OUT, 'chatgpt-pack', name));
}

console.log('DONE', {
  integrityOk: horizonSummary.integrityOk,
  cards: horizonSummary.cardCount,
  parallel: census.length,
  censusPass: narrativeChecks.summary.pass,
  censusFail: narrativeChecks.summary.fail,
  elapsedMs: horizonSummary.elapsedMs,
  fp
});
