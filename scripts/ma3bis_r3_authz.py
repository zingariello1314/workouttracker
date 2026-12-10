"""MA3 bis-R — Porte R3 : contrats d'autorisation métier factices (pas d'accès MA4 réel)."""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "assistant"))
sys.path.insert(0, str(ROOT / "scripts"))

from ma3bis_r_common import EVIDENCE, utc, write_json  # noqa: E402
from momentum_assistant.authz import AuthzDenial, FakeToolAuthz, ToolAuthzRequest  # noqa: E402


def case(name: str, decision, expect_allowed: bool, expect_denial: AuthzDenial | None = None) -> dict:
    ok = decision.allowed == expect_allowed
    if expect_denial is not None:
        ok = ok and decision.denial == expect_denial
    return {
        "name": name,
        "pass": ok,
        "decision": decision.public(),
        "expectAllowed": expect_allowed,
        "expectDenial": expect_denial.value if expect_denial else None,
    }


def main() -> int:
    authz = FakeToolAuthz()
    authz.register_resource("metric:alpha", "owner-A")
    authz.register_resource("metric:beta", "owner-B")

    results = []

    # 1. Identité serveur requise
    results.append(
        case(
            "unauthenticated",
            authz.authorize(
                ToolAuthzRequest(operation="fixture.echo", server_owner_id=None, arguments={"text": "x"})
            ),
            False,
            AuthzDenial.UNAUTHENTICATED,
        )
    )

    # 2. Owner navigateur ignoré / mismatch
    results.append(
        case(
            "client_owner_rejected",
            authz.authorize(
                ToolAuthzRequest(
                    operation="fixture.owner_probe",
                    server_owner_id="owner-A",
                    client_claimed_owner_id="owner-B",
                    arguments={"ownerId": "owner-B"},
                    request_id="req-1",
                    work_id="work-1",
                    conversation_id="conv-1",
                    generation_id="gen-1",
                )
            ),
            False,
            AuthzDenial.OWNER_MISMATCH,
        )
    )

    # 3. Opération inconnue
    results.append(
        case(
            "unknown_operation",
            authz.authorize(
                ToolAuthzRequest(
                    operation="sport.production.query",
                    server_owner_id="owner-A",
                    arguments={},
                )
            ),
            False,
            AuthzDenial.UNKNOWN_OPERATION,
        )
    )

    # 4. Scope invalide
    results.append(
        case(
            "scope_mismatch",
            authz.authorize(
                ToolAuthzRequest(
                    operation="fixture.echo",
                    server_owner_id="owner-A",
                    requested_scope="filesystem.read_all",
                    arguments={"text": "ok"},
                )
            ),
            False,
            AuthzDenial.SCOPE_MISMATCH,
        )
    )

    # 5. Ressource absente vs inconnue
    results.append(
        case(
            "resource_absent",
            authz.authorize(
                ToolAuthzRequest(
                    operation="fixture.synthetic_metric",
                    server_owner_id="owner-A",
                    arguments={"resourceId": "metric:missing"},
                )
            ),
            False,
            AuthzDenial.RESOURCE_ABSENT,
        )
    )
    results.append(
        case(
            "resource_unknown",
            authz.authorize(
                ToolAuthzRequest(
                    operation="fixture.synthetic_metric",
                    server_owner_id="owner-A",
                    arguments={"resourceId": "unk:xyz"},
                )
            ),
            False,
            AuthzDenial.RESOURCE_UNKNOWN,
        )
    )

    # 6. Isolation propriétaire
    results.append(
        case(
            "cross_owner",
            authz.authorize(
                ToolAuthzRequest(
                    operation="fixture.synthetic_metric",
                    server_owner_id="owner-A",
                    arguments={"resourceId": "metric:beta"},
                )
            ),
            False,
            AuthzDenial.CROSS_OWNER,
        )
    )

    # 7. Autorisé + corrélation
    results.append(
        case(
            "authorized_echo",
            authz.authorize(
                ToolAuthzRequest(
                    operation="fixture.echo",
                    server_owner_id="owner-A",
                    requested_scope="assistant.work.read",
                    arguments={"text": "hello"},
                    generation_id="g1",
                    request_id="r1",
                    conversation_id="c1",
                    work_id="w1",
                )
            ),
            True,
        )
    )
    results.append(
        case(
            "authorized_own_metric",
            authz.authorize(
                ToolAuthzRequest(
                    operation="fixture.synthetic_metric",
                    server_owner_id="owner-A",
                    arguments={"resourceId": "metric:alpha"},
                )
            ),
            True,
        )
    )

    # 8. Révocation / verrouillage
    results.append(
        case(
            "revoked_session",
            authz.authorize(
                ToolAuthzRequest(
                    operation="fixture.echo",
                    server_owner_id="owner-A",
                    session_revoked=True,
                    arguments={"text": "x"},
                )
            ),
            False,
            AuthzDenial.REVOKED,
        )
    )
    results.append(
        case(
            "app_locked",
            authz.authorize(
                ToolAuthzRequest(
                    operation="fixture.echo",
                    server_owner_id="owner-A",
                    app_locked=True,
                    arguments={"text": "x"},
                )
            ),
            False,
            AuthzDenial.LOCKED,
        )
    )

    # 9. Arguments invalides
    results.append(
        case(
            "argument_invalid",
            authz.authorize(
                ToolAuthzRequest(
                    operation="fixture.echo",
                    server_owner_id="owner-A",
                    arguments={},
                )
            ),
            False,
            AuthzDenial.ARGUMENT_INVALID,
        )
    )

    passed = sum(1 for r in results if r["pass"])
    report = {
        "kind": "ma3bis-r-r3-authz-contracts",
        "generatedAt": utc(),
        "productionMa4AccessIntroduced": False,
        "browserOwnerAsIdentityAccepted": False,
        "arbitraryIndexedDbOrFsAccess": False,
        "enginesRemainSovereign": True,
        "cases": results,
        "summary": {"passed": passed, "total": len(results)},
        "verdict": "GO" if passed == len(results) else "NO-GO",
    }
    digest = write_json(EVIDENCE / "R3-AUTHZ.json", report)
    print(
        __import__("json").dumps(
            {"r3": report["verdict"], "passed": passed, "total": len(results), "sha256": digest},
            ensure_ascii=False,
        )
    )
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    raise SystemExit(main())
