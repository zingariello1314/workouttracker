import json, statistics
from pathlib import Path

out = Path(__file__).resolve().parents[1] / "eval" / "ma2b"
corp = json.loads((out / "corpus_v1_ollama.json").read_text(encoding="utf-8"))
fts = [r["firstVisibleFragmentMs"] for r in corp["results"] if r.get("firstVisibleFragmentMs")]
durs = [r["durationMs"] for r in corp["results"] if r.get("durationMs")]
evals = []
for r in corp["results"]:
    m = r.get("metrics") or {}
    if m.get("eval_count") and m.get("eval_duration"):
        evals.append(m["eval_count"] / (m["eval_duration"] / 1e9))
agg = {
    "corpusCases": len(corp["results"]),
    "summary": corp["summary"],
    "firstVisibleMs": {
        "n": len(fts),
        "median": statistics.median(fts) if fts else None,
        "min": min(fts) if fts else None,
        "max": max(fts) if fts else None,
        "p95": sorted(fts)[int(0.95 * len(fts)) - 1] if len(fts) > 5 else None,
    },
    "durationMs": {
        "median": statistics.median(durs) if durs else None,
        "max": max(durs) if durs else None,
    },
    "tokensPerSec": {
        "n": len(evals),
        "median": statistics.median(evals) if evals else None,
        "min": min(evals) if evals else None,
        "max": max(evals) if evals else None,
    },
    "failures": [
        {"id": r["id"], "judgment": r["judgment"], "preview": r["response"][:400]}
        for r in corp["results"]
        if r["judgment"]["verdict"] == "échoué"
    ],
}
tools = json.loads((Path(__file__).resolve().parents[1] / "eval" / "results_tools_native.json").read_text(encoding="utf-8"))
agg["toolsRates"] = tools["rates"]
agg["toolFails"] = [r for r in tools["results"] if not r["cycleOk"]]
cancel = json.loads((out / "cancel.json").read_text(encoding="utf-8"))
agg["cancel"] = {
    "terminal": cancel.get("terminalAfterCancel"),
    "recovery": cancel.get("serviceReadyAfter"),
    "chars": cancel.get("charsBeforeCancelJoin"),
}
res = json.loads((out / "residency.json").read_text(encoding="utf-8"))
agg["vram"] = {
    "afterLoad": res["afterLoad"]["hw"].get("gpu"),
    "afterHot": res["hotGen"]["hw"].get("gpu"),
    "afterUnload": res["afterUnload"]["hw"].get("gpu"),
}
agg["hotMetrics"] = res["hotGen"]["metrics"]
tr = json.loads((out / "transcripts.json").read_text(encoding="utf-8"))
iso = next(t for t in tr if t["id"] == "conv-isolation")
agg["isolationOk"] = iso.get("isolationOk")
net = json.loads((out / "network_observation.json").read_text(encoding="utf-8"))
agg["networkLocalOnly"] = net["localOnlyObserved"]
(out / "aggregate.json").write_text(json.dumps(agg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps(agg, ensure_ascii=False, indent=2))
