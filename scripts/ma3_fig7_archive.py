"""MA3 FIG-7 — Manifeste LF, ZIP, SHA externe, vérificateur indépendant."""

from __future__ import annotations

import hashlib
import json
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from ma3_fig_common import EVIDENCE, anonymize_obj, git_head, sha256_file, utc, write_json  # noqa: E402

ARCHIVE = ROOT / "docs" / "momentum-assistant" / "MA3-FIG-FINAL-SHARE.zip"
ARCHIVE_SHA_FILE = ROOT / "docs" / "momentum-assistant" / "MA3-FIG-FINAL-SHARE.sha256"
VERIFY_SCRIPT_NOTE = "scripts/ma3_fig7_verify_archive.py"


def build_manifest(files: list[Path]) -> dict:
    entries = []
    exclude = {"MANIFEST.json", "MANIFEST.sha256", "ARCHIVE-META.json"}
    for p in sorted(files, key=lambda x: str(x).lower()):
        if not p.is_file() or p.name in exclude:
            continue
        if p.suffix.lower() == ".zip":
            continue
        rel = str(p.relative_to(ROOT)).replace("\\", "/")
        entries.append({"path": rel, "sha256": sha256_file(p), "bytes": p.stat().st_size})
    return {
        "kind": "ma3-fig-manifest",
        "generatedAt": utc(),
        "head": git_head(),
        "fileCount": len(entries),
        "files": entries,
        "note": "Manifeste exclu de sa propre liste ; empreinte séparée MANIFEST.sha256",
        "lineEnding": "LF",
        "encoding": "utf-8",
    }


def main() -> int:
    # 1-4 preuves déjà écrites
    files = [p for p in EVIDENCE.rglob("*") if p.is_file()]
    # Inclure docs clôture si présents
    for name in (
        "MA3-FIG-CLOSURE.md",
        "MA3-FIG-FINAL-EVIDENCE.json",
        "MA3-FIG-MA4-PREP.md",
        "MA3-FIG-MATURITY.md",
        "MA3-FIG-RISK-REGISTER.md",
    ):
        doc = ROOT / "docs" / "momentum-assistant" / name
        if doc.is_file():
            files.append(doc)

    man = build_manifest(files)
    man_sha = write_json(EVIDENCE / "MANIFEST.json", man)
    (EVIDENCE / "MANIFEST.sha256").write_text(man_sha + "\n", encoding="utf-8", newline="\n")

    if ARCHIVE.exists():
        ARCHIVE.unlink()

    with zipfile.ZipFile(ARCHIVE, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        to_zip = []
        for p in files:
            if p.is_file() and p.suffix.lower() != ".zip":
                to_zip.append(p)
        to_zip.extend([EVIDENCE / "MANIFEST.json", EVIDENCE / "MANIFEST.sha256"])
        seen = set()
        for p in sorted(set(to_zip), key=lambda x: str(x)):
            if not p.is_file():
                continue
            key = str(p.resolve())
            if key in seen:
                continue
            seen.add(key)
            zf.write(p, arcname=str(p.relative_to(ROOT)).replace("\\", "/"))

    arch_sha = sha256_file(ARCHIVE)
    # Empreinte ZIP externe au ZIP — pas de dépendance circulaire
    ARCHIVE_SHA_FILE.write_text(arch_sha + "\n", encoding="utf-8", newline="\n")

    meta = {
        "kind": "ma3-fig-archive-meta",
        "generatedAt": utc(),
        "head": git_head(),
        "archive": "docs/momentum-assistant/MA3-FIG-FINAL-SHARE.zip",
        "archiveSha256File": "docs/momentum-assistant/MA3-FIG-FINAL-SHARE.sha256",
        "archiveSha256": arch_sha,
        "manifestSha256": man_sha,
        "manifestSelfExcluded": True,
        "zipShaNotInsideZip": True,
        "verifyScript": VERIFY_SCRIPT_NOTE,
    }
    # ARCHIVE-META hors ZIP volontairement (évite circularité avec hash zip)
    write_json(EVIDENCE / "ARCHIVE-META.json", meta)
    print(json.dumps(meta, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
