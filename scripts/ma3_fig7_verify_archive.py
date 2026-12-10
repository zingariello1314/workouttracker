"""Vérificateur indépendant de MA3-FIG-FINAL-SHARE.zip — mismatch = échec."""

from __future__ import annotations

import hashlib
import json
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / "docs" / "momentum-assistant" / "MA3-FIG-FINAL-SHARE.zip"
SHA_FILE = ROOT / "docs" / "momentum-assistant" / "MA3-FIG-FINAL-SHARE.sha256"


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def main() -> int:
    errors = []
    if not ARCHIVE.is_file():
        print(json.dumps({"ok": False, "error": "archive_missing"}))
        return 1
    if not SHA_FILE.is_file():
        print(json.dumps({"ok": False, "error": "sha_file_missing"}))
        return 1

    expected = SHA_FILE.read_text(encoding="utf-8").strip().split()[0].lower()
    actual = sha256_bytes(ARCHIVE.read_bytes()).lower()
    if expected != actual:
        errors.append({"type": "archive_sha_mismatch", "expected": expected, "observed": actual})

    with zipfile.ZipFile(ARCHIVE, "r") as zf:
        names = set(zf.namelist())
        if "docs/momentum-assistant/ma3-fig-evidence/MANIFEST.json" not in names:
            errors.append({"type": "manifest_missing_in_zip"})
        if "docs/momentum-assistant/MA3-FIG-FINAL-SHARE.zip" in names:
            errors.append({"type": "circular_zip_inside_zip"})
        if any(n.endswith("MA3-FIG-FINAL-SHARE.sha256") for n in names):
            # autorisé seulement si hors contenu hashé circulairement — préférer externe
            pass
        try:
            man_raw = zf.read("docs/momentum-assistant/ma3-fig-evidence/MANIFEST.json")
            man = json.loads(man_raw.decode("utf-8"))
            man_sha_raw = zf.read("docs/momentum-assistant/ma3-fig-evidence/MANIFEST.sha256").decode().strip()
            if sha256_bytes(man_raw).lower() != man_sha_raw.lower():
                errors.append({"type": "manifest_sha_mismatch_bytes"})
            # Vérifier chaque entrée
            for entry in man.get("files") or []:
                path = entry.get("path")
                if path not in names:
                    errors.append({"type": "missing_file", "path": path})
                    continue
                data = zf.read(path)
                if len(data) != entry.get("bytes"):
                    errors.append({"type": "size_mismatch", "path": path, "expected": entry.get("bytes"), "observed": len(data)})
                if sha256_bytes(data).lower() != str(entry.get("sha256")).lower():
                    errors.append({"type": "file_sha_mismatch", "path": path})
            # Manifeste ne doit pas s'auto-lister
            if any(e.get("path", "").endswith("MANIFEST.json") for e in man.get("files") or []):
                errors.append({"type": "manifest_self_listed"})
        except KeyError as exc:
            errors.append({"type": "zip_read_error", "detail": str(exc)})

    ok = len(errors) == 0
    print(json.dumps({"ok": ok, "errors": errors, "archiveSha256": actual, "fileCount": len(names) if 'names' in dir() else None}, ensure_ascii=False, indent=2))
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
