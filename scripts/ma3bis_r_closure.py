"""MA3 bis-R — manifeste final (sans auto-référence) + archive partageable + empreintes."""

from __future__ import annotations

import json
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from ma3bis_r_common import (  # noqa: E402
    EVIDENCE,
    anonymize_obj,
    build_manifest,
    git_head,
    sha256_file,
    utc,
    write_json,
)


def main() -> int:
    # Collecter preuves (exclure MANIFEST* et zip)
    files = [
        p
        for p in EVIDENCE.rglob("*")
        if p.is_file()
        and p.name not in {"MANIFEST.json", "MANIFEST.sha256"}
        and p.suffix.lower() != ".zip"
        and "R1-run" not in p.name  # logs bruts locaux optionnels
    ]
    man = build_manifest(files)
    man_sha = write_json(EVIDENCE / "MANIFEST.json", man)
    (EVIDENCE / "MANIFEST.sha256").write_text(man_sha + "\n", encoding="utf-8")

    archive = ROOT / "docs" / "momentum-assistant" / "ma3bis-r-shareable-archive.zip"
    if archive.exists():
        archive.unlink()
    with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        # Inclure manifeste + sha séparés
        for p in sorted(set(files + [EVIDENCE / "MANIFEST.json", EVIDENCE / "MANIFEST.sha256"])):
            if not p.is_file():
                continue
            arc = str(p.relative_to(ROOT)).replace("\\", "/")
            zf.write(p, arcname=arc)
        # Docs de clôture s'ils existent
        for name in (
            "MA3-BIS-R-CLOSURE.md",
            "MA3-BIS-R-FINAL-EVIDENCE.json",
        ):
            doc = ROOT / "docs" / "momentum-assistant" / name
            if doc.is_file():
                zf.write(doc, arcname=f"docs/momentum-assistant/{name}")

    arch_sha = sha256_file(archive)
    meta = {
        "kind": "ma3bis-r-archive-meta",
        "generatedAt": utc(),
        "head": git_head(),
        "archive": anonymize_obj(str(archive.relative_to(ROOT)).replace("\\", "/")),
        "archiveSha256": arch_sha,
        "manifestSha256": man_sha,
        "manifestSelfExcluded": True,
        "fileCountInManifest": man["fileCount"],
    }
    write_json(EVIDENCE / "ARCHIVE-META.json", meta)
    print(json.dumps(meta, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
