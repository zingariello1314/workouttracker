/**
 * Convergence qualitative — Vague 2B
 * Rejeu instrumenté 8 horizons sur LIVE_INPUTS (cible historique 52cff6af).
 * Usage: npx vite-node scripts/qualite-convergence-vague2-replay.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { analysisEditionKey } from '../src/utils/sport/analysisEdition.js';
import { snapshotFingerprint } from '../src/utils/sport/analysisEnvironmentDossier.js';
import {
  buildAnalyticalAudit,
  validateAnalyticalAudit
} from '../src/utils/sport/evaluation/buildAnalyticalAudit.js';
import {
  REPLAY_PERIODS,
  windowFor
} from '../src/utils/sport/evaluation/incrementalP6Replay.js';
import { buildPeriodDiscoveryBundle } from '../src/utils/sport/recapPeriodDiscoveries.js';
import { insightsFromP6 } from '../src/utils/sport/p6Publication.js';
import { buildPeriodAuditDossier } from '../src/utils/sport/analysisPeriodExport.js';
import { runSemanticSportingChecks } from '../src/utils/sport/evaluation/semanticSportingChecks.js';
import { compareSemanticEditions } from '../src/utils/sport/evaluation/semanticEditionCompare.js';
import { auditInsightsProse } from '../src/utils/sport/editorialProseGuard.js';
import { classifyUnderexplorationRelation } from '../src/utils/sport/evaluation/underexplorationClassify.js';
import { exerciseDatabase } from '../src/data/exerciseDatabase.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIVE_PATH = path.join(
  root,
  'diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json'
);
const BACKUP_PATH = path.join(
  root,
  'diagnostics/l1e-backup-2026-12-09-ro/momentum-sport-backup-2026-12-09.json'
);
const BEFORE_UI_AUDIT = path.join(
  process.env.USERPROFILE || process.env.HOME || '',
  'Downloads',
  'momentum-ANALYTICAL_AUDIT-p8-open-v3-2026-12-10T07-45-28-090Z.json'
);
const BEFORE_M3_AUDIT = path.join(
  root,
  'diagnostics/m3-qual-audit-2026-12-09/analytical-audit.json'
);
const OUT_DIR = path.join(root, 'diagnostics/qualite-convergence-2026-12-10/vague-2b');
const PACK_DIR = path.join(OUT_DIR, 'chatgpt-pack');
const EXPECTED_UI_DIGEST = '52cff6af';
const EXPECTED_LIVE_CALC_DIGEST = 'a58e35de'; // digest réellement obtenu sur ce pack + challenges backup
const ANALYSIS_END = process.env.VAGUE2_END || '2026-12-10';

function nameMapFromPack(pack) {
  const map = new Map();
  const raw = pack?.identities?.nameMap || pack?.identities?.exerciseNameMap || {};
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw)) {
      if (v) map.set(String(k), String(v));
    }
  }
  return (id) => {
    const key = String(id);
    if (map.has(key)) return map.get(key);
    const db = exerciseDatabase?.[key];
    return db?.name || '';
  };
}

function firstLast(reps) {
  const dates = Object.keys(reps || {})
    .map((k) => String(k).slice(0, 10))
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  return { first: dates[0] || '2026-01-01', last: dates[dates.length - 1] || null };
}

function slimCard(c) {
  return {
    id: c.id || null,
    kind: c.kind || null,
    title: c.title || null,
    body: c.body || null,
    period: c.period || c.horizon || null,
    disposition: c.disposition || c.p6Disposition || null,
    confidence: c.confidence ?? null,
    metrics: c.metrics || null,
    claims: c.claims || c.claimIds || null,
    evidence: c.evidence || c.proof || null,
    mechanism: c.mechanism || c.primaryMechanism || null,
    occurrenceId: c.occurrenceId || c.metrics?.occurrenceId || null,
    exerciseId: c.exerciseId || c.metrics?.exerciseId || null,
    exerciseName: c.exerciseName || c.metrics?.exerciseName || null
  };
}

function pickByRe(cards, re, horizon = null) {
  return cards.filter(
    (c) =>
      re.test(`${c.title || ''} ${c.body || ''}`) &&
      (!horizon || c.period === horizon || c.horizon === horizon)
  );
}

function classifyRelationRow(row) {
  return classifyUnderexplorationRelation(row);
}

function extractHoldouts(cards) {
  const curl = pickByRe(cards, /\bcurl\b/i).slice(0, 20);
  const dips = pickByRe(cards, /\bdips?\b/i).slice(0, 20);
  const tractions = pickByRe(cards, /traction|chin[- ]?up|pull[- ]?up/i).slice(0, 20);
  return {
    C01_curl: {
      count: curl.length,
      cards: curl.map(slimCard),
      notes:
        'Holdout: même nom possible sur créneaux distincts — vérifier non-fusion destructive et relation pertinente.'
    },
    C04_dips: {
      count: dips.length,
      cards: dips.map(slimCard),
      notes:
        'Holdout: distinguer exception isolée vs baisse durable; stabilité vs transformation.'
    },
    C05_tractions: {
      count: tractions.length,
      cards: tractions.map(slimCard),
      notes:
        'Holdout: pronation/supination/variantes — similarité de nom ≠ équivalence sportive.'
    }
  };
}

function buildBeforeAfterCases(afterCards, beforeAudit) {
  const beforeCards = Object.values(beforeAudit?.cardRegistry || {}).map((c) => ({
    ...c,
    period: c.period || c.horizon
  }));
  const topics = [
    { id: 'hyperextension', re: /hyperextension/i },
    { id: 'durees_7j', re: /minute|durée|densité|séance.*(longue|courte)|chronométr/i, horizon: '7d' },
    { id: 'jalon_100h', re: /100\s*h|cent heures|heures cumul/i },
    { id: 'aujourd_hui', re: /./, horizon: 'today' },
    { id: 'sommeil', re: /sommeil|nuit|deep|profond/i },
    { id: 'triceps', re: /triceps/i },
    { id: 'curl', re: /\bcurl\b/i },
    { id: 'dips', re: /\bdips?\b/i },
    { id: 'tractions', re: /traction|chin[- ]?up|pull[- ]?up/i },
    { id: 'mollets', re: /mollet/i }
  ];
  const out = {};
  for (const t of topics) {
    const before = pickByRe(beforeCards, t.re, t.horizon || null).slice(0, 12).map(slimCard);
    const after = pickByRe(afterCards, t.re, t.horizon || null).slice(0, 12).map(slimCard);
    out[t.id] = {
      beforeCount: before.length,
      afterCount: after.length,
      before,
      after
    };
  }
  // today priority titles specifically
  out.aujourd_hui_priority = {
    before: beforeCards
      .filter((c) => (c.period === 'today' || c.horizon === 'today') && (c.disposition === 'priority' || c._role === 'priority'))
      .slice(0, 15)
      .map(slimCard),
    after: afterCards
      .filter((c) => (c.period === 'today' || c.horizon === 'today') && (c.disposition === 'priority' || c.p6Disposition === 'priority'))
      .slice(0, 15)
      .map(slimCard)
  };
  return out;
}

function gitIdentity() {
  try {
    const head = execSync('git rev-parse HEAD', { cwd: root, encoding: 'utf8' }).trim();
    const status = execSync('git status -sb', { cwd: root, encoding: 'utf8' }).trim();
    const diffStat = execSync('git diff --stat -- src/utils/sport/', {
      cwd: root,
      encoding: 'utf8'
    }).trim();
    return { head, statusShort: status.split('\n')[0], sportDiffStat: diffStat };
  } catch (e) {
    return { head: null, error: String(e?.message || e) };
  }
}

if (!fs.existsSync(LIVE_PATH)) {
  console.error('LIVE_INPUTS introuvable:', LIVE_PATH);
  process.exit(1);
}

const pack = JSON.parse(fs.readFileSync(LIVE_PATH, 'utf8'));
const sources = pack.sources || {};
const program = pack.program || null;
const garmin = pack.garmin || null;
const nameMapObj = pack.identities?.nameMap || pack.identities?.exerciseNameMap || {};

const enduranceBase =
  sources.enduranceData && typeof sources.enduranceData === 'object'
    ? { ...sources.enduranceData }
    : {};

let challengesSource = 'live.sources.challenges';
let challenges = sources.challenges ?? enduranceBase.challenges ?? null;
if (challenges == null || (Array.isArray(challenges) && challenges.length === 0)) {
  if (fs.existsSync(BACKUP_PATH)) {
    const bak = JSON.parse(fs.readFileSync(BACKUP_PATH, 'utf8'));
    const bakCh = bak?.data?.enduranceData?.challenges;
    if (Array.isArray(bakCh) && bakCh.length) {
      challenges = bakCh;
      challengesSource = 'backup.data.enduranceData.challenges';
    }
  }
}
if (challenges) enduranceBase.challenges = challenges;

const snapshot = {
  reps: sources.reps || {},
  checkedExercises: sources.checkedExercises || {},
  exerciseWeights: sources.exerciseWeights || {},
  exerciseSetLogs: sources.exerciseSetLogs || {},
  enduranceData: enduranceBase,
  manualSleepByDate: sources.manualSleepByDate || {},
  challenges: challenges || {},
  sessionDurations: sources.sessionDurations || {},
  sessionFeedbacks: sources.sessionFeedbacks || {},
  activeProgram: program,
  garminData: garmin,
  nameMap: nameMapObj,
  analyticalMemory: pack.memoryInitial || null
};

const { first, last } = firstLast(snapshot.reps);
const end = ANALYSIS_END;
const getName = nameMapFromPack(pack);

const fp = snapshotFingerprint(snapshot, {
  activeProgram: program,
  garminData: garmin,
  nameMap: nameMapObj
});

console.log('[vague2] fingerprint', fp.digest, {
  expectedUi: EXPECTED_UI_DIGEST,
  expectedLiveCalc: EXPECTED_LIVE_CALC_DIGEST,
  matchUi: fp.digest === EXPECTED_UI_DIGEST,
  matchLiveCalc: fp.digest === EXPECTED_LIVE_CALC_DIGEST,
  challengeKeys: fp.challengeKeys,
  challengesSource,
  nameMapSize: fp.nameMapSize,
  end,
  lastSession: last
});

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(PACK_DIR, { recursive: true });

const eightPeriodExport = {
  schema: 'momentum.analysisEightPeriodExport.v1',
  capturedAt: new Date().toISOString(),
  complete: false,
  periods: {},
  comparisons: {},
  unavailable: [],
  provenance: 'qualite_convergence_vague2_instrumented_recompute',
  executionMode: 'instrumented_recompute'
};

const periodSummaries = {};
const priorityByPeriod = {};
const reasoningByPeriod = {};
const proseByPeriod = {};
const tAll = Date.now();
let primaryInsights = null;
let primaryP6 = null;
let primaryBundle = null;

for (const period of REPLAY_PERIODS) {
  const window = windowFor(period, end, first);
  const t0 = Date.now();
  const discoveryBundle = buildPeriodDiscoveryBundle({
    snapshot,
    period,
    window,
    getExerciseNameById: getName,
    activeProgram: program,
    garminData: garmin,
    analyticalMemory: pack.memoryInitial || null
  });
  const ms = Date.now() - t0;
  const p6Period = discoveryBundle.p6 || null;
  const insightsPeriod = insightsFromP6(p6Period, { period });
  const proseAudit = auditInsightsProse(insightsPeriod || {});
  proseByPeriod[period] = {
    cardCount: proseAudit.cardCount,
    issueCount: proseAudit.issueCount,
    findings: (proseAudit.findings || []).slice(0, 40)
  };
  const auditBundle = {
    recapAssessment: {
      insights: insightsPeriod,
      periodDiscoveries: {
        p6: p6Period,
        all: discoveryBundle.all || [],
        selected: discoveryBundle.selected || [],
        dropped: discoveryBundle.dropped || []
      },
      insightsPublication: { status: 'ready', period }
    }
  };
  const dossier = buildPeriodAuditDossier({
    requestedPeriod: period,
    requestedWindow: window,
    bundle: auditBundle,
    provenance: 'computed_not_rendered',
    snapshot,
    timings: { ms }
  });
  eightPeriodExport.periods[period] = dossier;
  if (period === '7d') {
    primaryInsights = insightsPeriod;
    primaryP6 = p6Period;
    primaryBundle = discoveryBundle;
  }
  const prioCards = dossier?.userAccessible?.priority || [];
  const reserveCards = dossier?.userAccessible?.reserve || [];
  const all = discoveryBundle.all || [];
  const selected = discoveryBundle.selected || [];
  const dropped = discoveryBundle.dropped || [];
  periodSummaries[period] = {
    window,
    ms,
    candidates: all.length,
    distinctConclusions: new Set(all.map((c) => c.occurrenceId || c.id || c.kind)).size,
    admissible: selected.length + dropped.filter((d) => d?.disposition === 'reserve').length,
    selected: selected.length,
    accessible: prioCards.length + reserveCards.length,
    priority: prioCards.length,
    reserve: reserveCards.length,
    dropped: dropped.length,
    publicationStatus: dossier?.registry?.publicationReconciliation || null,
    finalCatalog: dossier?.registry?.finalCatalogReconciliation || null,
    provenance: dossier?.provenance || null,
    dom: 'not_verified_in_node_replay'
  };
  priorityByPeriod[period] = {
    priority: prioCards.map(slimCard),
    reserveTop: reserveCards.slice(0, 20).map(slimCard)
  };
  const underex = p6Period?.underexploration || discoveryBundle?.underexploration || null;
  const rows = underex?.coverageMatrix?.rows || underex?.rows || [];
  reasoningByPeriod[period] = {
    underexplorationPresent: Boolean(underex),
    relations: rows.map((r) => ({
      relation: r.relation || r.id || r.name,
      classification: classifyRelationRow(r),
      rawStatus: r.status || r.result || r.state || null
    })),
    hypothesisTrace: (p6Period?.reasoningTrace || p6Period?.hypothesisTrace || null) && {
      keys: Object.keys(p6Period.reasoningTrace || p6Period.hypothesisTrace || {}).slice(0, 40)
    }
  };
  console.log(
    `[${period}] candidates=${all.length} selected=${selected.length} prio=${prioCards.length} reserve=${reserveCards.length} proseIssues=${proseAudit.issueCount} (${ms}ms)`
  );
}
eightPeriodExport.complete = REPLAY_PERIODS.every((p) => Boolean(eightPeriodExport.periods[p]));

const insights = primaryInsights;
const p6 = primaryP6;

const audit = buildAnalyticalAudit({
  eightPeriodExport,
  insights,
  measure: null,
  p6,
  snapshot,
  activeProgram: program,
  memorySummary: pack.memoryInitial || null,
  underexploration: p6?.underexploration || null,
  currentPeriod: '7d',
  computedAt: new Date().toISOString()
});

const validation = validateAnalyticalAudit(audit);
const allCards = Object.values(audit.cardRegistry || {}).map((c) => ({
  ...c,
  horizon: c.period || c.horizon,
  period: c.period || c.horizon
}));
const semanticSport = runSemanticSportingChecks(allCards);
const proseAggregate = {
  periods: proseByPeriod,
  totals: Object.values(proseByPeriod).reduce(
    (acc, p) => {
      acc.cardCount += p.cardCount || 0;
      acc.issueCount += p.issueCount || 0;
      return acc;
    },
    { cardCount: 0, issueCount: 0 }
  )
};

let beforeAuditPath = null;
let beforeAudit = null;
let beforeLabel = null;
if (fs.existsSync(BEFORE_UI_AUDIT)) {
  beforeAuditPath = BEFORE_UI_AUDIT;
  beforeAudit = JSON.parse(fs.readFileSync(BEFORE_UI_AUDIT, 'utf8'));
  beforeLabel = 'ui-export-2026-12-10-52cff6af-observational';
} else if (fs.existsSync(BEFORE_M3_AUDIT)) {
  beforeAuditPath = BEFORE_M3_AUDIT;
  beforeAudit = JSON.parse(fs.readFileSync(BEFORE_M3_AUDIT, 'utf8'));
  beforeLabel = 'm3-qual-audit-pre-wave1';
}

let semanticCompare = null;
if (beforeAudit) {
  semanticCompare = compareSemanticEditions({
    before: beforeAudit,
    after: audit,
    labelBefore: beforeLabel,
    labelAfter: 'vague2-instrumented-recompute'
  });
}

const cases = beforeAudit
  ? buildBeforeAfterCases(allCards, beforeAudit)
  : { note: 'before audit missing', afterOnly: buildBeforeAfterCases(allCards, { cardRegistry: {} }) };
const holdouts = extractHoldouts(allCards);

const git = gitIdentity();
const population = audit?.diagnostics?.populationMetricChecks || null;
const exportIncompleteReasons = [];
if (!eightPeriodExport.complete) exportIncompleteReasons.push('missing_period_dossier');
for (const p of REPLAY_PERIODS) {
  const d = eightPeriodExport.periods[p];
  if (!d) exportIncompleteReasons.push(`period_absent:${p}`);
  else if (!d.userAccessible) exportIncompleteReasons.push(`userAccessible_absent:${p}`);
}
exportIncompleteReasons.push('dom_not_verified');
const exportContract = {
  expectedPeriods: REPLAY_PERIODS,
  periodsPresent: REPLAY_PERIODS.filter((p) => Boolean(eightPeriodExport.periods[p])),
  cardsPresent: allCards.length > 0,
  claimsPresent: Object.keys(audit.claimRegistry || {}).length > 0,
  runFingerprint: fp.digest,
  computationStatus: 'computed',
  publicationStatus: 'computed_not_rendered',
  domVerified: false,
  completeFlag: eightPeriodExport.complete,
  incompleteWarningReasons: exportIncompleteReasons,
  note:
    'complete=true signifie dossiers 8 périodes calculés. L’avertissement DOM reste légitime si aucune vérification navigateur.'
};

const summary = {
  schema: 'momentum.qualiteConvergence.vague2b.summary.v1',
  generatedAt: new Date().toISOString(),
  executionMode: 'instrumented_recompute',
  git,
  edition: analysisEditionKey(),
  expectedUiDigest: EXPECTED_UI_DIGEST,
  expectedLiveCalcDigest: EXPECTED_LIVE_CALC_DIGEST,
  fingerprint: fp,
  digestMatchUi: fp.digest === EXPECTED_UI_DIGEST,
  digestMatchLiveCalc: fp.digest === EXPECTED_LIVE_CALC_DIGEST,
  comparisonMode:
    fp.digest === EXPECTED_UI_DIGEST
      ? 'controlled_same_fingerprint'
      : 'observational_vs_ui_edition_controlled_vs_live_calc_baseline',
  challengesSource,
  end,
  first,
  lastSessionInReps: last,
  elapsedMs: Date.now() - tAll,
  periodSummaries,
  schemaOk: validation?.schemaValidation?.ok ?? validation?.ok ?? null,
  integrityOk: validation?.integrityValidation?.ok ?? null,
  cardCount:
    validation?.counts?.cards ?? Object.keys(audit.cardRegistry || {}).length,
  claimCount:
    validation?.counts?.claims ?? Object.keys(audit.claimRegistry || {}).length,
  populationMetricChecks: population?.counts || population || null,
  proseAuditTotals: proseAggregate.totals,
  semanticSportingChecks: semanticSport.counts,
  semanticSportingFails: (semanticSport.fails || []).slice(0, 40),
  semanticCompareClasses: semanticCompare?.classes || null,
  beforeAuditPath,
  beforeLabel,
  exportContract,
  underexplorationSample7d: reasoningByPeriod['7d'] || null
};

// Sleep probe: nights with very low deep sleep
function probeAtypicalSleep() {
  const metrics = garmin?.dailyMetrics || {};
  const hits = [];
  for (const [ymd, day] of Object.entries(metrics)) {
    const sleep = day?.sleep || day?.dailySleepDTO || null;
    if (!sleep) continue;
    const deep =
      sleep.deepSleep ??
      sleep.deep ??
      sleep.deepSleepSeconds ??
      sleep.deepSleepDuration ??
      null;
    const total = sleep.duration ?? sleep.totalSleep ?? sleep.sleepTimeSeconds ?? null;
    const deepNum = typeof deep === 'number' ? deep : null;
    if (deepNum != null && deepNum > 0 && deepNum <= 5) {
      hits.push({ ymd, deep, total, rawKeys: Object.keys(sleep).slice(0, 20) });
    }
    // also minutes already
    if (typeof deep === 'number' && deep > 5 && deep <= 5 * 60 && deep % 1 === 0) {
      // could be seconds=2..300 -> if 120 seconds = 2 min
    }
  }
  // also search cards
  const sleepCards = pickByRe(allCards, /sommeil|profond|deep/i).map(slimCard);
  return { atypicalDeepCandidates: hits.slice(0, 30), sleepCards: sleepCards.slice(0, 20) };
}

const sleepProbe = probeAtypicalSleep();

const openIssues = [];
if (!summary.digestMatchUi) {
  openIssues.push({
    id: 'F_SNAP_DIGEST',
    severity: 'info',
    blocking: false,
    cause:
      'Le fingerprint UI Dec10 (52cff6af) n’est pas reproduit à l’identique depuis LIVE_INPUTS; digest calculé aligné sur baseline a58e35de.',
    impact: 'Comparaison avant/après vs édition UI = observationnelle; vs baseline live = contrôlée.'
  });
}
if ((population?.counts?.not_evaluated ?? 0) > 0 && (population?.counts?.pass ?? 0) === 0) {
  openIssues.push({
    id: 'F11',
    severity: 'high',
    blocking: true,
    cause: 'populationMetricChecks restent not_evaluated sur le lot',
    impact: 'Validateurs sémantiques population non exécutés sur le vrai lot',
    evidence: population?.counts || null
  });
}
if (proseAggregate.totals.cardCount === 0) {
  openIssues.push({
    id: 'F11_PROSE',
    severity: 'medium',
    blocking: false,
    cause: 'proseAudit cardCount agrégé 0 inattendu',
    evidence: proseAggregate.totals
  });
}
exportIncompleteReasons
  .filter((r) => r !== 'dom_not_verified')
  .forEach((r) =>
    openIssues.push({
      id: 'F13',
      severity: 'medium',
      blocking: false,
      cause: r
    })
  );
openIssues.push({
  id: 'F13_DOM',
  severity: 'low',
  blocking: false,
  cause: 'DOM non vérifié dans le rejeu Node',
  impact: 'Avertissement export incomplet légitime si le contrat exige DOM',
  reserve: 'acceptable_si_explicite'
});

const editorialChanges = {
  wave1MechanismsInScope: [
    'minutesMostlyChallenge',
    'hoursMilestoneCoverageProof',
    'todayHistoricalDemote',
    'grammarAgreement',
    'parallelTrajectoryNameClusterHabitual'
  ],
  semanticCompareClasses: semanticCompare?.classes || null,
  sampleTitleShifts: (semanticCompare?.samples || semanticCompare?.examples || []).slice?.(0, 30) || null
};

fs.writeFileSync(path.join(OUT_DIR, 'ANALYTICAL_AUDIT.json'), JSON.stringify(audit, null, 2));
fs.writeFileSync(
  path.join(OUT_DIR, 'ANALYTICAL_AUDIT.validation.json'),
  JSON.stringify(validation, null, 2)
);
fs.writeFileSync(path.join(OUT_DIR, 'eight-period-export.json'), JSON.stringify(eightPeriodExport));
fs.writeFileSync(path.join(OUT_DIR, 'priority-by-period.json'), JSON.stringify(priorityByPeriod, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'period-summaries.json'), JSON.stringify(periodSummaries, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'reasoning-by-period.json'), JSON.stringify(reasoningByPeriod, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'semantic-sporting-checks.json'), JSON.stringify(semanticSport, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'semantic-compare.json'), JSON.stringify(semanticCompare, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'prose-audit-by-period.json'), JSON.stringify(proseAggregate, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'sleep-probe.json'), JSON.stringify(sleepProbe, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'SUMMARY.json'), JSON.stringify(summary, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'SNAPSHOT_REF.json'), JSON.stringify({
  livePath: LIVE_PATH,
  challengesSource,
  fingerprint: fp,
  end,
  first,
  last,
  programId: program?.id || program?.programId || null,
  memoryPresent: Boolean(pack.memoryInitial),
  sourceKeyCounts: {
    reps: Object.keys(snapshot.reps || {}).length,
    checked: Object.keys(snapshot.checkedExercises || {}).length,
    weights: Object.keys(snapshot.exerciseWeights || {}).length,
    setLogs: Object.keys(snapshot.exerciseSetLogs || {}).length,
    garminDays: Object.keys(garmin?.dailyMetrics || {}).length
  }
}, null, 2));

// ChatGPT pack
fs.writeFileSync(path.join(PACK_DIR, 'SUMMARY.json'), JSON.stringify(summary, null, 2));
fs.writeFileSync(path.join(PACK_DIR, 'BEFORE_AFTER_CASES.json'), JSON.stringify(cases, null, 2));
fs.writeFileSync(path.join(PACK_DIR, 'EIGHT_PERIOD_COUNTS.json'), JSON.stringify(periodSummaries, null, 2));
fs.writeFileSync(path.join(PACK_DIR, 'HOLDOUT_EVALUATION.json'), JSON.stringify(holdouts, null, 2));
fs.writeFileSync(path.join(PACK_DIR, 'REASONING_COVERAGE.json'), JSON.stringify(reasoningByPeriod, null, 2));
fs.writeFileSync(
  path.join(PACK_DIR, 'SEMANTIC_VALIDATION.json'),
  JSON.stringify(
    {
      sporting: semanticSport.counts,
      sportingFails: (semanticSport.fails || []).slice(0, 50),
      population: population,
      prose: proseAggregate.totals,
      exportContract
    },
    null,
    2
  )
);
fs.writeFileSync(path.join(PACK_DIR, 'EDITORIAL_CHANGES.json'), JSON.stringify(editorialChanges, null, 2));
fs.writeFileSync(path.join(PACK_DIR, 'OPEN_ISSUES.json'), JSON.stringify(openIssues, null, 2));

console.log('[vague2] done', {
  digest: fp.digest,
  cards: summary.cardCount,
  claims: summary.claimCount,
  elapsedMs: summary.elapsedMs,
  proseCards: proseAggregate.totals.cardCount,
  proseIssues: proseAggregate.totals.issueCount,
  semanticFails: semanticSport.counts?.fail,
  population: population?.counts || population,
  openIssues: openIssues.map((i) => i.id)
});

