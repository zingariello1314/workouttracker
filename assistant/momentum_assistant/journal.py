"""Journal borné. Les jetons et les corps de requête n'y entrent pas."""

from __future__ import annotations

import logging
import re
from logging.handlers import RotatingFileHandler
from pathlib import Path

_LOGGER_NAME = "momentum_assistant"
_BEARER = re.compile(r"Bearer\s+\S+", re.IGNORECASE)


def _redact(text: str, secrets: tuple[str, ...]) -> str:
    cleaned = text
    for secret in secrets:
        if secret and secret in cleaned:
            cleaned = cleaned.replace(secret, "[redacted]")
    return _BEARER.sub("Bearer [redacted]", cleaned)


class _RedactFilter(logging.Filter):
    def __init__(self, secrets: list[str]) -> None:
        super().__init__()
        self.secrets = secrets

    def filter(self, record: logging.LogRecord) -> bool:
        secrets = tuple(self.secrets)
        record.msg = _redact(str(record.msg), secrets)
        if record.args:
            record.args = tuple(_redact(str(arg), secrets) for arg in record.args)
        return True


class Journal:
    def __init__(self, path: Path, max_bytes: int, backups: int) -> None:
        self.path = path
        self.secrets: list[str] = []
        path.parent.mkdir(parents=True, exist_ok=True)
        self._logger = logging.getLogger(f"{_LOGGER_NAME}.{id(self)}")
        self._logger.setLevel(logging.INFO)
        self._logger.propagate = False
        handler = RotatingFileHandler(
            path,
            maxBytes=max_bytes,
            backupCount=backups,
            encoding="utf-8",
        )
        handler.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(message)s"))
        self._filter = _RedactFilter(self.secrets)
        handler.addFilter(self._filter)
        self._logger.handlers.clear()
        self._logger.addHandler(handler)

    def register_secret(self, value: str) -> None:
        if value and value not in self.secrets:
            self.secrets.append(value)

    def info(self, message: str) -> None:
        self._logger.info("%s", message)

    def warning(self, message: str) -> None:
        self._logger.warning("%s", message)

    def close(self) -> None:
        for handler in list(self._logger.handlers):
            handler.close()
            self._logger.removeHandler(handler)
