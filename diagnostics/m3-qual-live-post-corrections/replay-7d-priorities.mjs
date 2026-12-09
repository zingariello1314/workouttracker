import fs from 'fs';
import { snapshotFingerprint } from '../../src/utils/sport/analysisEnvironmentDossier.js';
import { windowFor } from '../../src/utils/sport/evaluation/incrementalP6Replay.js';
import { buildPeriodDiscoveryBundle } from '../../src/utils/sport/recapPeriodDiscoveries.js';
import { insightsFromP6 } from '../../src/utils/sport/p6Publication.js';
import { exerciseDatabase } from '../../src/data/exerciseDatabase.js';

const pack = JSON.parse(
  fs.readFileSync('diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json', 'utf8')
);
const sources = pack.sources || {};
const nameMapObj = pack.identities?.nameMap || {};
const enduranceBase = { ...(sources.enduranceData || {}) };
const snapshot = {
  reps: sources.reps || {},
  checkedExercises: sources.checkedExercises || {},
  exerciseWeights: sources.exerciseWeights || {},
  exerciseSetLogs: sources.exerciseSetLogs || {},
  enduranceData: enduranceBase,
  manualSleepByDate: sources.manualSleepByDate || {},
  challenges: sources.challenges || {},
  sessionDurations: sources.sessionDurations || {},
  activeProgram: pack.program,
  garminData: pack.garmin,
  nameMap: nameMapObj,
  analyticalMemory: pack.memoryInitial || null
};
const getName = (id) => nameMapObj[String(id)] || exerciseDatabase?.[String(id)]?.name || '';
const { first, last } = (() => {
  const dates = Object.keys(snapshot.reps)
    .map((k) => k.slice(0, 10))
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  return { first: dates[0], last: dates[dates.length - 1] };
})();
const end = pack.parameters?.analysisWindowEnd || last;
const window = windowFor('7d', end, first);
const bundle = buildPeriodDiscoveryBundle({
  snapshot,
  period: '7d',
  window,
  getExerciseNameById: getName,
  activeProgram: pack.program,
  garminData: pack.garmin,
  analyticalMemory: pack.memoryInitial || null
});
const insights = insightsFromP6(bundle.p6, { period: '7d' });
const priority = insights?.priorityCards || insights?.priority || [];
const reserve = insights?.accessibleReserve || insights?.reserve || [];
const prioTitles = (priority.length ? priority : bundle.selected || []).map((c) => ({
  kind: c.kind,
  title: c.title,
  disposition: c.disposition
}));
const out = {
  fingerprint: snapshotFingerprint(snapshot, {
    activeProgram: pack.program,
    garminData: pack.garmin,
    nameMap: nameMapObj
  }).digest,
  priority: prioTitles,
  pseudoInPriority: prioTitles.filter((c) => /pseudo-planche|suivi hors/i.test(c.title || '')),
  reservePseudo: reserve
    .filter((c) => /pseudo-planche|suivi hors/i.test(c.title || ''))
    .map((c) => ({ title: c.title, disposition: c.disposition }))
};
fs.writeFileSync(
  'diagnostics/m3-qual-live-post-corrections/priority-7d-refresh.json',
  JSON.stringify(out, null, 2)
);
console.log(JSON.stringify(out, null, 2));
