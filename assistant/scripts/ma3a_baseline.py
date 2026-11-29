"""Baseline / non-régression MA3-A — mesures processus assistant (pas IndexedDB personnel).

Situations :
A abstraction : service arrêté (repos)
B : infra présente, lifecycle enabled=false (mesure import client hors navigateur ici)
C : service actif, provider fake, modèle non chargé
G : arrêt

Les campagnes navigateur Playwright (perf:baseline / test:perf) sont documentées
séparément ; ce script ne les invente pas.
"""

from __future__ import annotations

import json
import os
import statistics
import subprocess
import sys
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from dataclasses import replace

from momentum_assistant.ai_config import ai_config_path, default_ai_config
from momentum_assistant.atomic import atomic_write_text
from momentum_assistant.lifecycle_config import default_lifecycle_config, lifecycle_path
from tests.support import free_port, start_service, stop_service, wait_health, write_profile


OUT = ROOT / "eval" / "ma3a"
OUT.mkdir(parents=True, exist_ok=True)


def hw() -> dict:
    try:
        smi = subprocess.check_output(
            [
                "nvidia-smi",
                "--query-gpu=utilization.gpu,memory.used,memory.total,temperature.gpu",
                "--format=csv,noheader,nounits",
            ],
            text=True,
            timeout=10,
        ).strip()
        p = [x.strip() for x in smi.split(",")]
        return {
            "utilPct": float(p[0]),
            "vramUsedMiB": float(p[1]),
            "vramTotalMiB": float(p[2]),
            "tempC": float(p[3]),
        }
    except Exception as exc:  # noqa: BLE001
        return {"error": str(exc)}


def rss_python() -> float | None:
    try:
        import psutil  # optional

        return psutil.Process().memory_info().rss / (1024 * 1024)
    except Exception:
        return None


def main() -> int:
    runs = []
    with tempfile.TemporaryDirectory(prefix="ma3a-base-") as tmp:
        home = Path(tmp)
        port = write_profile(home, port=free_port(), origins=["http://127.0.0.1:3001"])
        cfg = replace(default_ai_config(), provider="fake", model="fake-local")
        atomic_write_text(
            ai_config_path(home), json.dumps(cfg.to_dict(), ensure_ascii=False, indent=2) + "\n"
        )
        lc = default_lifecycle_config()
        atomic_write_text(
            lifecycle_path(home), json.dumps(lc.to_dict(), ensure_ascii=False, indent=2) + "\n"
        )

        # A — repos
        runs.append({"situation": "A_idle", "hw": hw(), "portListening": False})

        # C — start service (fake provider = modèle non chargé)
        t0 = time.perf_counter()
        proc = start_service(home)
        ok = wait_health(home, timeout=15)
        start_ms = int((time.perf_counter() - t0) * 1000)
        runs.append(
            {
                "situation": "C_service_up_model_unloaded",
                "healthOk": ok,
                "startMs": start_ms,
                "hw": hw(),
                "port": port,
            }
        )

        # G — stop
        t1 = time.perf_counter()
        code = stop_service(home)
        stop_ms = int((time.perf_counter() - t1) * 1000)
        runs.append(
            {
                "situation": "G_stopped",
                "stopExit": code,
                "stopMs": stop_ms,
                "hw": hw(),
            }
        )

    # B — coût import client (Node not required) : mesurer import Python modules MA3-A
    t_imp = time.perf_counter()
    from momentum_assistant import pairing, capabilities, events, lifecycle_config, supervisor  # noqa: F401

    import_ms = int((time.perf_counter() - t_imp) * 1000)
    runs.append({"situation": "B_modules_import_disabled_path", "importMs": import_ms})

    out = {
        "phase": "MA3-A",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "method": "synthetic_service_fake_provider_isolated_home",
        "note": (
            "Ne remplace pas npm run test:perf sur fixtures navigateur. "
            "Aucune base sportive personnelle utilisée."
        ),
        "runs": runs,
        "playwrightPerf": {
            "commands": ["npm run perf:baseline", "npm run test:perf"],
            "status": "separate_campaign",
        },
    }
    dest = OUT / "baseline_process.json"
    dest.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"wrote": str(dest), "runs": len(runs)}, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
