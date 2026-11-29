"""Utilitaires de test : profils isolés, ports libres, sous-processus."""

from __future__ import annotations

import json
import os
import socket
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


def write_profile(home: Path, *, port: int | None = None, origins: list[str] | None = None) -> int:
    home.mkdir(parents=True, exist_ok=True)
    chosen = port or free_port()
    config = {
        "schemaVersion": 1,
        "host": "127.0.0.1",
        "port": chosen,
        "maxRequestBytes": 16_384,
        "requestTimeoutSeconds": 5.0,
        "shutdownTimeoutSeconds": 8.0,
        "maxConcurrentConnections": 8,
        "logMaxBytes": 65_536,
        "logBackups": 1,
        "browserOrigins": origins or [],
    }
    (home / "config.json").write_text(
        json.dumps(config, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return chosen


def env_for(home: Path) -> dict[str, str]:
    env = os.environ.copy()
    env["MOMENTUM_ASSISTANT_HOME"] = str(home)
    env["PYTHONPATH"] = str(ROOT) + os.pathsep + env.get("PYTHONPATH", "")
    # Empêche l'usage accidentel du venv backend.
    env.pop("VIRTUAL_ENV", None)
    # Tests : provider factice (Ollama n'est pas une dépendance des CI/unitaires).
    env.setdefault("MA_PROVIDER", "fake")
    return env


def write_ai_profile(home: Path, *, provider: str = "fake", model: str = "fake-local") -> None:
    home.mkdir(parents=True, exist_ok=True)
    ai = {
        "schemaVersion": 1,
        "provider": provider,
        "ollamaBaseUrl": "http://127.0.0.1:11434",
        "model": model,
        "systemPromptId": "momentum-assistant-v1",
        "numCtx": 4096,
        "temperature": 0.2,
        "topP": 0.9,
        "keepAlive": "0",
        "maxHistoryMessages": 12,
        "maxHistoryChars": 4000,
        "generationTimeoutSeconds": 30.0,
        "allowModelPull": False,
    }
    (home / "ai.json").write_text(json.dumps(ai, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def start_service(home: Path, *, python: str | None = None) -> subprocess.Popen:
    exe = python or sys.executable
    # DEVNULL : un PIPE non lu finit par bloquer le processus enfant sous Windows.
    return subprocess.Popen(
        [exe, "-m", "momentum_assistant", "--home", str(home), "start"],
        cwd=str(ROOT),
        env=env_for(home),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def wait_health(home: Path, *, timeout: float = 8.0) -> bool:
    from momentum_assistant.service import client_call

    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            status, payload = client_call(home, "GET", "/v1/health", timeout=1.0)
            if status == 200 and payload.get("ok"):
                return True
        except Exception:
            time.sleep(0.1)
            continue
        time.sleep(0.1)
    return False


def stop_service(home: Path) -> int:
    exe = sys.executable
    completed = subprocess.run(
        [exe, "-m", "momentum_assistant", "--home", str(home), "stop"],
        cwd=str(ROOT),
        env=env_for(home),
        capture_output=True,
        text=True,
        timeout=20,
    )
    return completed.returncode
