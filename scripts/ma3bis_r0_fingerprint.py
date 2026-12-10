"""MA3 bis-R — Porte R0 : empreinte initiale + manifeste sans auto-référence."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from ma3bis_r_common import (  # noqa: E402
    EVIDENCE,
    anonymize_obj,
    build_manifest,
    git_head,
    port_open,
    sha256_file,
    utc,
    write_json,
)

SIGNIFICANT = [
    "assistant/scripts/ollama_portable.py",
    "assistant/momentum_assistant/persistence/works_store.py",
    "assistant/momentum_assistant/persistence/dpapi_win.py",
    "assistant/momentum_assistant/pairing.py",
    "assistant/momentum_assistant/authz/tool_authz.py",
    "assistant/momentum_assistant/conversation/engine.py",
    "assistant/momentum_assistant/server.py",
    "backend/api_v1_assistant_host.py",
    "src/modules/intelligence/runtime/AssistantRuntimeContext.jsx",
    "src/modules/intelligence/runtime/assistantClient.js",
    "src/modules/intelligence/runtime/worksSync.js",
    "src/modules/intelligence/spaces/WorkspaceSpace.jsx",
    "src/context/AppLockContext.jsx",
    "scripts/ma3bis_r_common.py",
]


def git_status_porcelain() -> list[str]:
    try:
        raw = subprocess.check_output(
            ["git", "status", "--porcelain"],
            cwd=str(ROOT),
            text=True,
            timeout=30,
        )
        return [anonymize_obj(ln) for ln in raw.splitlines() if ln.strip()]
    except Exception as exc:  # noqa: BLE001
        return [f"error:{exc}"]


def main() -> int:
    sig = []
    for rel in SIGNIFICANT:
        p = ROOT / rel
        if not p.is_file():
            sig.append({"path": rel, "missing": True})
            continue
        sig.append(
            {
                "path": rel.replace("\\", "/"),
                "sha256": sha256_file(p),
                "bytes": p.stat().st_size,
            }
        )

    dirty = git_status_porcelain()
    # Ne pas lister le contenu de auth_server.db — juste le nom.
    dirty_safe = []
    for ln in dirty:
        if "auth_server.db" in ln:
            dirty_safe.append(ln.split("auth_server.db")[0] + "auth_server.db  # binary omitted")
        else:
            dirty_safe.append(ln)

    report = {
        "kind": "ma3bis-r-r0-fingerprint",
        "generatedAt": utc(),
        "head": git_head(),
        "ports": {
            "8000_backend": port_open(8000),
            "3001_frontend": port_open(3001),
            "8791_assistant": port_open(8791),
            "11434_ollama": port_open(11434),
        },
        "dirtyWorktree": dirty_safe,
        "parallelWorksPreserved": True,
        "note": "Aucun reset/stash ; travaux parallèles préservés.",
        "significantFiles": sig,
        "anonymization": {
            "absolutePaths": True,
            "windowsAccount": True,
            "longHexTokens": True,
            "bearer": True,
        },
    }
    digest = write_json(EVIDENCE / "R0-FINGERPRINT.json", report)

    # Manifeste partiel R0 (sera enrichi à la clôture).
    files = [EVIDENCE / "OPENING-FINGERPRINT.json", EVIDENCE / "R0-FINGERPRINT.json"]
    files = [f for f in files if f.exists()]
    man = build_manifest(files)
    man_path = EVIDENCE / "MANIFEST.json"
    man_sha = write_json(man_path, man)
    # Empreinte séparée — le manifeste ne s'auto-référence pas.
    (EVIDENCE / "MANIFEST.sha256").write_text(man_sha + "\n", encoding="utf-8")

    print(json_dumps({"r0": "ok", "fingerprintSha256": digest, "manifestSha256": man_sha}))
    return 0


def json_dumps(obj: dict) -> str:
    import json

    return json.dumps(obj, ensure_ascii=False)


if __name__ == "__main__":
    raise SystemExit(main())
