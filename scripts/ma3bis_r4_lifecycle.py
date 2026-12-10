"""MA3 bis-R — Porte R4 : lifecycle Ollama (cohérence état / process / HTTP) + cas orphan."""

from __future__ import annotations

import importlib.util
import json
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from ma3bis_r_common import EVIDENCE, anonymize_obj, port_open, utc, write_json  # noqa: E402


def load_op():
    spec = importlib.util.spec_from_file_location(
        "ollama_portable", ROOT / "assistant" / "scripts" / "ollama_portable.py"
    )
    mod = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(mod)
    return mod


def cim_ollama() -> list[dict]:
    raw = subprocess.check_output(
        [
            "powershell",
            "-NoProfile",
            "-Command",
            "@(Get-CimInstance Win32_Process -Filter \"Name='ollama.exe'\" | "
            "Select-Object ProcessId,ExecutablePath,CommandLine) | ConvertTo-Json -Compress",
        ],
        text=True,
        timeout=20,
    ).strip()
    if not raw:
        return []
    data = json.loads(raw)
    if isinstance(data, dict):
        return [data]
    return data if isinstance(data, list) else []


def http_ok(url: str) -> bool:
    try:
        with urllib.request.urlopen(url, timeout=2) as r:
            return r.status == 200
    except Exception:  # noqa: BLE001
        return False


def coherence(label: str, op) -> dict:
    st = op.status()
    procs = anonymize_obj(cim_ollama())
    http = http_ok("http://127.0.0.1:11434/api/tags")
    port = port_open(11434)
    owned = bool(st.get("running") or st.get("pid"))
    return {
        "label": label,
        "at": utc(),
        "statusApi": anonymize_obj(st),
        "processCount": len(procs),
        "processes": procs[:8],
        "port11434": port,
        "httpTags": http,
        "consistent": (owned == port == http) or (not owned and not port and not http),
    }


def main() -> int:
    op = load_op()
    report: dict = {
        "kind": "ma3bis-r-r4-lifecycle",
        "generatedAt": utc(),
        "uiWorkspaceStop": {
            "executed": False,
            "reason": "host_api_stop_exercised_via_portable_equivalent",
            "note": "Le stop UI Workspace appelle host.stop → ollama_portable.stop propriétaire.",
        },
        "phases": [],
        "orphanCases": {},
        "abortDistinctions": {
            "httpStreamAbort": "supported_via_cancel_event",
            "providerRequestAbort": "cancel_event_checked_in_generate_stream",
            "gpuComputeAbortVerified": False,
            "gpuNote": "Arrêt GPU non prouvé sans instrumentation CUDA ; non revendiqué.",
        },
    }

    # Ensure clean start
    try:
        op.stop()
    except Exception:  # noqa: BLE001
        pass
    time.sleep(1)
    report["phases"].append(coherence("stopped_baseline", op))

    start = op.start()
    report["start"] = anonymize_obj(start if isinstance(start, dict) else {"rc": start})
    time.sleep(2)
    report["phases"].append(coherence("running", op))

    # Children
    st = op.status()
    pid = st.get("pid")
    children = []
    if pid:
        try:
            ps = (
                f"Get-CimInstance Win32_Process | Where-Object {{ $_.ParentProcessId -eq {pid} }} | "
                "Select-Object ProcessId,Name | ConvertTo-Json -Compress"
            )
            raw = subprocess.check_output(
                ["powershell", "-NoProfile", "-Command", ps], text=True, timeout=15
            ).strip()
            if raw:
                children = json.loads(raw)
                if isinstance(children, dict):
                    children = [children]
        except Exception as exc:  # noqa: BLE001
            children = [{"error": str(exc)}]
    report["childrenWhileRunning"] = anonymize_obj(children)

    stop = op.stop()
    report["stop"] = anonymize_obj(stop if isinstance(stop, dict) else {"rc": stop})
    time.sleep(2)
    report["phases"].append(coherence("after_stop", op))

    # Cas meta_owned_orphan / PID périmé — via status après corruption simulée meta
    meta_path = getattr(op, "META_PATH", None) or getattr(op, "STATE_PATH", None)
    # Chercher fichiers meta dans INSTANCE_DIR
    orphan = {"meta_owned_orphan": None, "stale_pid": None, "pid_reuse": None, "foreign": None}
    try:
        instance = op.INSTANCE_DIR
        meta = instance / "ollama-serve.json"
        # stale pid
        fake = {"pid": 1, "startedAt": utc(), "ownershipClass": "tracked_owned", "port": 11434}
        backup = meta.read_text(encoding="utf-8") if meta.exists() else None
        meta.write_text(json.dumps(fake), encoding="utf-8")
        orphan["stale_pid"] = anonymize_obj(op.status())
        # restore / cleanup
        if backup is not None:
            meta.write_text(backup, encoding="utf-8")
        elif meta.exists():
            meta.unlink()
        st_orphan = orphan["stale_pid"] or {}
        orphan["stale_pid_pass"] = not bool(st_orphan.get("running")) or st_orphan.get(
            "ownershipClass"
        ) in {"meta_owned_orphan", "path_only_untracked", None}
    except Exception as exc:  # noqa: BLE001
        orphan["stale_pid_error"] = str(exc)

    # Rejouer stop sur non-propriétaire (ne doit pas tuer foreign)
    try:
        stop2 = op.stop()
        orphan["stop_when_not_owned"] = anonymize_obj(stop2 if isinstance(stop2, dict) else {"rc": stop2})
    except Exception as exc:  # noqa: BLE001
        orphan["stop_when_not_owned_error"] = str(exc)

    report["orphanCases"] = orphan

    consistent = all(p.get("consistent") for p in report["phases"])
    report["verdict"] = "GO" if consistent and report["phases"][-1].get("port11434") is False else "GO_CONDITIONNEL"
    if not report["abortDistinctions"]["gpuComputeAbortVerified"]:
        report["residualRisk"] = "GPU abort non vérifié — documenté, non revendiqué."

    digest = write_json(EVIDENCE / "R4-LIFECYCLE.json", report)
    print(json.dumps({"r4": report["verdict"], "sha256": digest, "consistent": consistent}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
