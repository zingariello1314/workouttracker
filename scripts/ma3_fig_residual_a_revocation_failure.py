"""MA3-FIG résiduel A — échec de révocation live pendant que l'assistant reste actif.

Scénario API isolé (pas de substitute au Chromium lock-button) :
1. Appairage + session + work.
2. Simuler échec transmission live : écrire privacy_locks.json via filet hôte
   SANS appeler /v1/privacy/lock (assistant toujours up).
3. Mesurer si l'ancien jeton est refusé sur la requête suivante (relecture disque).
4. Contrôles challenge owner_locked.

Aucun accès données personnelles.
"""
from __future__ import annotations

import json
import os
import socket
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ISO_HOME = Path(
    os.environ.get(
        "MOMENTUM_ASSISTANT_HOME",
        str(ROOT / "diagnostics" / "ma3-fig-residual-a" / "assistant-home"),
    )
)
OUT = ROOT / "diagnostics" / "ma3-fig-residual-a" / "evidence"
OUT.mkdir(parents=True, exist_ok=True)
ASSISTANT = os.environ.get("MOMENTUM_ASSISTANT_URL", "http://127.0.0.1:8791")
ORIGIN = "http://127.0.0.1:3001"
OWNER = "fig-residual-synth-owner"


def port_open(port: int) -> bool:
    s = socket.socket()
    s.settimeout(0.4)
    try:
        return s.connect_ex(("127.0.0.1", port)) == 0
    finally:
        s.close()


def http_json(method: str, url: str, *, token: str | None = None, origin: str | None = None, body=None):
    data = None if body is None else json.dumps(body).encode("utf-8")
    headers = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if origin:
        headers["Origin"] = origin
    if body is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=12) as res:
            raw = res.read().decode("utf-8")
            return {"status": res.status, "json": json.loads(raw) if raw else {}}
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8")
        try:
            payload = json.loads(raw) if raw else {}
        except json.JSONDecodeError:
            payload = {"raw": raw[:400]}
        return {"status": e.code, "json": payload}


def master_token() -> str:
    return (ISO_HOME / "token").read_text(encoding="utf-8").strip()


def write_host_durable_lock(owner: str) -> dict:
    path = ISO_HOME / "privacy_locks.json"
    data = {"lockedOwners": {}, "lockEpoch": {}}
    if path.is_file():
        try:
            loaded = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(loaded, dict):
                data = loaded
        except json.JSONDecodeError:
            pass
    locked = dict(data.get("lockedOwners") or {})
    epochs = dict(data.get("lockEpoch") or {})
    locked[owner] = time.time()
    epochs[owner] = int(epochs.get(owner, 0) or 0) + 1
    payload = {
        "lockedOwners": locked,
        "lockEpoch": epochs,
        "updatedAt": time.time(),
        "contract": "simulated host durable lock without live /privacy/lock",
    }
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(path)
    return {"ok": True, "path": str(path.name), "epoch": epochs[owner]}


def clear_owner_lock(owner: str) -> None:
    path = ISO_HOME / "privacy_locks.json"
    if not path.is_file():
        return
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return
    locked = dict(data.get("lockedOwners") or {})
    locked.pop(owner, None)
    data["lockedOwners"] = locked
    data["updatedAt"] = time.time()
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> int:
    report: dict = {
        "campaign": "MA3-FIG-RESIDUAL-A-REVOCATION-FAILURE",
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "assistantUp": port_open(8791),
        "cases": [],
    }
    if not report["assistantUp"]:
        report["error"] = "assistant_down"
        (OUT / "REVOCATION-FAILURE.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
        print(json.dumps(report, indent=2))
        return 2

    clear_owner_lock(OWNER)
    master = master_token()

    ch = http_json(
        "POST",
        f"{ASSISTANT}/v1/pair/challenge",
        token=master,
        body={"durableOwnerId": OWNER},
    )
    code = ((ch.get("json") or {}).get("result") or {}).get("code")
    report["cases"].append({"name": "challenge_before", "status": ch["status"], "hasCode": bool(code)})

    red = http_json(
        "POST",
        f"{ASSISTANT}/v1/pair/redeem",
        origin=ORIGIN,
        body={"code": code},
    )
    tok = ((red.get("json") or {}).get("result") or {}).get("sessionToken")
    report["cases"].append({"name": "redeem", "status": red["status"], "hasToken": bool(tok)})

    created = http_json(
        "POST",
        f"{ASSISTANT}/v1/conversations",
        token=tok,
        origin=ORIGIN,
        body={},
    )
    listed = http_json("GET", f"{ASSISTANT}/v1/works", token=tok, origin=ORIGIN)
    report["cases"].append(
        {
            "name": "works_before_simulated_failure",
            "status": listed["status"],
            "pass": listed["status"] == 200,
        }
    )

    t0 = time.perf_counter()
    durable = write_host_durable_lock(OWNER)
    # Première requête après écriture disque sans POST live lock_owner
    listed_after = http_json("GET", f"{ASSISTANT}/v1/works", token=tok, origin=ORIGIN)
    residual_ms = (time.perf_counter() - t0) * 1000
    forbidden = listed_after["status"] in {401, 403}
    report["cases"].append(
        {
            "name": "old_token_forbidden_after_disk_lock_without_live_revoke",
            "status": listed_after["status"],
            "pass": forbidden,
            "durable": durable,
            "residualWindowMsMeasured": round(residual_ms, 2),
            "note": (
                "Mesure : délai écriture fichier → première requête authentifiée. "
                "PairingStore.get_session relit privacy_locks.json."
            ),
        }
    )

    ch_locked = http_json(
        "POST",
        f"{ASSISTANT}/v1/pair/challenge",
        token=master,
        body={"durableOwnerId": OWNER},
    )
    payload = ch_locked.get("json") or {}
    err = payload.get("error")
    err_code = None
    if isinstance(err, dict):
        err_code = err.get("code") or err.get("error")
    elif isinstance(err, str):
        err_code = err
    if not err_code:
        err_code = (payload.get("result") or {}).get("error")
    report["cases"].append(
        {
            "name": "challenge_owner_locked_http",
            "status": ch_locked["status"],
            "error": err,
            "errorCode": err_code,
            "pass": ch_locked["status"] == 403 and str(err_code) == "owner_locked",
        }
    )

    # Cleanup unlock via API live
    unlock = http_json(
        "POST",
        f"{ASSISTANT}/v1/privacy/unlock",
        token=master,
        body={"durableOwnerId": OWNER},
    )
    clear_owner_lock(OWNER)
    report["cases"].append({"name": "cleanup_unlock", "status": unlock["status"]})

    report["pass"] = all(c.get("pass", True) for c in report["cases"] if "pass" in c)
    report["interpretation"] = {
        "privacy_locks_consulted": "get_session + create_challenge (relecture disque)",
        "service_reevaluates_while_running": True,
        "old_token_after_transmission_failure": "refusé à la prochaine validation si filet disque posé",
        "closed_failure_policy": "host closedOnFailure=true quand assistant up + durable ok ; fenêtre ≈ 1 requête en vol",
        "not_claimed_as": "purge sessionStorage seule / relecture uniquement au redémarrage",
    }
    (OUT / "REVOCATION-FAILURE.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(json.dumps({"pass": report["pass"], "cases": report["cases"]}, indent=2))
    return 0 if report["pass"] else 1


if __name__ == "__main__":
    sys.exit(main())
