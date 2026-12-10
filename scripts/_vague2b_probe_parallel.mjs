import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildPeriodDiscoveryBundle } from '../src/utils/sport/recapPeriodDiscoveries.js';
import { insightsFromP6 } from '../src/utils/sport/p6Publication.js';
import { buildAnalyticalAudit } from '../src/utils/sport/evaluation/buildAnalyticalAudit.js';
import { buildPeriodAuditDossier } from '../src/utils/sport/analysisPeriodExport.js';
import { windowFor, REPLAY_PERIODS } from '../src/utils/sport/evaluation/incrementalP6Replay.js';
import { exerciseDatabase } from '../src/data/exerciseDatabase.js';
import { validateAnalyticalAudit } from '../src/utils/sport/evaluation/buildAnalyticalAudit.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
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
const eight = { schema: 'momentum.analysisEightPeriodExport.v1', periods: {}, complete: false };
let primaryInsights = null;
let primaryP6 = null;
for (const period of REPLAY_PERIODS) {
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
  if (period === '7d') {
    primaryInsights = insights;
    primaryP6 = bundle.p6;
  }
  eight.periods[period] = buildPeriodAuditDossier({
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
    snapshot
  });
  const parallels = (bundle.all || []).filter(
    (r) => (r.discovery || r).kind === 'disc_composed_parallel_trajectories'
  );
  const interesting = parallels.filter((r) =>
    /Hyperextension|Dips|Tractions pronation/i.test((r.discovery || r).title || '')
  );
  for (const r of interesting.slice(0, 4)) {
    const d = r.discovery || r;
    console.log(`[${period}]`, d.title);
    console.log(' ', (d.body || '').slice(0, 260));
    console.log(
      '  slots',
      (d.metrics?.slotPopulations || []).map((s) => ({
        sub: s.subject,
        n: s.sessionCount,
        mean: s.meanPerSession,
        tot: s.windowTotalReps
      }))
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
  currentPeriod: '7d',
  computedAt: new Date().toISOString()
});
const validation = validateAnalyticalAudit(audit);
console.log('integrity', validation.integrityValidation);
console.log('divergences', validation.counts?.divergences);
const out = path.join(root, 'diagnostics/qualite-convergence-2026-12-10/vague-2b');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'ANALYTICAL_AUDIT.json'), JSON.stringify(audit));
fs.writeFileSync(path.join(out, 'ANALYTICAL_AUDIT.validation.json'), JSON.stringify(validation, null, 2));
fs.writeFileSync(path.join(out, 'eight-period-export.json'), JSON.stringify(eight));
console.log('wrote audit cards', Object.keys(audit.cardRegistry || {}).length);
