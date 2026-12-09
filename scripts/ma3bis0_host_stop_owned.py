"""MA3 bis.0 — arrêt via pont hôte + vérification propriété Ollama."""
from __future__ import annotations

import json
import socket
import subprocess
import tempfile
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "momentum-assistant" / "ma3bis-evidence"
OUT.mkdir(parents=True, exist_ok=True)
AUTH = json.loads((Path(tempfile.gettempdir()) / "ma3c-auth-temp.json").read_text(encoding="utf-8"))


def port_open(port: int) -> bool:
    s = socket.socket()
    s.settimeout(1.0)
    try:
        s.connect(("127.0.0.1", port))
        s.close()
        return True
    except OSError:
        return False


def ollama_procs() -> list[dict]:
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


def main() -> int:
    hdr = {
        "Authorization": f"Bearer {AUTH['access']}",
        "Origin": "http://127.0.0.1:3001",
        "Accept": "application/json",
        "Content-Type": "application/json",
    }
    with urllib.request.urlopen(
        urllib.request.Request("http://127.0.0.1:8000/api/v1/assistant-host/status", headers=hdr),
        timeout=45,
    ) as resp:
        before = json.loads(resp.read().decode("utf-8"))

    req = urllib.request.Request(
        "http://127.0.0.1:8000/api/v1/assistant-host/stop",
        data=b"{}",
        headers=hdr,
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        stop = json.loads(resp.read().decode("utf-8"))
    time.sleep(2)

    procs = ollama_procs()
    report = {
        "kind": "ma3bis0-host-stop-owned",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "beforeDiagnosis": (before or {}).get("diagnosis"),
        "stopOk": bool(stop.get("ok")),
        "ownedOllamaStillAlive": stop.get("ownedOllamaStillAlive"),
        "nonOwnedOllamaRemaining": stop.get("nonOwnedOllamaRemaining"),
        "port8791Open": port_open(8791),
        "port11434Open": port_open(11434),
        "ollamaProcessCount": len(procs),
        "ollamaProcesses": [
            {
                "pid": p.get("ProcessId"),
                "exe": p.get("ExecutablePath"),
                "cmd": (p.get("CommandLine") or "")[:180],
            }
            for p in procs
        ],
        "ok": bool(stop.get("ok"))
        and not stop.get("ownedOllamaStillAlive")
        and not port_open(8791)
        and (not port_open(11434) or bool(stop.get("nonOwnedOllamaRemaining"))),
    }
    out = OUT / "bis0-host-stop-owned.json"
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": report["ok"], "out": str(out), **{k: report[k] for k in ("stopOk", "ownedOllamaStillAlive", "port8791Open", "port11434Open", "ollamaProcessCount")}}, ensure_ascii=False))
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
