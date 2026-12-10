import fs from "fs";
import { sessionTotalsForExerciseFromSnapshot } from "../src/utils/sport/parallelTrajectoryComposition.js";
const pack=JSON.parse(fs.readFileSync("diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json","utf8"));
const snapshot={reps:pack.sources.reps,checkedExercises:pack.sources.checkedExercises};
for (const id of ["1979012181","703294235"]) {
  const t=sessionTotalsForExerciseFromSnapshot(snapshot,id,{start:"2026-09-28",end:"2026-12-07"});
  console.log(id, t.length, t.map(s=>s.date+":"+s.reps).join(", "));
}
