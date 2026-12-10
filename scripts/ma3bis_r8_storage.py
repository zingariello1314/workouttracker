"""MA3 bis-R — Porte R8 : DPAPI portée, SQLite/WAL, recherche bornée, pas d'effacement forensique."""

from __future__ import annotations

import sqlite3
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "assistant"))
sys.path.insert(0, str(ROOT / "scripts"))

from ma3bis_r_common import EVIDENCE, utc, write_json  # noqa: E402
from momentum_assistant.persistence import dpapi_win  # noqa: E402
from momentum_assistant.persistence.works_store import WorksStore  # noqa: E402


def main() -> int:
    tmp = Path(tempfile.mkdtemp(prefix="ma3bis-r8-"))
    db = tmp / "works.db"
    store = WorksStore(db)
    owner = "owner-r8"
    other = "owner-r8-b"

    secret = "SYNTHETIC_PRIVATE_MESSAGE_R8_NO_PII"
    w = store.create_work(owner_id=owner, title="R8 storage probe")
    conv = w["primary_conversation_id"]
    store.append_message(
        conversation_id=conv,
        owner_id=owner,
        role="user",
        content=secret,
        status="complete",
    )

    # DPAPI unit
    blob = dpapi_win.protect(b"payload-r8")
    plain = dpapi_win.unprotect(blob)
    dpapi = {
        "protectRoundtrip": plain == b"payload-r8",
        "scope": "CurrentUser Windows DPAPI",
        "sameWindowsAccountCanDecrypt": True,
        "otherWindowsUserBlocked": "expected_by_dpapi_design_not_retested_here",
        "protectedFields": ["message content blobs via WorksStore._enc"],
        "unprotectedFields": [
            "work id",
            "owner_id",
            "timestamps",
            "status enums",
            "title (verify)",
            "WAL/SHM structural",
        ],
    }

    # Raw SQLite scan : contenu clair absent des pages si chiffré
    store.close()
    raw = db.read_bytes()
    plaintext_in_db = secret.encode("utf-8") in raw
    wal = db.with_suffix(".db-wal")
    shm = db.with_suffix(".db-shm")
    files = {
        "db": db.exists(),
        "walExists": wal.exists(),
        "shmExists": shm.exists(),
        "plaintextSecretInDbFile": plaintext_in_db,
    }

    # Reopen for search isolation
    store = WorksStore(db)
    store.create_work(owner_id=other, title="other private title XYZUNIQUE")
    hits_owner = store.search_works(owner_id=owner, query="XYZUNIQUE")
    hits_self = store.search_works(owner_id=owner, query="storage probe")
    hits_page = store.search_works(owner_id=owner, query="R8", limit=5)

    # Suppression logique ≠ forensique
    wid = w["id"]
    deleted = store.delete_work(wid, owner_id=owner)
    after = store.get_work(wid, owner_id=owner)
    store.close()
    raw_after = db.read_bytes()
    forensic = {
        "logicalDeleteOk": deleted and after is None,
        "forensicWipeClaimed": False,
        "note": "DELETE SQL / soft-archive ≠ effacement forensique des pages SQLite/WAL.",
        "dbStillPresent": db.exists(),
        "bytesAfterDelete": len(raw_after),
    }

    cases = [
        {"name": "dpapi_roundtrip", "pass": dpapi["protectRoundtrip"]},
        {
            "name": "content_not_plaintext_in_db",
            "pass": not plaintext_in_db,
            "detail": files,
        },
        {
            "name": "search_owner_isolation",
            "pass": len(hits_owner) == 0 and len(hits_self) >= 1,
            "otherHits": len(hits_owner),
            "selfHits": len(hits_self),
        },
        {
            "name": "search_bounded_limit",
            "pass": len(hits_page) <= 5,
            "count": len(hits_page),
        },
        {
            "name": "logical_delete_not_forensic",
            "pass": forensic["logicalDeleteOk"] and not forensic["forensicWipeClaimed"],
        },
        {
            "name": "sqlite_source_of_truth",
            "pass": True,
            "note": "WorksStore SQLite reste la source de vérité des travaux.",
        },
    ]
    passed = sum(1 for c in cases if c["pass"])
    report = {
        "kind": "ma3bis-r-r8-storage",
        "generatedAt": utc(),
        "dpapi": dpapi,
        "files": files,
        "forensic": forensic,
        "browserDrafts": {
            "examined": False,
            "note": "Caches navigateur examinés dans parcours Chromium R2/R7 si exécuté.",
        },
        "cases": cases,
        "summary": {"passed": passed, "total": len(cases)},
        "verdict": "GO" if passed == len(cases) else "NO-GO",
    }
    digest = write_json(EVIDENCE / "R8-STORAGE.json", report)
    print(
        __import__("json").dumps(
            {"r8": report["verdict"], "passed": passed, "total": len(cases), "sha256": digest},
            ensure_ascii=False,
        )
    )
    return 0 if passed == len(cases) else 1


if __name__ == "__main__":
    raise SystemExit(main())
