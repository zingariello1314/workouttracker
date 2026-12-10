"""Utilitaires MA3 FIG — isolation stockage + assertions explicites + anonymisation."""

from __future__ import annotations

import hashlib
import json
import os
import re
import socket
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / "docs" / "momentum-assistant" / "ma3-fig-evidence"
EVIDENCE.mkdir(parents=True, exist_ok=True)

# Ne pas masquer les SHA-256 (64 hex) ; masquer jetons urlsafe / secrets.
_ABS_PATH = re.compile(r"(?i)([A-Z]:\\Users\\)([^\\\/\s\"']+)")
_HOME_POSIX = re.compile(r"(/Users/)([^/\s\"']+)")


def utc() -> str:
    return datetime.now(timezone.utc).isoformat()


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def anonymize_text(text: str) -> str:
    acct = os.environ.get("USERNAME") or os.environ.get("USER") or ""
    out = text
    if acct:
        out = out.replace(acct, "<USER>")
    out = _ABS_PATH.sub(r"\1<USER>", out)
    out = _HOME_POSIX.sub(r"\1<USER>", out)
    out = re.sub(r"(?i)(bearer\s+)\S+", r"\1<REDACTED>", out)

    def _tok(m: re.Match[str]) -> str:
        s = m.group(0)
        # Empreintes SHA-256 et identifiants snake_case de tests : conserver.
        if re.fullmatch(r"[a-fA-F0-9]{64}", s):
            return s
        if "_" in s:
            return s
        return "<REDACTED_TOKEN>"

    out = re.sub(r"\b[A-Za-z0-9_-]{43,}\b", _tok, out)
    return out


def anonymize_obj(obj: Any) -> Any:
    if isinstance(obj, str):
        return anonymize_text(obj)
    if isinstance(obj, list):
        return [anonymize_obj(x) for x in obj]
    if isinstance(obj, dict):
        return {str(k): anonymize_obj(v) for k, v in obj.items()}
    return obj


def write_json(path: Path, payload: Any, *, newline: str = "\n") -> str:
    """Écrit JSON UTF-8 avec LF explicite ; retourne SHA-256 des octets écrits."""
    data = anonymize_obj(payload)
    text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    if newline != "\n":
        text = text.replace("\n", newline)
    raw = text.encode("utf-8")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(raw)
    return sha256_bytes(raw)


def port_open(port: int, host: str = "127.0.0.1") -> bool:
    s = socket.socket()
    s.settimeout(1.0)
    try:
        s.connect((host, port))
        s.close()
        return True
    except OSError:
        return False


def assert_case(name: str, expected: Any, observed: Any, *, ok: bool | None = None) -> dict:
    passed = (expected == observed) if ok is None else bool(ok)
    return {
        "name": name,
        "expected": expected,
        "observed": observed,
        "pass": passed,
    }


def isolated_home(prefix: str = "ma3-fig-") -> Path:
    """Répertoire assistant isolé — jamais le profil personnel utilisateur."""
    base = EVIDENCE / "isolated-homes"
    base.mkdir(parents=True, exist_ok=True)
    d = Path(tempfile.mkdtemp(prefix=prefix, dir=str(base)))
    return d


def git_head() -> str | None:
    try:
        import subprocess

        return subprocess.check_output(
            ["git", "rev-parse", "HEAD"], cwd=str(ROOT), text=True, timeout=10
        ).strip()
    except Exception:  # noqa: BLE001
        return None
