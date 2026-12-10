"""MA3 bis-R — Porte R1 : clôture R-MA2-04 (observation ≠ garantie hors-ligne)."""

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


def load_ollama_portable():
    spec = importlib.util.spec_from_file_location(
        "ollama_portable", ROOT / "assistant" / "scripts" / "ollama_portable.py"
    )
    mod = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(mod)
    return mod


def netstat_related(pids: list[int], ports: list[int]) -> dict:
    try:
        tcp = subprocess.check_output(
            ["netstat", "-ano"], text=True, errors="replace", timeout=15
        )
    except Exception as exc:  # noqa: BLE001
        return {"error": str(exc)}
    related = []
    non_loopback = []
    pid_set = {str(p) for p in pids if p}
    port_set = {str(p) for p in ports}
    for line in tcp.splitlines():
        s = line.strip()
        if not s:
            continue
        hit = any(p in s for p in port_set) or any(pid in s for pid in pid_set)
        if not hit:
            continue
        related.append(s)
        # Connexion / écoute hors loopback IPv4/IPv6 local
        if "127.0.0.1" not in s and "[::1]" not in s and "0.0.0.0" not in s:
            # 0.0.0.0:écoute = binding toutes interfaces — signaler séparément
            pass
        # netstat LISTENING montre souvent « 127.0.0.1:port  0.0.0.0:0 » — ce n'est PAS
        # un bind toutes interfaces. Le bind all a 0.0.0.0:port ou [::]:port en adresse locale.
        parts = s.split()
        local = parts[1] if len(parts) >= 2 else ""
        remote = parts[2] if len(parts) >= 3 else ""
        listening_all = local.startswith("0.0.0.0:") or local.startswith("[::]:")
        remote_non_local = False
        if "LISTENING" not in s.upper() and remote and remote not in {"*:*", "0.0.0.0:0", "[::]:0"}:
            if "127.0.0.1" not in remote and "[::1]" not in remote:
                remote_non_local = True
        if listening_all or remote_non_local:
            non_loopback.append(s)
    return {
        "relatedLines": related[:120],
        "nonLoopbackOrAllInterfaces": non_loopback[:60],
        "relatedCount": len(related),
        "nonLoopbackCount": len(non_loopback),
    }


def http_probe(url: str, timeout: float = 2.0) -> dict:
    t0 = time.perf_counter()
    try:
        req = urllib.request.Request(url, method="GET")
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            body = resp.read(200)
            return {
                "url": url,
                "ok": True,
                "status": getattr(resp, "status", None),
                "ms": int((time.perf_counter() - t0) * 1000),
                "bodyPreview": body[:80].decode("utf-8", errors="replace"),
            }
    except Exception as exc:  # noqa: BLE001
        return {
            "url": url,
            "ok": False,
            "error": type(exc).__name__,
            "ms": int((time.perf_counter() - t0) * 1000),
        }


def phase_snapshot(label: str, op) -> dict:
    st = op.status()
    pid = st.get("pid")
    children = []
    if pid:
        try:
            ps = (
                f"Get-CimInstance Win32_Process | Where-Object {{ $_.ParentProcessId -eq {pid} }} | "
                "Select-Object ProcessId,Name,ExecutablePath | ConvertTo-Json -Compress"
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
    tcp = netstat_related(
        pids=[pid] if pid else [],
        ports=[11434, 8791],
    )
    return {
        "phase": label,
        "at": utc(),
        "ollamaStatus": anonymize_obj(st),
        "children": anonymize_obj(children),
        "tcp": anonymize_obj(tcp),
        "ports": {
            "11434": port_open(11434),
            "8791": port_open(8791),
        },
        "http": {
            "ollama_tags": http_probe("http://127.0.0.1:11434/api/tags"),
            "assistant_health": http_probe("http://127.0.0.1:8791/health"),
        },
    }


def main() -> int:
    op = load_ollama_portable()
    report: dict = {
        "kind": "ma3bis-r-r1-network-r-ma2-04",
        "generatedAt": utc(),
        "contract": "R-MA2-04",
        "offlineGuarantee": False,
        "methodology": [
            "Observation netstat + probes HTTP loopback pendant démarrage / idle / arrêt.",
            "assert_loopback_base refuse les URL Ollama non locales (mécanisme code).",
            "Absence de trafic observé ≠ interdiction effective hors observation.",
            "Pas de pare-feu Windows durable ni coupure Internet globale dans ce périmètre.",
        ],
        "phases": [],
        "codeControls": {
            "assert_loopback_base": "assistant/momentum_assistant/providers/ollama_http.py",
            "bindsExpected": ["127.0.0.1:11434", "127.0.0.1:8791"],
        },
    }

    # Phase idle pré-démarrage
    report["phases"].append(phase_snapshot("pre_start", op))

    # Démarrage
    start_rc = op.start()
    report["startResult"] = anonymize_obj(start_rc if isinstance(start_rc, dict) else {"rc": start_rc})
    time.sleep(2)
    report["phases"].append(phase_snapshot("post_start_idle", op))

    # Inférence courte si tags OK
    infer = {"attempted": False}
    if port_open(11434):
        infer["attempted"] = True
        try:
            body = json.dumps(
                {
                    "model": "qwen3.5:4b",
                    "prompt": "Dis seulement: OK",
                    "stream": False,
                    "options": {"num_predict": 8},
                }
            ).encode("utf-8")
            req = urllib.request.Request(
                "http://127.0.0.1:11434/api/generate",
                data=body,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            t0 = time.perf_counter()
            with urllib.request.urlopen(req, timeout=180) as resp:
                raw = resp.read(4000)
            infer["ms"] = int((time.perf_counter() - t0) * 1000)
            infer["status"] = getattr(resp, "status", 200)
            infer["ok"] = True
            infer["bodyPreview"] = raw[:200].decode("utf-8", errors="replace")
        except Exception as exc:  # noqa: BLE001
            infer["ok"] = False
            infer["error"] = f"{type(exc).__name__}: {exc}"
        report["phases"].append(phase_snapshot("during_or_after_inference", op))
    report["inference"] = anonymize_obj(infer)

    # Arrêt
    stop_rc = op.stop()
    report["stopResult"] = anonymize_obj(stop_rc if isinstance(stop_rc, dict) else {"rc": stop_rc})
    time.sleep(2)
    report["phases"].append(phase_snapshot("post_stop", op))

    # Verdict
    non_lb = []
    for ph in report["phases"]:
        non_lb.extend(ph.get("tcp", {}).get("nonLoopbackOrAllInterfaces") or [])
    observed_clean = len(non_lb) == 0
    report["observations"] = {
        "nonLoopbackSignalsAcrossPhases": anonymize_obj(non_lb[:40]),
        "observedLoopbackOnlyDuringCampaign": observed_clean,
    }
    report["verdict"] = {
        "rMa204ClosedAs": "GO_OBSERVATION_PLUS_CODE_CONTROL" if observed_clean else "GO_CONDITIONNEL",
        "absoluteIsolationClaimed": False,
        "rationale": (
            "Mécanisme code (assert_loopback_base) + observation TCP favorable sur les phases testées. "
            "Pas de garantie d'isolation absolue hors fenêtre d'observation / hors processus non instrumentés."
        ),
    }

    digest = write_json(EVIDENCE / "R1-NETWORK.json", report)
    print(json.dumps({"r1": "ok", "sha256": digest, "verdict": report["verdict"]}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
