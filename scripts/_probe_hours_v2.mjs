import fs from "fs";
import { snapshotFingerprint } from "../src/utils/sport/analysisEnvironmentDossier.js";
import { buildMilestones } from "../src/utils/sport/recapMilestoneEngine.js";
import { exerciseDatabase } from "../src/data/exerciseDatabase.js";
import { DateHelper } from "../src/utils/dateHelper.js";

const pack=JSON.parse(fs.readFileSync("diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json","utf8"));
const sources=pack.sources||{};
const enduranceBase=sources.enduranceData&&typeof sources.enduranceData==="object"?{...sources.enduranceData}:{};
const bak=JSON.parse(fs.readFileSync("diagnostics/l1e-backup-2026-12-09-ro/momentum-sport-backup-2026-12-09.json","utf8"));
enduranceBase.challenges=bak?.data?.enduranceData?.challenges;
const snapshot={reps:sources.reps||{},checkedExercises:sources.checkedExercises||{},exerciseWeights:sources.exerciseWeights||{},exerciseSetLogs:sources.exerciseSetLogs||{},enduranceData:enduranceBase,challenges:enduranceBase.challenges,sessionDurations:sources.sessionDurations||{},activeProgram:pack.program,garminData:pack.garmin,nameMap:pack.identities?.nameMap||{}};
const getName=(id)=>pack.identities?.nameMap?.[id]||exerciseDatabase?.[id]?.name||"";
console.log("todayLocal", DateHelper.getTodayLocal?.() || "no");
const out=buildMilestones({snapshot, window:{start:"2026-01-01", end:"2026-12-10"}, voiceKey:"year", getExerciseNameById:getName, garminData:pack.garmin});
const hours=(out||[]).filter(c=>c.kind==="disc_ms_hours");
console.log("hours cards", hours.length);
hours.slice(0,5).forEach(c=>console.log(c.title, c.date, c.metrics?.cumulHours, c.metrics?.durationCoverageOk, c.metrics?.operator, (c.body||"").slice(0,180)));
