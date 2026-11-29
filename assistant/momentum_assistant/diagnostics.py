"""Diagnostics non sensibles et export JSON."""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path
from typing import Any

from . import __version__, process_info, protocol
from .atomic import atomic_write_text
from .config import Config
from .lock import LockRecord, read_lock
from .paths import lock_path, log_path, runtime_path, token_path
from .state import FUTURE_STATES, State


def build_status(
    *,
    state: State,
    config: Config,
    lock: LockRecord | None,
    started_monotonic: float,
    now_monotonic: float,
    request_count: int,
    error_count: int,
    last_stop_reason: str | None,
    init_ok: bool,
    last_errors: list[str],
) -> dict[str, Any]:
    return {
        "version": __version__,
        "pid": os.getpid(),
        "state": state.value,
        "uptimeSeconds": round(max(0.0, now_monotonic - started_monotonic), 3),
        "listen": f"{config.host}:{config.port}",
        "protocol": protocol.PROTOCOL,
        "protocolVersion": protocol.PROTOCOL_VERSION,
        "configSchemaVersion": config.schema_version,
        "initOk": init_ok,
        "requestCount": request_count,
        "errorCount": error_count,
        "lastStopReason": last_stop_reason,
        "instanceId": lock.instance_id if lock else None,
        "futureStates": list(FUTURE_STATES),
        "lastErrors": last_errors[-5:],
    }


def build_diagnostics(
    *,
    home: Path,
    status: dict[str, Any],
    config: Config,
) -> dict[str, Any]:
    pid = os.getpid()
    tcp = process_info.tcp_endpoints(pid)
    udp = process_info.udp_endpoints(pid)
    non_loopback = [
        row for row in tcp
        if not row[0].startswith("127.0.0.1:") and not row[0].startswith("[::1]:")
    ]
    return {
        **status,
        "home": str(home),
        "paths": {
            "config": str(home / "config.json"),
            "token": str(token_path(home)),
            "lock": str(lock_path(home)),
            "log": str(log_path(home)),
            "runtime": str(runtime_path(home)),
        },
        "resources": {
            "workingSetBytes": process_info.working_set_bytes(pid),
            "cpuSeconds": process_info.cpu_seconds(pid),
            "threads": process_info.thread_count(pid),
            "childPids": process_info.child_pids(pid),
        },
        "network": {
            "tcp": tcp,
            "udp": udp,
            "nonLoopbackTcp": non_loopback,
            "internetLikely": bool(non_loopback) or bool(udp),
        },
        "python": sys.version.split()[0],
        "browserOriginsConfigured": list(config.browser_origins),
        "notes": [
            "Aucun modèle, micro ou donnée Momentum n'est chargé en MA1.",
            "Le loopback n'empêche pas un malware du même utilisateur Windows.",
        ],
    }


def export_json(path: Path, payload: dict[str, Any]) -> None:
    atomic_write_text(path, json.dumps(payload, ensure_ascii=False, indent=2) + "\n")


def doctor_report(home: Path) -> dict[str, Any]:
    from .config import ConfigInvalid, ConfigUnreadable, load_config
    from .paths import config_path
    from .tokenstore import TokenUnreadable, read_token

    report: dict[str, Any] = {
        "home": str(home),
        "ok": True,
        "problems": [],
    }
    cfg = config_path(home)
    try:
        if not cfg.exists():
            report["problems"].append("config absente")
            report["ok"] = False
            config = None
        else:
            config = load_config(cfg)
            report["config"] = config.to_dict()
    except ConfigUnreadable:
        report["problems"].append("config illisible")
        report["ok"] = False
        config = None
    except ConfigInvalid as exc:
        report["problems"].append(f"config invalide: {exc}")
        report["ok"] = False
        config = None

    tok = token_path(home)
    try:
        if not tok.exists():
            report["problems"].append("jeton absent")
            report["ok"] = False
        else:
            read_token(tok)
            report["tokenPresent"] = True
    except TokenUnreadable:
        report["problems"].append("jeton illisible")
        report["ok"] = False

    lock = read_lock(lock_path(home))
    if lock is None:
        report["running"] = False
    else:
        from .lock import holder_is_alive
        alive = holder_is_alive(lock)
        report["running"] = alive
        report["lock"] = lock.to_dict()
        if not alive:
            report["problems"].append("verrou obsolète")
    return report
