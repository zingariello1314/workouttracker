"""Utilitaires communs MA3 bis-R — anonymisation + empreintes + manifeste sans auto-référence."""

from __future__ import annotations

import hashlib
import json
import os
import re
import socket
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / "docs" / "momentum-assistant" / "ma3bis-r-evidence"
EVIDENCE.mkdir(parents=True, exist_ok=True)

# Patterns à anonymiser dans les diagnostics partageables.
_ABS_PATH = re.compile(
    r"(?i)([A-Z]:\\Users\\)([^\\\/\s\"']+)",
)
_HOME_POSIX = re.compile(r"(/Users/)([^/\s\"']+)")
_FILE_URI = re.compile(r"(file:///?)([A-Za-z]:)?/Users/([^/\s\"']+)")


def utc() -> str:
    return datetime.now(timezone.utc).isoformat()


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def anonymize_text(text: str, *, account: str | None = None) -> str:
    """Remplace chemins absolus, comptes Windows et motifs sensibles."""
    acct = account or os.environ.get("USERNAME") or os.environ.get("USER") or ""
    out = text
    if acct:
        out = out.replace(acct, "<USER>")
        out = out.replace(acct.lower(), "<USER>")
        out = out.replace(acct.upper(), "<USER>")
    out = _ABS_PATH.sub(r"\1<USER>", out)
    out = _HOME_POSIX.sub(r"\1<USER>", out)
    out = _FILE_URI.sub(r"\1\2/Users/<USER>", out)
    # Jetons : urlsafe / hex très longs — ne pas masquer les SHA-256 (64 hex).
    out = re.sub(r"\b[A-Za-z0-9_-]{43,}\b", lambda m: m.group(0) if re.fullmatch(r"[a-fA-F0-9]{64}", m.group(0)) else "<REDACTED_TOKEN>", out)
    out = re.sub(r"\b[a-fA-F0-9]{65,}\b", "<REDACTED_TOKEN>", out)
    # Bearer
    out = re.sub(r"(?i)(bearer\s+)\S+", r"\1<REDACTED>", out)
    return out


def anonymize_obj(obj: Any, *, account: str | None = None) -> Any:
    if isinstance(obj, str):
        return anonymize_text(obj, account=account)
    if isinstance(obj, list):
        return [anonymize_obj(x, account=account) for x in obj]
    if isinstance(obj, dict):
        return {str(k): anonymize_obj(v, account=account) for k, v in obj.items()}
    return obj


def write_json(path: Path, payload: Any, *, anonymize: bool = True) -> str:
    data = anonymize_obj(payload) if anonymize else payload
    text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    return sha256_bytes(text.encode("utf-8"))


def build_manifest(files: list[Path], *, exclude_names: set[str] | None = None) -> dict:
    """Manifeste vérifiable : n'inclut PAS le manifeste lui-même ni son empreinte interne."""
    exclude = exclude_names or {"MANIFEST.json", "MANIFEST.sha256"}
    entries = []
    for p in sorted(files, key=lambda x: str(x).lower()):
        if not p.is_file():
            continue
        if p.name in exclude:
            continue
        rel = str(p.relative_to(ROOT)).replace("\\", "/")
        entries.append(
            {
                "path": anonymize_text(rel),
                "sha256": sha256_file(p),
                "bytes": p.stat().st_size,
            }
        )
    return {
        "kind": "ma3bis-r-manifest",
        "generatedAt": utc(),
        "fileCount": len(entries),
        "files": entries,
        "note": "Le manifeste s'exclut lui-même ; empreinte séparée dans MANIFEST.sha256",
    }


def port_open(port: int, host: str = "127.0.0.1") -> bool:
    s = socket.socket()
    s.settimeout(1.0)
    try:
        s.connect((host, port))
        s.close()
        return True
    except OSError:
        return False


def git_head() -> str | None:
    try:
        import subprocess

        out = subprocess.check_output(
            ["git", "rev-parse", "HEAD"],
            cwd=str(ROOT),
            text=True,
            timeout=10,
        ).strip()
        return out or None
    except Exception:  # noqa: BLE001
        return None
