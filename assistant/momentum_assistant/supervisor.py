"""Superviseur léger MA3-A — démarre/arrête l'instance propriétaire, sans charger le LLM.

Identifie les processus par PID + chemin d'exécutable + métadonnées d'instance.
Ne tue jamais un processus étranger.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from .paths import lock_path, resolve_home, runtime_path
from . import lock as lockmod

INSTANCE = "MomentumAssistant"


def _ps_exe(pid: int) -> str | None:
    try:
        ps = f'(Get-CimInstance Win32_Process -Filter "ProcessId={pid}").ExecutablePath'
        out = subprocess.check_output(
            ["powershell", "-NoProfile", "-Command", ps], text=True, timeout=10
        ).strip()
        return out or None
    except Exception:  # noqa: BLE001
        return None


def _ps_command_line(pid: int) -> str | None:
    try:
        ps = f'(Get-CimInstance Win32_Process -Filter "ProcessId={pid}").CommandLine'
        out = subprocess.check_output(
            ["powershell", "-NoProfile", "-Command", ps], text=True, timeout=10
        ).strip()
        return out or None
    except Exception:  # noqa: BLE001
        return None


def _owned_process(pid: int, exe: str | None, expected: str | None) -> bool | None:
    """True / False / None (inconnu).

    Sous Windows, un venv peut apparaître comme le python de base (ExecutablePath).
    On accepte alors un CommandLine contenant `momentum_assistant`.
    """
    if not pid:
        return None
    if exe and expected:
        try:
            if Path(exe).resolve() == Path(expected).resolve():
                return True
        except OSError:
            pass
    cmdline = _ps_command_line(int(pid))
    if cmdline and "momentum_assistant" in cmdline.replace("\\", "/"):
        return True
    if exe and expected:
        return False
    return None


def _alive(pid: int) -> bool:
    try:
        out = subprocess.check_output(
            ["tasklist", "/FI", f"PID eq {pid}", "/FO", "CSV", "/NH"],
            text=True,
            errors="replace",
        )
        return str(pid) in out
    except Exception:  # noqa: BLE001
        return False


def status(home: Path | None = None) -> dict[str, Any]:
    home = resolve_home(str(home) if home else None)
    rt = {}
    if runtime_path(home).exists():
        try:
            rt = json.loads(runtime_path(home).read_text(encoding="utf-8"))
        except Exception:  # noqa: BLE001
            rt = {}
    pid = rt.get("pid")
    exe = _ps_exe(int(pid)) if pid else None
    expected = sys.executable
    owned = _owned_process(int(pid), exe, expected) if pid else None
    lock_rec = None
    try:
        lock_rec = lockmod.read_lock(lock_path(home))
    except Exception:  # noqa: BLE001
        lock_rec = None
    state = "arrêté"
    if pid and _alive(int(pid)):
        state = "service_disponible" if owned is not False else "processus_étranger"
    elif pid:
        state = "pid_obsolète"
    return {
        "home": str(home),
        "lifecycleState": state,
        "pid": pid,
        "alive": bool(pid and _alive(int(pid))),
        "executablePath": exe,
        "commandLineHint": (_ps_command_line(int(pid)) or "")[:180] if pid else None,
        "expectedPython": expected,
        "ownedByMomentumAssistant": owned,
        "runtime": rt,
        "lockPresent": lock_rec is not None,
        "owner": INSTANCE,
        "loadsLlm": False,
    }


def start(home: Path | None = None) -> dict[str, Any]:
    home = resolve_home(str(home) if home else None)
    st = status(home)
    if st["alive"] and st.get("ownedByMomentumAssistant"):
        return {"ok": True, "alreadyRunning": True, **st}
    if st["alive"] and st.get("ownedByMomentumAssistant") is False:
        return {
            "ok": False,
            "error": "foreign_process",
            "message": "PID vivant mais exécutable non propriétaire — refus",
            **st,
        }
    log = home / "supervisor-start.log"
    err = home / "supervisor-start.err.log"
    env = os.environ.copy()
    env["MOMENTUM_ASSISTANT_HOME"] = str(home)
    env.pop("MA_PROVIDER", None)
    proc = subprocess.Popen(
        [sys.executable, "-m", "momentum_assistant", "--home", str(home), "start"],
        cwd=str(Path(__file__).resolve().parents[1]),
        env=env,
        stdout=open(log, "a", encoding="utf-8"),
        stderr=open(err, "a", encoding="utf-8"),
    )
    meta = {
        "supervisorPid": proc.pid,
        "startedAt": datetime.now(timezone.utc).isoformat(),
        "home": str(home),
    }
    (home / "supervisor.json").write_text(
        json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    # wait for runtime
    deadline = time.time() + 15
    while time.time() < deadline:
        st2 = status(home)
        if st2.get("alive"):
            return {"ok": True, "started": True, **st2}
        if proc.poll() is not None:
            return {"ok": False, "error": "start_failed", "exitCode": proc.returncode, **st2}
        time.sleep(0.2)
    return {"ok": False, "error": "start_timeout", **status(home)}


def stop(home: Path | None = None) -> dict[str, Any]:
    home = resolve_home(str(home) if home else None)
    st = status(home)
    if st.get("ownedByMomentumAssistant") is False:
        return {
            "ok": False,
            "error": "foreign_process",
            "message": "refus d'arrêter un processus non propriétaire",
            **st,
        }
    env = os.environ.copy()
    env["MOMENTUM_ASSISTANT_HOME"] = str(home)
    completed = subprocess.run(
        [sys.executable, "-m", "momentum_assistant", "--home", str(home), "stop"],
        cwd=str(Path(__file__).resolve().parents[1]),
        env=env,
        capture_output=True,
        text=True,
        timeout=30,
    )
    return {
        "ok": completed.returncode == 0,
        "exitCode": completed.returncode,
        "stdout": (completed.stdout or "")[:500],
        "after": status(home),
    }


def main(argv: list[str]) -> int:
    if len(argv) < 2 or argv[1] not in {"start", "stop", "status"}:
        print("usage: python -m momentum_assistant.supervisor start|stop|status [--home PATH]")
        return 1
    home = None
    if "--home" in argv:
        i = argv.index("--home")
        home = Path(argv[i + 1])
    cmd = argv[1]
    if cmd == "start":
        print(json.dumps(start(home), ensure_ascii=False, indent=2))
        return 0
    if cmd == "stop":
        print(json.dumps(stop(home), ensure_ascii=False, indent=2))
        return 0
    print(json.dumps(status(home), ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
