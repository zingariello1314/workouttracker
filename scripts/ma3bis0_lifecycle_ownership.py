"""MA3 bis.0 — cycle de vie propriétaire Ollama (start/stop vérifiés + refus non-propriétaire)."""
from __future__ import annotations

import json
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "assistant" / "scripts" / "ollama_portable.py"
OUT = ROOT / "docs" / "momentum-assistant" / "ma3bis-evidence"
OUT.mkdir(parents=True, exist_ok=True)


def utc() -> str:
    return datetime.now(timezone.utc).isoformat()


def run_action(action: str) -> dict:
    completed = subprocess.run(
        [sys.executable, str(SCRIPT), action],
        cwd=str(ROOT / "assistant"),
        capture_output=True,
        text=True,
        timeout=90,
        check=False,
    )
    parsed = None
    stdout = (completed.stdout or "").strip()
    if stdout:
        try:
            parsed = json.loads(stdout)
        except json.JSONDecodeError:
            parsed = {"raw": stdout[:4000]}
    return {
        "action": action,
        "returncode": completed.returncode,
        "result": parsed,
        "stderr": ((completed.stderr or "").strip()[:2000] or None),
    }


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
        timeout=15,
    ).strip()
    if not raw:
        return []
    data = json.loads(raw)
    if isinstance(data, dict):
        return [data]
    return data if isinstance(data, list) else []


def port_open(port: int) -> bool:
    import socket

    s = socket.socket()
    s.settimeout(1.0)
    try:
        s.connect(("127.0.0.1", port))
        s.close()
        return True
    except OSError:
        return False


def main() -> int:
    report: dict = {
        "kind": "ma3bis0-lifecycle-ownership",
        "generatedAt": utc(),
        "steps": [],
    }

    def step(name: str, **detail):
        item = {"t": utc(), "step": name, **detail}
        report["steps"].append(item)
        print(json.dumps(item, ensure_ascii=False)[:500])

    # 0. Assurer un état initial arrêté pour l'instance propriétaire.
    pre_stop = run_action("stop")
    step("ensure_stopped", **pre_stop)
    time.sleep(0.5)

    pre = run_action("status")
    step("pre_status", **pre)
    if (pre.get("result") or {}).get("ownedAlive"):
        step("pre_owned_still_alive", ok=False)
        report["ok"] = False
        (OUT / "bis0-lifecycle-ownership.json").write_text(
            json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
        return 1

    # 1. Start propriétaire
    started = run_action("start")
    step("start_owned", **started)
    time.sleep(1.0)
    st = run_action("status")
    step(
        "status_after_start",
        **st,
        processes=cim_ollama(),
        port11434=port_open(11434),
    )
    start_ok = (
        started["returncode"] == 0
        and bool((st.get("result") or {}).get("ownedAlive"))
        and port_open(11434)
    )
    step("start_owned_verify", ok=start_ok)

    # 2. Stop propriétaire + vérification réelle
    stopped = run_action("stop")
    step("stop_owned", **stopped)
    time.sleep(1.0)
    after = run_action("status")
    procs = cim_ollama()
    listening = port_open(11434)
    stop_ok = (
        stopped["returncode"] == 0
        and not bool((stopped.get("result") or {}).get("ownedAliveAfter"))
        and not bool((after.get("result") or {}).get("ownedAlive"))
        and len(procs) == 0
        and not listening
    )
    step(
        "stop_owned_verify",
        ok=stop_ok,
        processes=procs,
        port11434=listening,
        status=after.get("result"),
    )

    # 3. Refus : PID fichier pointant vers un processus non-ollama (explorer)
    try:
        explorer_pid = int(
            subprocess.check_output(
                [
                    "powershell",
                    "-NoProfile",
                    "-Command",
                    "(Get-Process explorer | Select-Object -First 1).Id",
                ],
                text=True,
                timeout=10,
            ).strip()
        )
    except Exception as exc:  # noqa: BLE001
        explorer_pid = None
        step("foreign_setup_failed", error=str(exc))

    refuse_ok = False
    if explorer_pid:
        pid_file = Path(
            (after.get("result") or {}).get("pidFile")
            or str(Path.home().parent)  # unused fallback
        )
        # chemin canonique
        local = Path.home().parent  # unused
        _ = local
        pid_path = Path(
            (__import__("os").environ.get("LOCALAPPDATA", ""))
        ) / "MomentumAssistant" / "instance" / "ollama-serve.pid"
        pid_path.parent.mkdir(parents=True, exist_ok=True)
        pid_path.write_text(str(explorer_pid), encoding="utf-8")
        foreign_status = run_action("status")
        foreign_stop = run_action("stop")
        # ownershipClass devrait être foreign (exe ≠ BIN) → refus rc 3, explorer intact
        still_explorer = True
        try:
            subprocess.check_output(
                ["tasklist", "/FI", f"PID eq {explorer_pid}", "/FO", "CSV", "/NH"],
                text=True,
                timeout=10,
            )
        except Exception:  # noqa: BLE001
            still_explorer = False
        fs = foreign_status.get("result") or {}
        refuse_ok = (
            foreign_stop["returncode"] == 3
            and still_explorer
            and (
                fs.get("ownershipClass") == "foreign"
                or bool(fs.get("pidFilePointsToNonOwned"))
                or fs.get("refuseStopReason") == "foreign_instance"
            )
        )
        step(
            "foreign_pid_refusal",
            ok=refuse_ok,
            explorerPid=explorer_pid,
            status=foreign_status.get("result"),
            stop=foreign_stop,
            explorerStillAlive=still_explorer,
        )
        # Nettoyage du pid factice
        if pid_path.exists():
            pid_path.unlink()

    # 4. Cas manuel portable (path_only) : démarrer sans écrire meta ownership matching
    # On démarre via script (owned), on corrompt meta.startedAt pour forcer path_only, on stop-refuse.
    started2 = run_action("start")
    step("start_for_manual_class", **started2)
    meta_path = Path(
        (__import__("os").environ.get("LOCALAPPDATA", ""))
    ) / "MomentumAssistant" / "instance" / "ollama-serve.json"
    pid_path = Path(
        (__import__("os").environ.get("LOCALAPPDATA", ""))
    ) / "MomentumAssistant" / "instance" / "ollama-serve.pid"
    owned_pid = None
    if pid_path.exists():
        owned_pid = pid_path.read_text(encoding="utf-8").strip()
        pid_path.unlink()  # orphelin sans pid file
    if meta_path.exists():
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
        meta["startedAt"] = "2000-01-01T00:00:00+00:00"  # mismatch création
        meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    manual_status = run_action("status")
    manual_stop = run_action("stop")
    procs_manual = cim_ollama()
    manual_ok = (
        (manual_status.get("result") or {}).get("ownershipClass") == "path_only_untracked"
        and manual_stop["returncode"] == 3
        and len(procs_manual) > 0
    )
    step(
        "manual_portable_refusal",
        ok=manual_ok,
        status=manual_status.get("result"),
        stop=manual_stop,
        processesLeft=procs_manual,
        note="Refus correct : instance portable sans preuve d'ownership",
    )

    # Remettre en owned via réécriture meta + pid puis stop propre de cleanup
    if owned_pid and procs_manual:
        pid_path.write_text(str(procs_manual[0].get("ProcessId") or owned_pid), encoding="utf-8")
        meta = {
            "pid": int(pid_path.read_text().strip()),
            "executable": str(
                Path((__import__("os").environ.get("LOCALAPPDATA", "")))
                / "MomentumAssistant"
                / "ollama"
                / "bin"
                / "ollama.exe"
            ),
            "startedAt": datetime.now(timezone.utc).isoformat(),
            "modelsDir": str(
                Path((__import__("os").environ.get("LOCALAPPDATA", "")))
                / "MomentumAssistant"
                / "models"
            ),
            "host": "127.0.0.1:11434",
            "noCloud": True,
            "owner": "MomentumAssistant",
        }
        # Reclassifier : tracked via pid file suffit
        cleanup = run_action("stop")
        step("cleanup_owned_stop", **cleanup)
    else:
        cleanup = run_action("stop")
        step("cleanup_owned_stop", **cleanup)

    final_procs = cim_ollama()
    final_port = port_open(11434)
    report["verdict"] = {
        "startOwnedOk": start_ok,
        "stopOwnedOk": stop_ok,
        "foreignRefusalOk": refuse_ok,
        "manualPortableRefusalOk": manual_ok,
        "finalOwnedAbsent": len(final_procs) == 0 and not final_port,
    }
    report["ok"] = all(report["verdict"].values())
    report["finishedAt"] = utc()
    out_path = OUT / "bis0-lifecycle-ownership.json"
    out_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": report["ok"], "verdict": report["verdict"], "out": str(out_path)}, ensure_ascii=False))
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
