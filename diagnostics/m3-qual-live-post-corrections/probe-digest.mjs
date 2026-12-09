import fs from 'fs';
import { snapshotFingerprint } from '../../src/utils/sport/analysisEnvironmentDossier.js';

const pack = JSON.parse(
  fs.readFileSync('diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json', 'utf8')
);
const sources = pack.sources || {};
const nameMap = pack.identities?.nameMap || {};
console.log('nameMap entries', Object.keys(nameMap).length);
console.log('garmin top keys', Object.keys(pack.garmin || {}));

const enduranceBase =
  sources.enduranceData && typeof sources.enduranceData === 'object'
    ? { ...sources.enduranceData }
    : {};
if (sources.challenges) enduranceBase.challenges = sources.challenges;

const baseSnap = {
  reps: sources.reps,
  checkedExercises: sources.checkedExercises,
  exerciseWeights: sources.exerciseWeights,
  exerciseSetLogs: sources.exerciseSetLogs,
  enduranceData: enduranceBase,
  manualSleepByDate: sources.manualSleepByDate || {},
  challenges: sources.challenges || {},
  sessionDurations: sources.sessionDurations || {},
  activeProgram: pack.program,
  garminData: pack.garmin,
  nameMap
};

const trials = [
  ['script', baseSnap, { activeProgram: pack.program, garminData: pack.garmin, nameMap }],
  [
    'garmin as dailyMetrics wrapper',
    baseSnap,
    {
      activeProgram: pack.program,
      garminData: pack.garmin?.dailyMetrics ? pack.garmin : { dailyMetrics: pack.garmin },
      nameMap
    }
  ],
  ['no nameMap', baseSnap, { activeProgram: pack.program, garminData: pack.garmin, nameMap: null }],
  [
    'challenges only in endurance',
    { ...baseSnap, challenges: {} },
    { activeProgram: pack.program, garminData: pack.garmin, nameMap }
  ],
  [
    'empty program',
    { ...baseSnap, activeProgram: null },
    { activeProgram: null, garminData: pack.garmin, nameMap }
  ]
];

for (const [label, snap, ctx] of trials) {
  const fp = snapshotFingerprint(snap, ctx);
  console.log(
    label,
    fp.digest,
    'nm',
    fp.nameMapSize,
    fp.nameMapDigest,
    'g',
    fp.garminSleepDays,
    'c',
    fp.challengeKeys,
    'prog',
    fp.programId
  );
}
console.log('pack expected', pack.fingerprints?.snapshot?.digest, pack.fingerprints?.snapshot);
