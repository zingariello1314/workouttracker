"""Configuration de cycle de vie — versionnée, prudente par défaut (MA3-A)."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path

from .atomic import atomic_write_text

SCHEMA_VERSION = 1


@dataclass(frozen=True)
class LifecycleConfig:
    schema_version: int
    enabled: bool
    start_mode: str  # manual | on_open (préparé) | with_windows (préparé, désactivé)
    start_with_windows: bool
    keep_alive_after_host: bool
    preload_model: bool
    model_keep_alive: str
    local_only: bool
    microphone_default_closed: bool

    def to_dict(self) -> dict:
        return {
            "schemaVersion": self.schema_version,
            "enabled": self.enabled,
            "startMode": self.start_mode,
            "startWithWindows": self.start_with_windows,
            "keepAliveAfterHost": self.keep_alive_after_host,
            "preloadModel": self.preload_model,
            "modelKeepAlive": self.model_keep_alive,
            "localOnly": self.local_only,
            "microphoneDefaultClosed": self.microphone_default_closed,
            "operationalNotes": {
                "startWithWindows": "non opérationnel sans autorisation explicite",
                "keepAliveAfterHost": "onglet fermé ≠ signal fiable d'arrêt",
                "on_open": "préparé ; non activé par défaut",
            },
        }


def default_lifecycle_config() -> LifecycleConfig:
    return LifecycleConfig(
        schema_version=SCHEMA_VERSION,
        enabled=False,
        start_mode="manual",
        start_with_windows=False,
        keep_alive_after_host=False,
        preload_model=False,
        model_keep_alive="5m",
        local_only=True,
        microphone_default_closed=True,
    )


def lifecycle_path(home: Path) -> Path:
    return home / "lifecycle.json"


def parse_lifecycle(data: object) -> LifecycleConfig:
    base = default_lifecycle_config()
    if not isinstance(data, dict):
        return base
    start_mode = str(data.get("startMode", base.start_mode))
    if start_mode not in {"manual", "on_open", "with_windows"}:
        start_mode = "manual"
    # Force prudent: with_windows never auto-true from parse without explicit flag
    start_with_windows = bool(data.get("startWithWindows", False)) and False
    return LifecycleConfig(
        schema_version=int(data.get("schemaVersion", SCHEMA_VERSION)),
        enabled=bool(data.get("enabled", False)),
        start_mode="manual" if start_mode == "with_windows" else start_mode,
        start_with_windows=False,
        keep_alive_after_host=bool(data.get("keepAliveAfterHost", False)),
        preload_model=bool(data.get("preloadModel", False)),
        model_keep_alive=str(data.get("modelKeepAlive", base.model_keep_alive)),
        local_only=bool(data.get("localOnly", True)),
        microphone_default_closed=bool(data.get("microphoneDefaultClosed", True)),
    )


def ensure_lifecycle(home: Path) -> LifecycleConfig:
    path = lifecycle_path(home)
    if not path.exists():
        cfg = default_lifecycle_config()
        atomic_write_text(path, json.dumps(cfg.to_dict(), ensure_ascii=False, indent=2) + "\n")
        return cfg
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return default_lifecycle_config()
    return parse_lifecycle(data)
