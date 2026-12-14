"""R028 PERF-02 — relecture honnête du soak R024 (non-HMR :5173)."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "diagnostics" / "momentum-atmosphere" / "proof" / "r024_perf01.json"
OUT = ROOT / "diagnostics" / "momentum-atmosphere" / "proof" / "r028_perf02.json"


def main():
    data = json.loads(SRC.read_text(encoding="utf-8"))
    rows = []
    for s in data.get("samples") or []:
        p = s.get("perf") or {}
        rows.append(
            {
                "elapsedMin": round(float(s.get("elapsedMin") or 0), 2),
                "frameP95": p.get("frameP95"),
                "frameP99": p.get("frameP99"),
                "longTasks": p.get("longTasks"),
                "memMB": (p.get("mem") or {}).get("usedJSHeapMB"),
            }
        )
    windows = {}
    for target in (20, 21, 23, 25, 26):
        hit = min(rows, key=lambda r: abs(r["elapsedMin"] - target)) if rows else None
        windows[str(target)] = hit
    peak_p95 = max(rows, key=lambda r: float(r["frameP95"] or 0)) if rows else None
    boot = rows[0] if rows else None
    OUT.write_text(
        json.dumps(
            {
                "revision": "R028",
                "source": "proof/r024_perf01.json",
                "url": data.get("url"),
                "likelyHmr": data.get("likelyHmr"),
                "attribution": {
                    "p95_95_5ms": "R024 soak stable non-HMR http://127.0.0.1:5173 — PAS R023 HMR",
                    "longTasks922": "cumul tardif minutes 20–26, pas uniquement boot (boot longTaskMax 519)",
                },
                "boot": boot,
                "peakP95Sample": peak_p95,
                "windowsApprox": windows,
                "final": data.get("finalPerf"),
                "note": "Soak R028 native 30 min non exécuté dans cette passe si quota — fenêtre ci-dessus est la correction d'interprétation.",
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    print(json.dumps({"wrote": str(OUT), "peakP95": peak_p95, "windows": windows}, indent=2))


if __name__ == "__main__":
    main()
