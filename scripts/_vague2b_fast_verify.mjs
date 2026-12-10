import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildPeriodDiscoveryBundle } from '../src/utils/sport/recapPeriodDiscoveries.js';
import { insightsFromP6 } from '../src/utils/sport/p6Publication.js';
import {
  buildAnalyticalAudit,
  validateAnalyticalAudit
} from '../src/utils/sport/evaluation/buildAnalyticalAudit.js';
import { buildPeriodAuditDossier } from '../src/utils/sport/analysisPeriodExport.js';
import { windowFor } from '../src/utils/sport/evaluation/incrementalP6Replay.js';
import { exerciseDatabase } from '../src/data/exerciseDatabase.js';
import { auditInsightsProse } from '../src/utils/sport/editorialProseGuard.js';
import { classifyUnderexplorationRelation } from '../src/utils/sport/evaluation/underexplorationClassify.js';
import { snapshotFingerprint } from '../src/utils/sport/analysisEnvironmentDossier.js';
import { analysisEditionKey } from '../src/utils/sport/analysisEdition.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'diagnostics/qualite-convergence-2026-12-10/vague-2b');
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
const eight = {
  schema: 'momentum.analysisEightPeriodExport.v1',
  periods: {},
  complete: false,
  executionMode: 'instrumented_recompute',
  provenance: 'vague2b_final'
};
const periodSummaries = {};
const reasoningByPeriod = {};
const proseByPeriod = {};
const parallelCases = {};
let primaryInsights = null;
let primaryP6 = null;
const t0 = Date.now();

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
  proseByPeriod[period] = { cardCount: prose.cardCount, issueCount: prose.issueCount, findings: prose.findings };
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
    reserve: (dossier.userAccessible?.reserve || []).length,
    publicationStatus: dossier?.registry?.publicationReconciliation || null
  };
  const rows = primaryP6?.underexploration?.coverageMatrix?.rows || bundle.p6?.underexploration?.coverageMatrix?.rows || [];
  reasoningByPeriod[period] = {
    relations: (bundle.p6?.underexploration?.coverageMatrix?.rows || []).map((r) => ({
      relation: r.relation,
      rawStatus: r.status,
      classification: classifyUnderexplorationRelation(r),
      methodExecuted: r.methodExecuted || null,
      abstentionReason: r.abstentionReason || null,
      candidatesExamined: r.candidatesExamined ?? null
    }))
  };
  const parallels = (bundle.all || [])
    .map((r) => r.discovery || r)
    .filter((d) => d.kind === 'disc_composed_parallel_trajectories');
  parallelCases[period] = parallels
    .filter((d) => /Hyperextension|^Dips|Tractions pronation|Curl|Kickbacks/i.test(d.title || ''))
    .map((d) => ({
      title: d.title,
      body: d.body,
      id: d.id,
      habitualLevel: d.metrics?.habitualLevel || null,
      slotPopulations: d.metrics?.slotPopulations || null,
      observedValues: d.metrics?.observedValues || null,
      subjects: d.metrics?.parallelSubjects || null
    }));
  console.log(
    `[${period}] ${Date.now() - t}ms cand=${periodSummaries[period].candidates} parallelInterest=${parallelCases[period].length}`
  );
  for (const p of parallelCases[period].slice(0, 3)) {
    console.log('  ', p.title);
    console.log(
      '   slots',
      (p.slotPopulations || []).map((s) => `${s.subject}:${s.sessionCount}@${s.meanPerSession}`)
    );
  }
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
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.join(OUT, 'chatgpt-pack'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'ANALYTICAL_AUDIT.json'), JSON.stringify(audit));
fs.writeFileSync(path.join(OUT, 'ANALYTICAL_AUDIT.validation.json'), JSON.stringify(validation, null, 2));
fs.writeFileSync(path.join(OUT, 'eight-period-export.json'), JSON.stringify(eight));
const summary = {
  schema: 'momentum.qualiteConvergence.vague2b.summary.v1',
  generatedAt: new Date().toISOString(),
  executionMode: 'instrumented_recompute',
  edition: analysisEditionKey(),
  fingerprint: fp,
  schemaOk: validation?.schemaValidation?.ok ?? null,
  integrityOk: validation?.integrityValidation?.ok ?? null,
  integrityErrors: validation?.integrityValidation?.errors || [],
  cardCount: Object.keys(audit.cardRegistry || {}).length,
  claimCount: Object.keys(audit.claimRegistry || {}).length,
  divergences: validation?.counts?.divergences ?? null,
  populationMetricChecks: audit?.diagnostics?.populationMetricChecks?.counts || null,
  proseAuditTotals: Object.values(proseByPeriod).reduce(
    (a, p) => ({ cardCount: a.cardCount + p.cardCount, issueCount: a.issueCount + p.issueCount }),
    { cardCount: 0, issueCount: 0 }
  ),
  periodSummaries,
  elapsedMs: Date.now() - t0,
  underexplorationSample7d: reasoningByPeriod['7d'] || null
};
fs.writeFileSync(path.join(OUT, 'SUMMARY.json'), JSON.stringify(summary, null, 2));
fs.writeFileSync(path.join(OUT, 'period-summaries.json'), JSON.stringify(periodSummaries, null, 2));
fs.writeFileSync(path.join(OUT, 'reasoning-by-period.json'), JSON.stringify(reasoningByPeriod, null, 2));
fs.writeFileSync(path.join(OUT, 'prose-audit-by-period.json'), JSON.stringify({ periods: proseByPeriod }, null, 2));
fs.writeFileSync(path.join(OUT, 'PARALLEL_CASES_LIVE.json'), JSON.stringify(parallelCases, null, 2));
console.log('DONE', {
  integrityOk: summary.integrityOk,
  divergences: summary.divergences,
  cards: summary.cardCount,
  elapsedMs: summary.elapsedMs
});
