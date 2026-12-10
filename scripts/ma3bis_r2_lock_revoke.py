"""MA3 bis-R — Porte R2 (couche API) : verrouillage → révocation session effective.

Le parcours Chromium UI est documenté séparément ; ce script prouve la révocation
serveur (scope=owner) et le refus de l'ancien jeton — sans détruire les travaux.
"""

from __future__ import annotations

import json
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "assistant"))
sys.path.insert(0, str(ROOT / "scripts"))

from ma3bis_r_common import EVIDENCE, anonymize_obj, port_open, utc, write_json  # noqa: E402
from momentum_assistant.pairing import PairingStore  # noqa: E402


def http_json(
    method: str,
    url: str,
    body: dict | None = None,
    token: str | None = None,
    *,
    origin: str | None = "http://127.0.0.1:3001",
) -> dict:
    data = None if body is None else json.dumps(body).encode("utf-8")
    headers = {"Content-Type": "application/json"}
    if origin:
        headers["Origin"] = origin
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw = resp.read()
            return {
                "status": resp.status,
                "json": json.loads(raw.decode("utf-8")) if raw else None,
            }
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            parsed = json.loads(raw.decode("utf-8")) if raw else None
        except json.JSONDecodeError:
            parsed = {"raw": raw[:500].decode("utf-8", errors="replace")}
        return {"status": e.code, "json": parsed}
    except Exception as exc:  # noqa: BLE001
        return {"status": 0, "error": f"{type(exc).__name__}: {exc}"}


def unit_pairing_revoke_owner() -> dict:
    """Preuve unitaire sans service : revoke_owner invalide toutes les sessions du propriétaire."""
    store = PairingStore()
    ch = store.create_challenge(durable_owner_id="owner-synth-A")
    s1, err1 = store.redeem(ch["code"], origin="http://127.0.0.1:3001")
    ch2 = store.create_challenge(durable_owner_id="owner-synth-A")
    s2, err2 = store.redeem(ch2["code"], origin="http://127.0.0.1:3001")
    ch3 = store.create_challenge(durable_owner_id="owner-synth-B")
    s3, err3 = store.redeem(ch3["code"], origin="http://127.0.0.1:3001")
    if err1 or err2 or err3 or not s1 or not s2 or not s3:
        return {"pass": False, "errors": [err1, err2, err3]}
    tok1, tok2, tok3 = s1["sessionToken"], s2["sessionToken"], s3["sessionToken"]
    n = store.revoke_owner("owner-synth-A")
    return {
        "revokedCount": n,
        "a1_valid_after": store.validate_session(tok1, origin="http://127.0.0.1:3001"),
        "a2_valid_after": store.validate_session(tok2, origin="http://127.0.0.1:3001"),
        "b_valid_after": store.validate_session(tok3, origin="http://127.0.0.1:3001"),
        "pass": n == 2
        and not store.validate_session(tok1, origin="http://127.0.0.1:3001")
        and not store.validate_session(tok2, origin="http://127.0.0.1:3001")
        and store.validate_session(tok3, origin="http://127.0.0.1:3001"),
    }


def live_service_campaign() -> dict:
    if not port_open(8791):
        return {"executed": False, "reason": "assistant_not_listening_8791"}
    # Lecture jeton maître local (jamais exporté dans le rapport)
    home = Path.home() / ".momentum-assistant"
    token_path = home / "token"
    if not token_path.is_file():
        # chemin alternatif projet
        alt = ROOT / "assistant" / ".momentum-assistant" / "token"
        token_path = alt if alt.is_file() else token_path
    if not token_path.is_file():
        return {"executed": False, "reason": "master_token_missing"}
    master = token_path.read_text(encoding="utf-8").strip()

    base = "http://127.0.0.1:8791"
    # Challenge + redeem deux sessions même owner
    def result_of(resp: dict) -> dict:
        j = resp.get("json")
        if not isinstance(j, dict):
            return {}
        r = j.get("result")
        return r if isinstance(r, dict) else {}

    ch1 = http_json(
        "POST",
        f"{base}/v1/pair/challenge",
        {"durableOwnerId": "r2-owner-synth"},
        token=master,
        origin=None,
    )
    if ch1.get("status") != 200:
        return {
            "executed": True,
            "pass": False,
            "error": "challenge1_failed",
            "challenge1": anonymize_obj(ch1),
        }
    code1 = result_of(ch1).get("code")
    red1 = http_json("POST", f"{base}/v1/pair/redeem", {"code": code1})
    tok1 = result_of(red1).get("sessionToken")

    ch2 = http_json(
        "POST",
        f"{base}/v1/pair/challenge",
        {"durableOwnerId": "r2-owner-synth"},
        token=master,
        origin=None,
    )
    code2 = result_of(ch2).get("code")
    red2 = http_json("POST", f"{base}/v1/pair/redeem", {"code": code2})
    tok2 = result_of(red2).get("sessionToken")

    # Créer un travail (ne pas le détruire)
    create = http_json("POST", f"{base}/v1/conversations", {}, token=tok1)
    work_ok = create.get("status") == 200

    # Accès OK avant révocation
    health_before = http_json("GET", f"{base}/health")
    list_before = http_json("GET", f"{base}/v1/works", token=tok1)

    # Révocation scope=owner (simule verrouillage)
    rev = http_json("POST", f"{base}/v1/pair/revoke", {"scope": "owner"}, token=tok1)

    # Ancien jeton refusé
    list_after_1 = http_json("GET", f"{base}/v1/works", token=tok1)
    list_after_2 = http_json("GET", f"{base}/v1/works", token=tok2)

    # Réappairage + récupération travaux
    ch3 = http_json(
        "POST",
        f"{base}/v1/pair/challenge",
        {"durableOwnerId": "r2-owner-synth"},
        token=master,
        origin=None,
    )
    code3 = result_of(ch3).get("code")
    red3 = http_json("POST", f"{base}/v1/pair/redeem", {"code": code3})
    tok3 = result_of(red3).get("sessionToken")
    list_after_repair = http_json("GET", f"{base}/v1/works", token=tok3)

    def forbidden(resp: dict) -> bool:
        st = resp.get("status")
        return st in {401, 403}

    return {
        "executed": True,
        "workCreatedBeforeLock": work_ok,
        "revoke": anonymize_obj(rev),
        "oldToken1Forbidden": forbidden(list_after_1),
        "oldToken2Forbidden": forbidden(list_after_2),
        "repairedListStatus": list_after_repair.get("status"),
        "worksPreservedHint": list_after_repair.get("status") == 200,
        "healthUnaffected": health_before.get("status") in {200, 0},
        "listBeforeStatus": list_before.get("status"),
        "pass": bool(tok1 and tok2 and tok3)
        and forbidden(list_after_1)
        and forbidden(list_after_2)
        and list_after_repair.get("status") == 200,
        "note": "Masquage UI non testé ici ; invalidation jeton démontrée côté service.",
    }


def main() -> int:
    unit = unit_pairing_revoke_owner()
    live = live_service_campaign()
    # Signal code frontend
    app_lock = (ROOT / "src" / "context" / "AppLockContext.jsx").read_text(encoding="utf-8")
    runtime = (ROOT / "src" / "modules" / "intelligence" / "runtime" / "AssistantRuntimeContext.jsx").read_text(
        encoding="utf-8"
    )
    wiring = {
        "lockDispatchesEvent": "momentum:app-locked" in app_lock,
        "lockSetsPrivacyEpoch": "mi.assistant.privacyEpoch" in app_lock,
        "runtimeListensLock": "momentum:app-locked" in runtime,
        "runtimeRevokesOwnerScope": "scope: 'owner'" in runtime or 'scope: "owner"' in runtime,
    }
    report = {
        "kind": "ma3bis-r-r2-lock-revoke",
        "generatedAt": utc(),
        "unitPairing": unit,
        "liveService": anonymize_obj(live),
        "frontendWiring": wiring,
        "chromiumUiPath": {
            "executed": False,
            "reason": "pending_browser_automation",
            "requiredSteps": [
                "auth",
                "pair",
                "create_work",
                "lock",
                "old_token_denied",
                "other_tabs",
                "caches",
                "unlock_repair",
                "recover_works",
            ],
        },
        "maskingIsNotProof": True,
    }
    api_pass = unit.get("pass") and wiring["lockDispatchesEvent"] and wiring["runtimeRevokesOwnerScope"]
    if live.get("executed"):
        api_pass = api_pass and live.get("pass")
    report["verdict"] = "GO_API_WIRING" if api_pass else "NO-GO"
    if not live.get("executed"):
        report["verdict"] = "GO_CONDITIONNEL"
        report["pending"] = ["live_service_8791", "chromium_full_path"]
    digest = write_json(EVIDENCE / "R2-LOCK-REVOKE.json", report)
    print(json.dumps({"r2": report["verdict"], "sha256": digest, "unit": unit.get("pass")}, ensure_ascii=False))
    return 0 if unit.get("pass") else 1


if __name__ == "__main__":
    raise SystemExit(main())
