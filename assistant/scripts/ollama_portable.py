"""Lancement / arrêt reproductible de l'instance Ollama portable Momentum Assistant.

Identifie les processus par chemin d'exécutable + fichier PID d'instance,
pas seulement par le nom ollama.exe.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

LOCAL = Path(os.environ.get("LOCALAPPDATA", ""))
ROOT = LOCAL / "MomentumAssistant"
BIN = ROOT / "ollama" / "bin" / "ollama.exe"
MODELS = ROOT / "models"
INSTANCE_DIR = ROOT / "instance"
PID_FILE = INSTANCE_DIR / "ollama-serve.pid"
META_FILE = INSTANCE_DIR / "ollama-serve.json"


def _env() -> dict[str, str]:
    env = os.environ.copy()
    env["OLLAMA_MODELS"] = str(MODELS)
    env["OLLAMA_HOST"] = "127.0.0.1:11434"
    env["OLLAMA_NO_CLOUD"] = "1"
    env["Path"] = str(BIN.parent) + os.pathsep + env.get("Path", "")
    return env


def status() -> dict:
    meta = {}
    if META_FILE.exists():
        meta = json.loads(META_FILE.read_text(encoding="utf-8"))
    pid = None
    if PID_FILE.exists():
        try:
            pid = int(PID_FILE.read_text(encoding="utf-8").strip())
        except ValueError:
            pid = None
    alive = False
    exe = None
    if pid:
        try:
            # Windows: tasklist
            out = subprocess.check_output(
                ["tasklist", "/FI", f"PID eq {pid}", "/FO", "CSV", "/NH"],
                text=True,
                errors="replace",
            )
            alive = str(pid) in out and "ollama" in out.lower()
        except Exception:  # noqa: BLE001
            alive = False
        # Resolve path via CIM if possible
        try:
            ps = (
                f"(Get-CimInstance Win32_Process -Filter \"ProcessId={pid}\").ExecutablePath"
            )
            exe = subprocess.check_output(
                ["powershell", "-NoProfile", "-Command", ps], text=True, timeout=10
            ).strip() or None
        except Exception:  # noqa: BLE001
            exe = None
    return {
        "pidFile": str(PID_FILE),
        "pid": pid,
        "alive": alive,
        "executablePath": exe,
        "expectedBin": str(BIN),
        "ownedByMomentumAssistant": bool(
            exe and str(BIN).lower() == exe.lower()
        )
        if exe
        else None,
        "meta": meta,
    }


def start() -> int:
    INSTANCE_DIR.mkdir(parents=True, exist_ok=True)
    MODELS.mkdir(parents=True, exist_ok=True)
    if not BIN.exists():
        print(f"binaire absent: {BIN}", file=sys.stderr)
        return 2
    st = status()
    if st["alive"] and st.get("ownedByMomentumAssistant"):
        print(json.dumps(st, ensure_ascii=False, indent=2))
        return 0
    # Config cloud off — fichier dédié sous instance + note sur global
    # Ollama lit %USERPROFILE%\.ollama\server.json ; on documente sans écraser aveuglément.
    global_cfg = Path.home() / ".ollama" / "server.json"
    note = {
        "globalServerJson": str(global_cfg),
        "globalExistedBeforeMa2": None,
        "ma2Sets": {"disable_ollama_cloud": True, "via": "OLLAMA_NO_CLOUD=1 + server.json"},
        "warning": "server.json global peut affecter d'autres installs Ollama du même utilisateur",
    }
    if global_cfg.exists():
        note["globalExistedBeforeMa2"] = True
        try:
            note["globalContent"] = json.loads(global_cfg.read_text(encoding="utf-8"))
        except Exception:  # noqa: BLE001
            note["globalContent"] = "<unreadable>"
    (INSTANCE_DIR / "config-notes.json").write_text(
        json.dumps(note, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    log = INSTANCE_DIR / "serve.log"
    err = INSTANCE_DIR / "serve.err.log"
    proc = subprocess.Popen(
        [str(BIN), "serve"],
        env=_env(),
        stdout=open(log, "a", encoding="utf-8"),
        stderr=open(err, "a", encoding="utf-8"),
        cwd=str(BIN.parent),
    )
    meta = {
        "pid": proc.pid,
        "executable": str(BIN),
        "startedAt": datetime.now(timezone.utc).isoformat(),
        "modelsDir": str(MODELS),
        "host": "127.0.0.1:11434",
        "noCloud": True,
        "owner": "MomentumAssistant",
    }
    PID_FILE.write_text(str(proc.pid), encoding="utf-8")
    META_FILE.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    # wait ready
    for _ in range(30):
        try:
            import urllib.request

            with urllib.request.urlopen("http://127.0.0.1:11434/api/version", timeout=1) as r:
                r.read(64)
            break
        except Exception:  # noqa: BLE001
            time.sleep(0.5)
    print(json.dumps(status(), ensure_ascii=False, indent=2))
    return 0


def stop() -> int:
    st = status()
    pid = st.get("pid")
    if not pid:
        print("pas de PID fichier")
        return 0
    if st.get("ownedByMomentumAssistant") is False:
        print(
            "REFUS: l'exécutable du PID ne correspond pas au binaire MomentumAssistant",
            file=sys.stderr,
        )
        print(json.dumps(st, ensure_ascii=False, indent=2), file=sys.stderr)
        return 3
    try:
        subprocess.check_call(["taskkill", "/PID", str(pid), "/T", "/F"])
    except subprocess.CalledProcessError:
        pass
    if PID_FILE.exists():
        PID_FILE.unlink()
    print(json.dumps({"stopped": True, "pid": pid}, ensure_ascii=False))
    return 0


def main(argv: list[str]) -> int:
    if len(argv) < 2 or argv[1] not in {"start", "stop", "status"}:
        print("usage: ollama_portable.py start|stop|status", file=sys.stderr)
        return 1
    cmd = argv[1]
    if cmd == "start":
        return start()
    if cmd == "stop":
        return stop()
    print(json.dumps(status(), ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
