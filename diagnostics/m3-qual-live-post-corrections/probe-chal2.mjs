import fs from 'fs';
import { snapshotFingerprint } from '../../src/utils/sport/analysisEnvironmentDossier.js';
const pack=JSON.parse(fs.readFileSync('diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json','utf8'));
const bak=JSON.parse(fs.readFileSync('diagnostics/l1e-backup-2026-12-09-ro/momentum-sport-backup-2026-12-09.json','utf8'));
const sources=pack.sources||{};
const nameMap=pack.identities?.nameMap||{};
const arr=bak?.data?.enduranceData?.challenges||[];
const asObj={}; for (const c of arr) { if (c?.id) asObj[c.id]=c; else asObj[String(Object.keys(asObj).length)]=c; }
const enduranceBase={...(sources.enduranceData||{}), challenges: asObj};
const snap={
  reps:sources.reps, checkedExercises:sources.checkedExercises, exerciseWeights:sources.exerciseWeights,
  exerciseSetLogs:sources.exerciseSetLogs, enduranceData:enduranceBase,
  manualSleepByDate:sources.manualSleepByDate||{}, challenges: asObj,
  sessionDurations:sources.sessionDurations||{}, activeProgram:pack.program, garminData:pack.garmin, nameMap
};
const fp=snapshotFingerprint(snap,{activeProgram:pack.program,garminData:pack.garmin,nameMap});
console.log('asObj', fp.digest, fp.challengeKeys, Object.keys(asObj));
const enduranceArr={...(sources.enduranceData||{}), challenges: arr};
const snap2={...snap, enduranceData:enduranceArr, challenges:arr};
const fp2=snapshotFingerprint(snap2,{activeProgram:pack.program,garminData:pack.garmin,nameMap});
console.log('asArr', fp2.digest, fp2.challengeKeys);
// program schedule slice sensitivity
console.log('program id', pack.program?.id, 'schedule days', pack.program?.schedule?Object.keys(pack.program.schedule).length:null);
