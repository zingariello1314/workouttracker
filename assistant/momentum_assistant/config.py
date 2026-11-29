"""Configuration du service. Les réglages futurs ne sont pas déclarés opérationnels."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlsplit

from .atomic import atomic_write_text

SCHEMA_VERSION = 1

# Noms réservés pour des phases ultérieures. Absents du schéma : les accepter
# ferait croire qu'ils ont un effet. Ils sont documentés, pas lus.
RESERVED_FUTURE_KEYS = (
    "enabled",
    "startupMode",
    "keepAliveAfterHost",
    "intelligenceMode",
    "voiceEnabled",
    "wakeWord",
    "memoryEnabled",
    "proactiveEnabled",
    "permissions",
)


class ConfigError(Exception):
    """Configuration refusée. Le fichier existant n'est pas réécrit."""


class ConfigUnreadable(ConfigError):
    pass


class ConfigInvalid(ConfigError):
    def __init__(self, problems: list[str]):
        self.problems = problems
        super().__init__("; ".join(problems))


@dataclass(frozen=True)
class Config:
    schema_version: int
    host: str
    port: int
    max_request_bytes: int
    request_timeout_seconds: float
    shutdown_timeout_seconds: float
    max_concurrent_connections: int
    log_max_bytes: int
    log_backups: int
    browser_origins: tuple[str, ...]

    def to_dict(self) -> dict:
        return {
            "schemaVersion": self.schema_version,
            "host": self.host,
            "port": self.port,
            "maxRequestBytes": self.max_request_bytes,
            "requestTimeoutSeconds": self.request_timeout_seconds,
            "shutdownTimeoutSeconds": self.shutdown_timeout_seconds,
            "maxConcurrentConnections": self.max_concurrent_connections,
            "logMaxBytes": self.log_max_bytes,
            "logBackups": self.log_backups,
            "browserOrigins": list(self.browser_origins),
        }


def default_config() -> Config:
    return Config(
        schema_version=SCHEMA_VERSION,
        host="127.0.0.1",
        port=8791,
        max_request_bytes=16_384,
        request_timeout_seconds=5.0,
        shutdown_timeout_seconds=8.0,
        max_concurrent_connections=8,
        log_max_bytes=262_144,
        log_backups=2,
        browser_origins=(),
    )


def _is_bool(value: object) -> bool:
    return isinstance(value, bool)


def _origin_problem(value: object) -> str | None:
    if not isinstance(value, str) or not value or value == "null":
        return "origine invalide"
    if any(ch in value for ch in " \t*") or "?" in value or "#" in value:
        return "origine invalide"
    parts = urlsplit(value)
    if parts.scheme not in {"http", "https"}:
        return "origine invalide"
    if parts.username or parts.password:
        return "origine invalide"
    if not parts.hostname or parts.port is None:
        return "origine invalide"
    if parts.path != "":
        return "origine invalide"
    if parts.query or parts.fragment:
        return "origine invalide"
    canonical = f"{parts.scheme}://{parts.hostname}:{parts.port}"
    if value != canonical:
        return "origine non canonique"
    return None


def parse_config(data: object) -> Config:
    if not isinstance(data, dict):
        raise ConfigInvalid(["la racine doit être un objet"])
    problems: list[str] = []
    unknown = sorted(set(data) - {
        "schemaVersion",
        "host",
        "port",
        "maxRequestBytes",
        "requestTimeoutSeconds",
        "shutdownTimeoutSeconds",
        "maxConcurrentConnections",
        "logMaxBytes",
        "logBackups",
        "browserOrigins",
    })
    for key in unknown:
        if key in RESERVED_FUTURE_KEYS:
            problems.append(f"{key} n'est pas encore opérationnel")
        else:
            problems.append(f"clé inconnue : {key}")

    version = data.get("schemaVersion")
    if _is_bool(version) or not isinstance(version, int):
        problems.append("schemaVersion entier attendu")
    elif version != SCHEMA_VERSION:
        problems.append(f"schemaVersion {version} non prise en charge")

    host = data.get("host")
    if host != "127.0.0.1":
        problems.append("host doit être 127.0.0.1")

    port = data.get("port")
    if _is_bool(port) or not isinstance(port, int) or not 1024 <= port <= 65535:
        problems.append("port hors plage 1024-65535")

    def bounded_int(name: str, low: int, high: int) -> int | None:
        value = data.get(name)
        if _is_bool(value) or not isinstance(value, int) or not low <= value <= high:
            problems.append(f"{name} entier hors plage {low}-{high}")
            return None
        return value

    def bounded_number(name: str, low: float, high: float) -> float | None:
        value = data.get(name)
        if _is_bool(value) or isinstance(value, bool) or not isinstance(value, (int, float)):
            problems.append(f"{name} nombre attendu")
            return None
        if not low <= float(value) <= high:
            problems.append(f"{name} hors plage {low}-{high}")
            return None
        return float(value)

    max_request = bounded_int("maxRequestBytes", 256, 1_048_576)
    timeout = bounded_number("requestTimeoutSeconds", 0.2, 30)
    shutdown = bounded_number("shutdownTimeoutSeconds", 1, 60)
    concurrent = bounded_int("maxConcurrentConnections", 1, 64)
    log_max = bounded_int("logMaxBytes", 4_096, 5_242_880)
    backups = bounded_int("logBackups", 1, 5)
    origins = data.get("browserOrigins")
    parsed_origins: list[str] = []
    if not isinstance(origins, list):
        problems.append("browserOrigins doit être une liste")
    else:
        for item in origins:
            reason = _origin_problem(item)
            if reason:
                problems.append(reason)
            elif isinstance(item, str):
                parsed_origins.append(item)

    if problems or None in {max_request, timeout, shutdown, concurrent, log_max, backups}:
        raise ConfigInvalid(problems or ["configuration invalide"])
    if not isinstance(port, int):
        raise ConfigInvalid(problems)
    return Config(
        schema_version=SCHEMA_VERSION,
        host="127.0.0.1",
        port=port,
        max_request_bytes=max_request or 0,
        request_timeout_seconds=timeout or 0,
        shutdown_timeout_seconds=shutdown or 0,
        max_concurrent_connections=concurrent or 0,
        log_max_bytes=log_max or 0,
        log_backups=backups or 0,
        browser_origins=tuple(parsed_origins),
    )


def load_config(path: Path) -> Config:
    try:
        raw = path.read_text(encoding="utf-8-sig")
    except FileNotFoundError:
        raise
    except OSError as exc:
        raise ConfigUnreadable("config.json illisible") from exc
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise ConfigUnreadable("config.json illisible") from exc
    if not isinstance(data, dict):
        raise ConfigUnreadable("config.json illisible")
    return parse_config(data)


def save_config(path: Path, config: Config) -> None:
    """Refuse d'écraser un fichier présent mais illisible."""
    if path.exists():
        load_config(path)
    text = json.dumps(config.to_dict(), ensure_ascii=False, indent=2) + "\n"
    atomic_write_text(path, text)


def ensure_config(path: Path) -> Config:
    if not path.exists():
        config = default_config()
        save_config(path, config)
        return config
    return load_config(path)
