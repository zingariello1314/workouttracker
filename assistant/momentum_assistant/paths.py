"""Emplacement du profil d'exécution, distinct de Jarvis et de Momentum."""

from __future__ import annotations

import os
from pathlib import Path

ENV_HOME = "MOMENTUM_ASSISTANT_HOME"


def resolve_home(explicit: str | None = None) -> Path:
    if explicit:
        return Path(explicit).expanduser().resolve()
    env = os.environ.get(ENV_HOME)
    if env:
        return Path(env).expanduser().resolve()
    local = os.environ.get("LOCALAPPDATA")
    if not local:
        local = str(Path.home() / "AppData" / "Local")
    return Path(local) / "MomentumAssistant"


def config_path(home: Path) -> Path:
    return home / "config.json"


def token_path(home: Path) -> Path:
    return home / "token"


def lock_path(home: Path) -> Path:
    return home / "instance.lock"


def log_path(home: Path) -> Path:
    return home / "assistant.log"


def runtime_path(home: Path) -> Path:
    return home / "runtime.json"
