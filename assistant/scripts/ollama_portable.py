"""Lancement / arrêt reproductible de l'instance Ollama portable Momentum Assistant.

Identifie les processus par chemin d'exécutable + fichier PID d'instance +
métadonnées d'instance (heure de création), pas seulement par le nom ollama.exe.

Classes de propriété :
  tracked_owned       — PID fichier vivant, exécutable = binaire Momentum
  meta_owned_orphan   — binaire Momentum + meta.owner + CreationDate ≈ startedAt
  path_only_untracked — binaire Momentum sans preuve d'instance (manuel)
  foreign             — autre exécutable / autre installation
  absent              — aucun processus pertinent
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

LOCAL = Path(os.environ.get("LOCALAPPDATA", ""))
ROOT = LOCAL / "MomentumAssistant"
BIN = ROOT / "ollama" / "bin" / "ollama.exe"
MODELS = ROOT / "models"
INSTANCE_DIR = ROOT / "instance"
PID_FILE = INSTANCE_DIR / "ollama-serve.pid"
META_FILE = INSTANCE_DIR / "ollama-serve.json"
CREATION_TOLERANCE_S = 120.0


def _env() -> dict[str, str]:
    env = os.environ.copy()
    env["OLLAMA_MODELS"] = str(MODELS)
    env["OLLAMA_HOST"] = "127.0.0.1:11434"
    env["OLLAMA_NO_CLOUD"] = "1"
    env["Path"] = str(BIN.parent) + os.pathsep + env.get("Path", "")
    return env


def _read_meta() -> dict[str, Any]:
    if not META_FILE.exists():
        return {}
    try:
        return json.loads(META_FILE.read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        return {}


def _ps_json(command: str) -> Any:
    try:
        raw = subprocess.check_output(
            ["powershell", "-NoProfile", "-Command", command],
            text=True,
            timeout=15,
            errors="replace",
        ).strip()
        if not raw:
            return None
        return json.loads(raw)
    except Exception:  # noqa: BLE001
        return None


def _list_ollama_processes() -> list[dict[str, Any]]:
    """Tous les ollama.exe visibles, avec chemin et CreationDate UTC."""
    data = _ps_json(
        "@(Get-CimInstance Win32_Process -Filter \"Name='ollama.exe'\" | "
        "Select-Object ProcessId,ExecutablePath,CommandLine,"
        "@{N='CreationDateUtc';E={$_.CreationDate.ToUniversalTime().ToString('o')}}) | "
        "ConvertTo-Json -Compress"
    )
    if data is None:
        return []
    if isinstance(data, dict):
        return [data]
    if isinstance(data, list):
        return [x for x in data if isinstance(x, dict)]
    return []


def _port_listener_pid(port: int = 11434) -> int | None:
    data = _ps_json(
        f"$c = Get-NetTCPConnection -LocalPort {port} -State Listen -EA SilentlyContinue | "
        "Select-Object -First 1 OwningProcess; "
        "if ($c) { $c.OwningProcess } else { '' }"
    )
    if data is None or data == "":
        # _ps_json may fail on bare int — fallback to text
        try:
            raw = subprocess.check_output(
                [
                    "powershell",
                    "-NoProfile",
                    "-Command",
                    f"(Get-NetTCPConnection -LocalPort {port} -State Listen -EA SilentlyContinue | "
                    "Select-Object -First 1 -ExpandProperty OwningProcess)",
                ],
                text=True,
                timeout=10,
                errors="replace",
            ).strip()
            return int(raw) if raw.isdigit() else None
        except Exception:  # noqa: BLE001
            return None
    if isinstance(data, int):
        return data
    if isinstance(data, str) and data.isdigit():
        return int(data)
    return None


def _http_ready(timeout_s: float = 1.0) -> bool:
    try:
        import urllib.request

        with urllib.request.urlopen("http://127.0.0.1:11434/api/version", timeout=timeout_s) as r:
            r.read(64)
        return True
    except Exception:  # noqa: BLE001
        return False


def _parse_iso(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except Exception:  # noqa: BLE001
        return None


def _creation_matches_meta(creation_utc: str | None, meta: dict[str, Any]) -> bool:
    started = _parse_iso(meta.get("startedAt") if isinstance(meta, dict) else None)
    created = _parse_iso(creation_utc)
    if not started or not created:
        return False
    return abs((created - started).total_seconds()) <= CREATION_TOLERANCE_S


def _classify_process(proc: dict[str, Any], pid_file: int | None, meta: dict[str, Any]) -> str:
    exe = (proc.get("ExecutablePath") or "").strip()
    pid = proc.get("ProcessId")
    try:
        pid_i = int(pid)
    except (TypeError, ValueError):
        return "foreign"
    bin_l = str(BIN).lower()
    if not exe or exe.lower() != bin_l:
        return "foreign"
    if pid_file is not None and pid_i == pid_file:
        return "tracked_owned"
    if (
        meta.get("owner") == "MomentumAssistant"
        and str(meta.get("executable") or "").lower() == bin_l
        and _creation_matches_meta(proc.get("CreationDateUtc"), meta)
    ):
        return "meta_owned_orphan"
    # Même binaire portable, sans preuve d'instance Momentum → manuel / ambigu.
    return "path_only_untracked"


def classify() -> dict[str, Any]:
    meta = _read_meta()
    pid_file: int | None = None
    if PID_FILE.exists():
        try:
            pid_file = int(PID_FILE.read_text(encoding="utf-8").strip())
        except ValueError:
            pid_file = None

    processes = _list_ollama_processes()
    classified: list[dict[str, Any]] = []
    for proc in processes:
        ownership = _classify_process(proc, pid_file, meta)
        classified.append(
            {
                "pid": proc.get("ProcessId"),
                "executablePath": proc.get("ExecutablePath"),
                "commandLine": (proc.get("CommandLine") or "")[:220],
                "creationDateUtc": proc.get("CreationDateUtc"),
                "ownershipClass": ownership,
            }
        )

    owned = [c for c in classified if c["ownershipClass"] in {"tracked_owned", "meta_owned_orphan"}]
    untracked = [c for c in classified if c["ownershipClass"] == "path_only_untracked"]
    foreign = [c for c in classified if c["ownershipClass"] == "foreign"]
    listener = _port_listener_pid(11434)
    ready = _http_ready()

    pid_file_exe = None
    pid_file_alive_non_owned = False
    if pid_file and not any(int(c.get("pid") or -1) == pid_file for c in owned):
        try:
            ps = f"(Get-CimInstance Win32_Process -Filter \"ProcessId={pid_file}\").ExecutablePath"
            pid_file_exe = subprocess.check_output(
                ["powershell", "-NoProfile", "-Command", ps], text=True, timeout=10
            ).strip() or None
        except Exception:  # noqa: BLE001
            pid_file_exe = None
        if pid_file_exe:
            pid_file_alive_non_owned = pid_file_exe.lower() != str(BIN).lower()

    primary = None
    if owned:
        primary = next((c for c in owned if c["ownershipClass"] == "tracked_owned"), owned[0])
    elif untracked:
        primary = untracked[0]
    elif foreign:
        primary = foreign[0]

    ownership_summary = "absent"
    if owned:
        ownership_summary = owned[0]["ownershipClass"]
    elif untracked:
        ownership_summary = "path_only_untracked"
    elif foreign:
        ownership_summary = "foreign"
    elif pid_file_alive_non_owned:
        ownership_summary = "foreign"
    elif pid_file:
        ownership_summary = "pid_stale"

    refuse = None
    if not owned:
        if untracked:
            refuse = "path_only_untracked_no_instance_proof"
        elif foreign or pid_file_alive_non_owned:
            refuse = "foreign_instance"

    return {
        "pidFile": str(PID_FILE),
        "pid": pid_file,
        "alive": bool(owned) or (bool(primary) and primary.get("ownershipClass") == "tracked_owned"),
        "ownedAlive": bool(owned),
        "executablePath": (primary or {}).get("executablePath") or pid_file_exe,
        "expectedBin": str(BIN),
        "ownedByMomentumAssistant": True if owned else (False if (untracked or foreign or pid_file_alive_non_owned) else None),
        "ownershipClass": ownership_summary,
        "processes": classified,
        "ownedProcesses": owned,
        "untrackedPortableProcesses": untracked,
        "foreignProcesses": foreign,
        "pidFilePointsToNonOwned": pid_file_alive_non_owned,
        "port11434ListenerPid": listener,
        "httpReady": ready,
        "meta": meta,
        "canStopOwned": bool(owned),
        "refuseStopReason": refuse,
    }


def status() -> dict:
    return classify()


def _kill_pid(pid: int) -> dict[str, Any]:
    try:
        completed = subprocess.run(
            ["taskkill", "/PID", str(pid), "/T", "/F"],
            capture_output=True,
            text=True,
            timeout=30,
            check=False,
        )
        return {
            "pid": pid,
            "returncode": completed.returncode,
            "stdout": (completed.stdout or "").strip()[:400],
            "stderr": (completed.stderr or "").strip()[:400],
        }
    except Exception as exc:  # noqa: BLE001
        return {"pid": pid, "returncode": -1, "error": str(exc)}


def _clear_pid_file() -> None:
    if PID_FILE.exists():
        try:
            PID_FILE.unlink()
        except OSError:
            pass


def start() -> int:
    INSTANCE_DIR.mkdir(parents=True, exist_ok=True)
    MODELS.mkdir(parents=True, exist_ok=True)
    if not BIN.exists():
        print(f"binaire absent: {BIN}", file=sys.stderr)
        return 2

    st = classify()
    if st["ownedAlive"]:
        # Réaligner le PID fichier sur le processus propriétaire vivant.
        owned = st["ownedProcesses"][0]
        PID_FILE.write_text(str(owned["pid"]), encoding="utf-8")
        print(json.dumps(classify(), ensure_ascii=False, indent=2))
        return 0

    if st["ownershipClass"] == "path_only_untracked":
        print(
            "REFUS start: instance portable sans preuve d'ownership Momentum "
            "(lancement manuel probable). Arrêtez-la manuellement ou fournissez une instance propriétaire.",
            file=sys.stderr,
        )
        print(json.dumps(st, ensure_ascii=False, indent=2), file=sys.stderr)
        return 4

    if st["ownershipClass"] == "foreign" or (st.get("httpReady") and st["foreignProcesses"]):
        print(
            "REFUS start: une instance Ollama étrangère occupe déjà le service local.",
            file=sys.stderr,
        )
        print(json.dumps(st, ensure_ascii=False, indent=2), file=sys.stderr)
        return 5

    if st.get("httpReady") and not st["ownedAlive"]:
        print(
            "REFUS start: le port 11434 répond sans processus propriétaire identifiable.",
            file=sys.stderr,
        )
        print(json.dumps(st, ensure_ascii=False, indent=2), file=sys.stderr)
        return 5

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
    for _ in range(40):
        if _http_ready():
            break
        time.sleep(0.25)
    print(json.dumps(classify(), ensure_ascii=False, indent=2))
    return 0 if classify()["ownedAlive"] or _http_ready() else 1


def stop() -> int:
    st = classify()
    owned = list(st.get("ownedProcesses") or [])

    if not owned:
        if st.get("refuseStopReason"):
            # PID fichier trompeur (ex. pointeur vers un processus non Ollama) : on le retire
            # sans tuer le processus étranger.
            if st.get("pidFilePointsToNonOwned"):
                _clear_pid_file()
            print(
                f"REFUS stop: {st['refuseStopReason']} — Momentum n'arrête pas une instance non propriétaire.",
                file=sys.stderr,
            )
            print(json.dumps(st, ensure_ascii=False, indent=2), file=sys.stderr)
            # Refus correct : code 3, mais ce n'est pas un échec du superviseur propriétaire.
            return 3
        _clear_pid_file()
        out = {
            "stopped": True,
            "alreadyStopped": True,
            "ownedAliveAfter": False,
            "httpReadyAfter": _http_ready(),
            "ownershipClass": st.get("ownershipClass"),
        }
        print(json.dumps(out, ensure_ascii=False))
        return 0

    kills = []
    target_pids = [int(proc["pid"]) for proc in owned]
    for pid in target_pids:
        kills.append(_kill_pid(pid))

    # Attente légère : vérifier uniquement les PID ciblés (évite des appels CIM coûteux).
    deadline = time.time() + 15
    while time.time() < deadline:
        still = []
        for pid in target_pids:
            try:
                out = subprocess.check_output(
                    ["tasklist", "/FI", f"PID eq {pid}", "/FO", "CSV", "/NH"],
                    text=True,
                    errors="replace",
                    timeout=5,
                )
                if str(pid) in out and "ollama" in out.lower():
                    still.append(pid)
            except Exception:  # noqa: BLE001
                pass
        if not still:
            break
        time.sleep(0.25)

    _clear_pid_file()
    after = classify()
    owned_still = bool(after.get("ownedAlive"))
    # Si un orphelin propriétaire reste (nouveau PID), nouvelle tentative unique.
    if owned_still:
        for proc in after.get("ownedProcesses") or []:
            kills.append(_kill_pid(int(proc["pid"])))
        time.sleep(0.5)
        _clear_pid_file()
        after = classify()
        owned_still = bool(after.get("ownedAlive"))
        if not owned_still:
            _clear_pid_file()

    out = {
        "stopped": not owned_still,
        "pid": owned[0]["pid"],
        "kills": kills,
        "ownedAliveAfter": owned_still,
        "httpReadyAfter": after.get("httpReady"),
        "port11434ListenerPid": after.get("port11434ListenerPid"),
        "remaining": {
            "owned": after.get("ownedProcesses"),
            "untrackedPortable": after.get("untrackedPortableProcesses"),
            "foreign": after.get("foreignProcesses"),
        },
        "ownershipClassAfter": after.get("ownershipClass"),
    }
    print(json.dumps(out, ensure_ascii=False))
    if owned_still:
        return 1
    # Instance étrangère / manuelle encore présente : arrêt propriétaire OK.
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
