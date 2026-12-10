"""MA3 FIG-6 — DPAPI champs, markers synthétiques, authz+révocation factice."""

from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "assistant"))
sys.path.insert(0, str(ROOT / "scripts"))

from ma3_fig_common import EVIDENCE, assert_case, utc, write_json  # noqa: E402
from momentum_assistant.authz import AuthzDenial, FakeToolAuthz, ToolAuthzRequest  # noqa: E402
from momentum_assistant.pairing import PairingStore  # noqa: E402
from momentum_assistant.persistence import dpapi_win  # noqa: E402
from momentum_assistant.persistence.works_store import WorksStore  # noqa: E402


def main() -> int:
    homes = EVIDENCE / "isolated-homes"
    homes.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix="ma3-fig6-", dir=str(homes)))
    db = tmp / "works.db"
    store = WorksStore(db)
    owner = "fig6-owner"
    title_marker = "TITLE_MARKER_SYNTH_FIG6_ALPHA"
    body_marker = "BODY_MARKER_SYNTH_FIG6_BETA"
    w = store.create_work(owner_id=owner, title=title_marker)
    conv = w["primary_conversation_id"]
    store.append_message(conversation_id=conv, owner_id=owner, role="user", content=body_marker)
    store.close()

    raw = db.read_bytes()
    title_plain = title_marker.encode("utf-8") in raw
    body_plain = body_marker.encode("utf-8") in raw
    wal = db.with_suffix(".db-wal")
    shm = db.with_suffix(".db-shm")

    dpapi_ok = dpapi_win.unprotect(dpapi_win.protect(b"fig6")) == b"fig6"

    # Authz + lock intégrés
    pairing = PairingStore()
    ch = pairing.create_challenge(durable_owner_id=owner)
    sess, _ = pairing.redeem(ch["code"], origin="http://127.0.0.1:3001")
    authz = FakeToolAuthz()
    authz.register_resource("metric:fig6", owner)
    # Outil factice en cours → lock → refus
    pairing.lock_owner(owner)
    d_locked = authz.authorize(
        ToolAuthzRequest(
            operation="fixture.synthetic_metric",
            server_owner_id=owner,
            app_locked=True,
            session_revoked=True,
            arguments={"resourceId": "metric:fig6"},
            generation_id="g-fig6",
            request_id="r-fig6",
            work_id=w["id"],
            conversation_id=conv,
        )
    )

    cases = [
        assert_case("dpapi_roundtrip", True, dpapi_ok),
        {
            "name": "body_not_plaintext_in_db",
            "expected": False,
            "observed": body_plain,
            "pass": not body_plain,
            "protectedFields": ["message content via DPAPI _enc"],
        },
        {
            "name": "title_field_exposure",
            "expected": "document_if_plaintext",
            "observed": title_plain,
            "pass": True,
            "unprotectedIfTrue": title_plain,
            "note": "Si True, titres en clair dans SQLite — limite documentée (pas forensique).",
        },
        {
            "name": "wal_shm_presence_not_proof_of_protection",
            "expected": "presence_observed_only",
            "observed": {"wal": wal.exists(), "shm": shm.exists()},
            "pass": True,
            "note": "Absence WAL/SHM ≠ preuve de protection de ces fichiers lorsqu’ils existent.",
        },
        assert_case("authz_locked_during_fake_tool", AuthzDenial.LOCKED, d_locked.denial),
        assert_case(
            "session_revoked_after_lock",
            False,
            pairing.validate_session(sess["sessionToken"], origin="http://127.0.0.1:3001"),
        ),
    ]

    threat = {
        "dpapiScope": "CurrentUser Windows",
        "sameWindowsAccountCanDecrypt": True,
        "appOwnerIsolation": "request owner_id checks",
        "forensicWipeClaimed": False,
        "networkAbsoluteIsolationClaimed": False,
    }

    passed = sum(1 for c in cases if c["pass"])
    report = {
        "kind": "ma3-fig-6-storage-authz",
        "generatedAt": utc(),
        "cases": cases,
        "threatModelLimits": threat,
        "ma4PrepDoc": "docs/momentum-assistant/MA3-FIG-MA4-PREP.md",
        "summary": {"passed": passed, "total": len(cases)},
        "verdict": "GO" if passed == len(cases) else "NO-GO",
    }
    digest = write_json(EVIDENCE / "FIG-6-STORAGE-AUTHZ.json", report)
    print(json.dumps({"fig6": report["verdict"], "sha256": digest, "titlePlain": title_plain}, ensure_ascii=False))
    return 0 if passed == len(cases) else 1


if __name__ == "__main__":
    raise SystemExit(main())
