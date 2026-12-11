import fs from "node:fs";

const ids = JSON.parse(
  fs.readFileSync(
    "diagnostics/qualite-convergence-2026-12-10/vague-q02/REPLAY_END_2026-12-11_ACCESSIBLE_IDS.json",
    "utf8",
  ),
);

const uiTitles = [
  "Tu reprends Mollets debout après 45 jours sans enregistrement comparable de ce mouvement",
  "Curl concentration: volume par séance stable",
  "Curl marteau : niveau habituel 36 reps, 1 exception sur 39 séances",
  "Dips : deux occurrences distinctes à comparer (13 et 19 séances)",
  "Dips: fréquence et volume par séance évoluent ensemble",
  "Tes mouvements de référence commencent à disposer d’un historique assez fourni",
  "Hyperextension : niveau habituel 48 reps, 2 exceptions sur 18 séances",
];

const node = [
  ...ids.accessibleByPeriod["6m"].priority,
  ...ids.accessibleByPeriod["6m"].reserve,
];
const nodeTitles = new Set(node.map((c) => c.title));

const focusCards = node
  .filter((c) => /Dips|Curl marteau|Hyperextension|répertoire|975|référence/i.test(c.title))
  .map((c) => ({
    lane: ids.accessibleByPeriod["6m"].priority.some((p) => p.id === c.id)
      ? "priority"
      : "reserve",
    kind: c.kind,
    title: c.title,
    id: c.id,
  }));

const out = {
  nodePublished6m: node.length,
  nodePriority6m: ids.accessibleByPeriod["6m"].priority.length,
  nodeReserve6m: ids.accessibleByPeriod["6m"].reserve.length,
  uiAllFilter6m: 125,
  deltaPublishedVsUiAll: node.length - 125,
  note:
    "UI ALL=125 vs Node published=126 — écart ±1; ne pas conclure à une perte sans diff d'IDs. Titres UI échantillonnés vs Node.",
  uiTitlesFoundInNode: uiTitles.map((t) => ({
    title: t,
    inNode: [...nodeTitles].some((n) => n === t),
  })),
  focusCards,
};

fs.writeFileSync(
  "diagnostics/qualite-convergence-2026-12-10/vague-q02/COUNTER_ID_DIFF_END11.json",
  JSON.stringify(out, null, 2),
);
console.log(JSON.stringify(out, null, 2));
