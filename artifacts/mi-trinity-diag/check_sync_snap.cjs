const sim=require("../../src/modules/intelligence/trinity/timelines/simulation.json");
const {snapshotAt}=require("../../src/modules/intelligence/trinity/wordTimeline.js");
const {FINAL_SIMULATION_SEQUENCE,RECONNECT_SEQUENCE}=require("../../src/modules/intelligence/trinity/sequences.js");
const simLines=FINAL_SIMULATION_SEQUENCE.steps.find(s=>s.id===7).lines;
console.log("--- SIM step7 ---");
for (const t of [32000,32600,33000,34000,35200,35800,36500]) {
  console.log(t+"ms", JSON.stringify(snapshotAt(simLines,t,0).texts));
}
console.log("disconnectAt", FINAL_SIMULATION_SEQUENCE.disconnectAtMs);
console.log("--- FACE appearance ---");
const app=RECONNECT_SEQUENCE.appearanceLines;
for (const t of [10000,10800,11200,12000,12600,13200,15200,16000,16500,20000,21000,21800]) {
  console.log(t+"ms", JSON.stringify(snapshotAt(app,t,0).texts));
}
console.log("codePause", RECONNECT_SEQUENCE.codePauseBeforeMs);
