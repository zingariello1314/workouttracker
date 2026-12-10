import fs from 'fs';
import { detectRecapMilestones } from '../src/utils/sport/recapMilestoneEngine.js';
import { exerciseDatabase } from '../src/data/exerciseDatabase.js';

const pack = JSON.parse(
  fs.readFileSync('diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json', 'utf8')
);
const sources = pack.sources || {};
const enduranceBase =
  sources.enduranceData && typeof sources.enduranceData === 'object'
    ? { ...sources.enduranceData }
    : {};
const bak = JSON.parse(
  fs.readFileSync('diagnostics/l1e-backup-2026-12-09-ro/momentum-sport-backup-2026-12-09.json', 'utf8')
);
enduranceBase.challenges = bak?.data?.enduranceData?.challenges;
const snapshot = {
  reps: sources.reps || {},
  checkedExercises: sources.checkedExercises || {},
  exerciseWeights: sources.exerciseWeights || {},
  exerciseSetLogs: sources.exerciseSetLogs || {},
  enduranceData: enduranceBase,
  challenges: enduranceBase.challenges,
  sessionDurations: sources.sessionDurations || {},
  activeProgram: pack.program,
  garminData: pack.garmin,
  nameMap: pack.identities?.nameMap || {}
};
const getName = (id) => pack.identities?.nameMap?.[id] || exerciseDatabase?.[id]?.name || '';

// Build a naive catalog of sessions with minutes from sessionDurations + challenges
const byDay = new Map();
for (const [k, v] of Object.entries(snapshot.reps || {})) {
  if (snapshot.checkedExercises?.[k] !== true) continue;
  const d = String(k).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
  const reps = parseInt(String(v), 10) || 0;
  if (reps <= 0) continue;
  const row = byDay.get(d) || { date: d, totalReps: 0, minutes: 0, exercises: [] };
  row.totalReps += reps;
  byDay.set(d, row);
}
for (const [d, mins] of Object.entries(snapshot.sessionDurations || {})) {
  const row = byDay.get(d) || { date: d, totalReps: 0, minutes: 0, exercises: [] };
  row.minutes = Number(mins) || row.minutes;
  byDay.set(d, row);
}
const catalog = [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date));
const withMin = catalog.filter((s) => s.minutes > 0);
const sumMin = catalog.reduce((a, s) => a + (s.minutes || 0), 0);
console.log({
  sessions: catalog.length,
  withMin: withMin.length,
  sumMin,
  sumHours: +(sumMin / 60).toFixed(1),
  sessionDurationKeys: Object.keys(snapshot.sessionDurations || {}).length
});

const ms = detectRecapMilestones({
  snapshot,
  window: { start: '2026-01-01', end: '2026-12-10' },
  catalog,
  voiceKey: 'year',
  getExerciseNameById: getName,
  garminData: pack.garmin
});
const hours = (ms || []).filter((m) => m.kind === 'disc_ms_hours');
console.log('hours', hours.length);
hours.forEach((c) =>
  console.log({
    title: c.title,
    date: c.date || c.metrics?.date,
    cumul: c.metrics?.cumulHours,
    cov: c.metrics?.durationCoverageOk,
    op: c.metrics?.operator,
    body: (c.body || '').slice(0, 160)
  })
);
console.log(
  'other ms kinds',
  [...new Set((ms || []).map((m) => m.kind))].slice(0, 20)
);
