/**
 * Q02 — rejeu read-only fin 2026-12-11 (mêmes sources LIVE_INPUTS que 2C).
 * N’écrit que sous diagnostics/.../vague-q02/ — aucune mutation IndexedDB.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { snapshotFingerprint } from '../src/utils/sport/analysisEnvironmentDossier.js';
import {
  buildAnalyticalAudit,
  validateAnalyticalAudit
} from '../src/utils/sport/evaluation/buildAnalyticalAudit.js';
import { windowFor } from '../src/utils/sport/evaluation/incrementalP6Replay.js';
import { buildPeriodDiscoveryBundle } from '../src/utils/sport/recapPeriodDiscoveries.js';
import { insightsFromP6 } from '../src/utils/sport/p6Publication.js';
import { buildPeriodAuditDossier } from '../src/utils/sport/analysisPeriodExport.js';
import { exerciseDatabase } from '../src/data/exerciseDatabase.js';
import { analysisEditionKey } from '../src/utils/sport/analysisEdition.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'diagnostics/qualite-convergence-2026-12-10/vague-q02');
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
const end = process.env.VAGUE_Q02_END || '2026-12-11';
const first = '2026-01-05';
const PERIODS = ['today', '7d', '30d', '3m', '6m', '1y', '2y', 'all'];

const eight = {
  schema: 'momentum.analysisEightPeriodExport.v1',
  periods: {},
  complete: false,
  executionMode: 'instrumented_recompute',
  provenance: 'vague_q02_end11_readonly'
};
const periodSummaries = {};
const accessibleByPeriod = {};
let primaryInsights = null;
let primaryP6 = null;
const t0 = Date.now();

console.log('Q02 readonly replay end=', end);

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
  const pri = dossier.userAccessible?.priority || [];
  const res = dossier.userAccessible?.reserve || [];
  periodSummaries[period] = {
    window,
    ms: Date.now() - t,
    candidates: (bundle.all || []).length,
    priority: pri.length,
    reserve: res.length,
    published: pri.length + res.length
  };
  accessibleByPeriod[period] = {
    priority: pri.map((c) => ({ id: c.id, kind: c.kind, title: c.title })),
    reserve: res.map((c) => ({ id: c.id, kind: c.kind, title: c.title }))
  };
  console.log(`[${period}] ${periodSummaries[period].ms}ms pub=${periodSummaries[period].published}`);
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
const dips975 = cards
  .filter((c) => /975/.test(`${c.title}${c.body}${JSON.stringify(c.observedValues || [])}`))
  .filter((c) => /Dips|dips|ex:503/.test(`${c.title}${c.body}${c.kind}`))
  .map((c) => ({
    period: c.period,
    kind: c.kind,
    title: c.title,
    body: c.body,
    observedValues: c.observedValues,
    claimId: c.claimId,
    metricsPick: {
      exerciseId: c.metrics?.exerciseId,
      windowStart: c.metrics?.windowStart,
      windowEnd: c.metrics?.windowEnd,
      recentReps: c.metrics?.recentReps,
      windowTotalReps: c.metrics?.windowTotalReps,
      sessionCount: c.metrics?.sessionCount,
      narrativeAuthority: c.metrics?.narrativeAuthority
    }
  }));

const parallelDips = cards
  .filter((c) => c.kind === 'disc_composed_parallel_trajectories' && /Dips/i.test(c.title || ''))
  .map((c) => ({
    period: c.period,
    title: c.title,
    body: c.body,
    observedValues: (c.observedValues || []).filter((o) =>
      /slotWindowTotal|slotMean|parallelCount|habitual/.test(o.id || '')
    )
  }));

const todayCards = cards
  .filter((c) => c.period === 'today')
  .map((c) => ({ kind: c.kind, title: c.title, body: (c.body || '').slice(0, 240) }));

const summary = {
  schema: 'momentum.vagueQ02.replayEnd11.v1',
  end,
  timezoneNote: 'windowFor uses Europe/Paris calendar contracts',
  fingerprint: fp,
  fingerprintDigest: fp?.digest || null,
  sameDigestAs2c: (fp?.digest || '') === 'a58e35de',
  schemaOk: validation?.schemaValidation?.ok ?? null,
  integrityOk: validation?.integrityValidation?.ok ?? null,
  cardCount: cards.length,
  claimCount: Object.keys(audit.claimRegistry || {}).length,
  periodSummaries,
  elapsedMs: Date.now() - t0,
  todayCards,
  parallelDips,
  dips975Cards: dips975
};

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'REPLAY_END_2026-12-11_SUMMARY.json'), JSON.stringify(summary, null, 2));
fs.writeFileSync(
  path.join(OUT, 'REPLAY_END_2026-12-11_ACCESSIBLE_IDS.json'),
  JSON.stringify({ schema: 'momentum.vagueQ02.accessibleIds.v1', end, accessibleByPeriod }, null, 2)
);
fs.writeFileSync(path.join(OUT, 'ANALYTICAL_AUDIT_END11.json'), JSON.stringify(audit));
console.log('DONE', {
  digest: fp?.digest,
  cards: summary.cardCount,
  integrityOk: summary.integrityOk,
  elapsedMs: summary.elapsedMs
});
