"""MA3 FIG-1 — Verrouillage serveur + révocation (isolation ; santé /v1/health)."""

from __future__ import annotations

import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "assistant"))
sys.path.insert(0, str(ROOT / "scripts"))

from ma3_fig_common import EVIDENCE, anonymize_obj, assert_case, port_open, utc, write_json  # noqa: E402
from momentum_assistant.pairing import PairingStore  # noqa: E402
from momentum_assistant.authz import FakeToolAuthz, ToolAuthzRequest, AuthzDenial  # noqa: E402


def http_json(method: str, url: str, body: dict | None = None, token: str | None = None, *, origin: str | None = None) -> dict:
    data = None if body is None else json.dumps(body).encode("utf-8")
    headers = {"Content-Type": "application/json", "Accept": "application/json"}
    if origin:
        headers["Origin"] = origin
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            raw = resp.read()
            return {"status": resp.status, "json": json.loads(raw.decode("utf-8")) if raw else None}
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            parsed = json.loads(raw.decode("utf-8")) if raw else None
        except json.JSONDecodeError:
            parsed = {"raw": raw[:400].decode("utf-8", errors="replace")}
        return {"status": e.code, "json": parsed}
    except Exception as exc:  # noqa: BLE001
        return {"status": 0, "error": f"{type(exc).__name__}: {exc}"}


def unit_lock_authority() -> dict:
    store = PairingStore()
    cases = []
    ch = store.create_challenge(durable_owner_id="fig-owner-A")
    s1, e1 = store.redeem(ch["code"], origin="http://127.0.0.1:3001")
    ch2 = store.create_challenge(durable_owner_id="fig-owner-A")
    s2, e2 = store.redeem(ch2["code"], origin="http://127.0.0.1:3001")
    chb = store.create_challenge(durable_owner_id="fig-owner-B")
    sb, eb = store.redeem(chb["code"], origin="http://127.0.0.1:3001")
    cases.append(assert_case("sessions_created", True, True, ok=not any([e1, e2, eb]) and bool(s1 and s2 and sb)))

    # Challenge pending then lock invalidates
    ch_pending = store.create_challenge(durable_owner_id="fig-owner-A")
    lock = store.lock_owner("fig-owner-A")
    cases.append(assert_case("lock_revokes_a", 2, lock.get("revokedCount")))
    cases.append(assert_case("challenge_invalidated", True, lock.get("challengeInvalidated")))
    cases.append(
        assert_case(
            "a_tokens_invalid",
            False,
            store.validate_session(s1["sessionToken"], origin="http://127.0.0.1:3001"),
        )
    )
    cases.append(
        assert_case(
            "b_preserved",
            True,
            store.validate_session(sb["sessionToken"], origin="http://127.0.0.1:3001"),
        )
    )

    # Pairing while locked
    ch_locked = store.create_challenge(durable_owner_id="fig-owner-A")
    cases.append(assert_case("challenge_while_locked", "owner_locked", ch_locked.get("error")))

    # Pending code from before lock — already invalidated; new redeem of pending code
    sess, err = store.redeem(ch_pending["code"], origin="http://127.0.0.1:3001")
    cases.append(assert_case("redeem_prelock_code", "pair_code_used", err))

    # Unlock does not revive
    unlock = store.unlock_owner("fig-owner-A")
    cases.append(assert_case("unlock_ok", True, unlock.get("unlocked")))
    cases.append(
        assert_case(
            "old_token_still_dead",
            False,
            store.validate_session(s1["sessionToken"], origin="http://127.0.0.1:3001"),
        )
    )

    # Re-pair after unlock
    ch3 = store.create_challenge(durable_owner_id="fig-owner-A")
    s3, e3 = store.redeem(ch3["code"], origin="http://127.0.0.1:3001")
    cases.append(assert_case("repair_after_unlock", True, bool(s3) and e3 is None))

    # Authz fixture tied to lock
    authz = FakeToolAuthz()
    d = authz.authorize(
        ToolAuthzRequest(
            operation="fixture.echo",
            server_owner_id="fig-owner-A",
            app_locked=True,
            arguments={"text": "x"},
        )
    )
    cases.append(assert_case("authz_locked", AuthzDenial.LOCKED, d.denial))

    # Negative control: banc détecte un faux succès
    fake_pass = assert_case("negative_control_detects_fail", True, False)
    cases.append(assert_case("negative_control_failed_as_expected", False, fake_pass["pass"]))

    return {
        "cases": cases,
        "pass": all(c["pass"] for c in cases),
        "lockSample": anonymize_obj(lock),
        "unlockSample": anonymize_obj(unlock),
    }


def health_contract() -> dict:
    """Explique healthUnaffected:false — mauvais endpoint /health vs /v1/health (+ auth)."""
    if not port_open(8791):
        return {"executed": False, "reason": "8791_down"}
    token_path = Path.home() / ".momentum-assistant" / "token"
    master = token_path.read_text(encoding="utf-8").strip() if token_path.is_file() else None
    wrong = http_json("GET", "http://127.0.0.1:8791/health")
    right_noauth = http_json("GET", "http://127.0.0.1:8791/v1/health")
    right = http_json("GET", "http://127.0.0.1:8791/v1/health", token=master) if master else {"status": 0}
    return {
        "executed": True,
        "wrongEndpoint_/health": {"status": wrong.get("status"), "note": "hors contrat"},
        "contractEndpoint_/v1/health_noauth": {"status": right_noauth.get("status"), "note": "401 attendu sans Bearer"},
        "contractEndpoint_/v1/health_master": {"status": right.get("status"), "ok": right.get("status") == 200},
        "explanation": (
            "R2 healthUnaffected:false : probe anonyme sur /health (hors contrat). "
            "Le contrat réel est GET /v1/health avec Bearer (master ou session). "
            "Ce n'est pas une panne du service lorsque /v1/health authentifié répond 200."
        ),
        "pass": right.get("status") == 200,
    }


def live_privacy_lock() -> dict:
    if not port_open(8791):
        return {"executed": False, "reason": "8791_down"}
    token_path = Path.home() / ".momentum-assistant" / "token"
    if not token_path.is_file():
        return {"executed": False, "reason": "master_token_missing"}
    master = token_path.read_text(encoding="utf-8").strip()
    base = "http://127.0.0.1:8791"
    origin = "http://127.0.0.1:3001"

    # Ensure origins
    # Create work under owner via pair
    ch = http_json("POST", f"{base}/v1/pair/challenge", {"durableOwnerId": "fig1-synth-A"}, token=master, origin=None)
    code = ((ch.get("json") or {}).get("result") or {}).get("code")
    red = http_json("POST", f"{base}/v1/pair/redeem", {"code": code}, origin=origin)
    tok = ((red.get("json") or {}).get("result") or {}).get("sessionToken")
    created = http_json("POST", f"{base}/v1/conversations", {}, token=tok, origin=origin)
    listed = http_json("GET", f"{base}/v1/works", token=tok, origin=origin)

    lock = http_json(
        "POST",
        f"{base}/v1/privacy/lock",
        {"durableOwnerId": "fig1-synth-A"},
        token=master,
        origin=None,
    )
    listed_after = http_json("GET", f"{base}/v1/works", token=tok, origin=origin)
    challenge_locked = http_json(
        "POST", f"{base}/v1/pair/challenge", {"durableOwnerId": "fig1-synth-A"}, token=master, origin=None
    )
    unlock = http_json(
        "POST",
        f"{base}/v1/privacy/unlock",
        {"durableOwnerId": "fig1-synth-A"},
        token=master,
        origin=None,
    )
    # Old token still dead
    listed_old = http_json("GET", f"{base}/v1/works", token=tok, origin=origin)
    # Re-pair
    ch2 = http_json("POST", f"{base}/v1/pair/challenge", {"durableOwnerId": "fig1-synth-A"}, token=master, origin=None)
    code2 = ((ch2.get("json") or {}).get("result") or {}).get("code")
    red2 = http_json("POST", f"{base}/v1/pair/redeem", {"code": code2}, origin=origin)
    tok2 = ((red2.get("json") or {}).get("result") or {}).get("sessionToken")
    listed2 = http_json("GET", f"{base}/v1/works", token=tok2, origin=origin)

    def forbidden(r: dict) -> bool:
        return r.get("status") in {401, 403}

    cases = [
        assert_case("work_created", True, created.get("status") in {200, 201}),
        assert_case("list_before_ok", 200, listed.get("status")),
        assert_case("lock_http", 200, lock.get("status")),
        assert_case("old_token_forbidden", True, forbidden(listed_after)),
        assert_case("challenge_while_locked_forbidden", True, challenge_locked.get("status") in {403, 401}),
        assert_case("unlock_http", 200, unlock.get("status")),
        assert_case("old_still_forbidden_after_unlock", True, forbidden(listed_old)),
        assert_case("repair_list_ok", 200, listed2.get("status")),
    ]
    return {
        "executed": True,
        "cases": cases,
        "pass": all(c["pass"] for c in cases),
        "lockResult": anonymize_obj((lock.get("json") or {}).get("result")),
        "worksPreservedHint": listed2.get("status") == 200,
        "note": "Stockage personnel du service local — fixtures owner fig1-synth-* ; ne pas confondre avec Chromium E2E.",
    }


def frontend_wiring() -> dict:
    app = (ROOT / "src/context/AppLockContext.jsx").read_text(encoding="utf-8")
    host = (ROOT / "src/modules/intelligence/runtime/assistantHostClient.js").read_text(encoding="utf-8")
    backend = (ROOT / "backend/api_v1_assistant_host.py").read_text(encoding="utf-8")
    return {
        "lockCallsHostPrivacyLock": "privacyLock" in app,
        "unlockCallsHostPrivacyUnlock": "privacyUnlock" in app,
        "hostClientHasPrivacyLock": "privacy-lock" in host,
        "backendHasPrivacyLockRoute": "privacy-lock" in backend,
        "pendingFailureFlag": "privacyLockPending" in app or "PRIVACY_PENDING" in app,
        "runtimeStillRevokesOnEvent": "momentum:app-locked"
        in (ROOT / "src/modules/intelligence/runtime/AssistantRuntimeContext.jsx").read_text(encoding="utf-8"),
    }


def main() -> int:
    unit = unit_lock_authority()
    health = health_contract()
    live = live_privacy_lock()
    wiring = frontend_wiring()
    wiring_ok = all(wiring.values())
    report = {
        "kind": "ma3-fig-1-privacy-lock",
        "generatedAt": utc(),
        "architecture": {
            "path": "AppLock → host privacy-lock (Momentum auth) → /v1/privacy/lock (master) → PairingStore.lock_owner",
            "independentOfMiMount": True,
            "browserOwnerNotIdentity": True,
            "unlockDoesNotReviveTokens": True,
        },
        "unit": unit,
        "healthContract": health,
        "live": anonymize_obj(live),
        "frontendWiring": wiring,
        "chromiumE2E": {
            "executed": False,
            "required": True,
            "note": "Parcours 17 étapes Chromium à exécuter séparément avec propriétaire synthétique.",
        },
        "verdict": "GO_API"
        if unit["pass"] and wiring_ok and (not live.get("executed") or live.get("pass"))
        else "NO-GO",
    }
    if not live.get("executed"):
        report["verdict"] = "GO_CONDITIONNEL"
    if unit["pass"] and wiring_ok and live.get("pass") and health.get("pass"):
        report["verdict"] = "GO_API_HEALTH"
    digest = write_json(EVIDENCE / "FIG-1-PRIVACY-LOCK.json", report)
    print(json.dumps({"fig1": report["verdict"], "sha256": digest, "unit": unit["pass"]}, ensure_ascii=False))
    return 0 if unit["pass"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
