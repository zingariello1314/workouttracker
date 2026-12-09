import fs from 'fs';
import { snapshotFingerprint } from '../../src/utils/sport/analysisEnvironmentDossier.js';
const pack=JSON.parse(fs.readFileSync('diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json','utf8'));
const bak=JSON.parse(fs.readFileSync('diagnostics/l1e-backup-2026-12-09-ro/momentum-sport-backup-2026-12-09.json','utf8'));
const sources=pack.sources||{};
const nameMap=pack.identities?.nameMap||{};
const enduranceBase={...(sources.enduranceData||{})};
const challenges=bak?.data?.enduranceData?.challenges;
enduranceBase.challenges=challenges;
const snap={
  reps:sources.reps, checkedExercises:sources.checkedExercises, exerciseWeights:sources.exerciseWeights,
  exerciseSetLogs:sources.exerciseSetLogs, enduranceData:enduranceBase,
  manualSleepByDate:sources.manualSleepByDate||{}, challenges,
  sessionDurations:sources.sessionDurations||{}, activeProgram:pack.program, garminData:pack.garmin, nameMap
};
const fp=snapshotFingerprint(snap,{activeProgram:pack.program,garminData:pack.garmin,nameMap});
console.log(fp.digest, fp.challengeKeys, fp.nameMapDigest, 'match', fp.digest==='52cff6af');
