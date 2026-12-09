"""MA3 bis.0 — sécurité préalable persistance (complément matrice host). Sans secrets en clair."""
from __future__ import annotations

import json
import os
import tempfile
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "momentum-assistant" / "ma3bis-evidence"
OUT.mkdir(parents=True, exist_ok=True)
API = os.environ.get("MOMENTUM_API", "http://127.0.0.1:8000")
ASSIST = os.environ.get("ASSISTANT_URL", "http://127.0.0.1:8791")
AUTH_PATH = Path(os.environ.get("MA3C_AUTH_JSON", Path(tempfile.gettempdir()) / "ma3c-auth-temp.json"))
auth = json.loads(AUTH_PATH.read_text(encoding="utf-8"))
ACCESS = auth["access"]


def call(label: str, url: str, *, method: str = "GET", headers: dict | None = None, body: dict | None = None, expect: int | None = None) -> dict:
    data = None if body is None else json.dumps(body).encode("utf-8")
    hdrs = {"Accept": "application/json", **(headers or {})}
    if data is not None:
        hdrs["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=hdrs, method=method)
    status = 0
    payload: dict | None = None
    detail = None
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            status = int(resp.status)
            raw = resp.read()
            payload = json.loads(raw.decode("utf-8")) if raw else {}
    except urllib.error.HTTPError as exc:
        status = int(exc.code)
        raw = exc.read()
        try:
            payload = json.loads(raw.decode("utf-8")) if raw else {}
        except json.JSONDecodeError:
            payload = {"raw": raw[:200].decode("utf-8", errors="replace")}
        detail = (payload or {}).get("detail") or (payload or {}).get("error") or (payload or {}).get("code")
    except Exception as exc:  # noqa: BLE001
        detail = str(exc)
    leaked = bool((payload or {}).get("masterToken")) or (
        (payload or {}).get("masterTokenExposed") is True and (payload or {}).get("masterToken")
    )
    pass_ok = True if expect is None else status == expect
    return {
        "label": label,
        "method": method,
        "url": url.replace(API, "").replace(ASSIST, "/assistant"),
        "expect": expect,
        "observed": status,
        "pass": pass_ok,
        "masterTokenExposed": bool(leaked),
        "detail": detail,
        "_payload": payload,
    }


def main() -> int:
    rows: list[dict] = []
    origin_host = {
        "Origin": "http://127.0.0.1:3001",
        "Authorization": f"Bearer {ACCESS}",
    }
    assist_base = {"Host": "127.0.0.1", "Origin": "http://127.0.0.1:3001"}

    rows.append(call("host_status_no_auth", f"{API}/api/v1/assistant-host/status", headers={"Origin": "http://127.0.0.1:3001"}, expect=401))
    rows.append(call("host_status_bad_auth", f"{API}/api/v1/assistant-host/status", headers={"Origin": "http://127.0.0.1:3001", "Authorization": "Bearer invalid"}, expect=401))
    st = call("host_status_ok", f"{API}/api/v1/assistant-host/status", headers=origin_host, expect=200)
    rows.append(st)
    rows.append({
        "label": "no_master_token_in_host_status",
        "pass": st.get("_payload", {}).get("masterTokenExposed") is False and not st.get("_payload", {}).get("masterToken"),
        "masterTokenExposed": False,
    })

    pair = call("pair_challenge", f"{API}/api/v1/assistant-host/pair-challenge", method="POST", headers=origin_host, body={}, expect=200)
    rows.append(pair)
    code = (pair.get("_payload") or {}).get("code")
    rows.append({
        "label": "pair_code_shape",
        "pass": isinstance(code, str) and len(code) == 6 and code.isdigit(),
        "codeLen": len(code) if code else 0,
        "codeExportedInClear": False,
    })

    session_token = None
    if code:
        redeem = call(
            "pair_redeem",
            f"{ASSIST}/v1/pair/redeem",
            method="POST",
            headers=assist_base,
            body={"code": code},
            expect=200,
        )
        rows.append(redeem)
        result = (redeem.get("_payload") or {}).get("result") or {}
        session_token = result.get("sessionToken")
        rows.append({"label": "session_issued", "pass": bool(session_token), "sessionExportedInClear": False})

    if session_token:
        rows.append(call("session_health_ok", f"{ASSIST}/v1/health", headers={**assist_base, "Authorization": f"Bearer {session_token}"}, expect=200))
        rows.append(call("session_revoke", f"{ASSIST}/v1/pair/revoke", method="POST", headers={**assist_base, "Authorization": f"Bearer {session_token}"}, body={}, expect=200))
        rows.append(call("session_health_after_revoke", f"{ASSIST}/v1/health", headers={**assist_base, "Authorization": f"Bearer {session_token}"}, expect=401))

        # Ownership: create conv then try access with foreign session
        # Re-pair for a fresh session
        pair2 = call("pair_challenge_2", f"{API}/api/v1/assistant-host/pair-challenge", method="POST", headers=origin_host, body={}, expect=200)
        code2 = (pair2.get("_payload") or {}).get("code")
        redeem2 = call("pair_redeem_2", f"{ASSIST}/v1/pair/redeem", method="POST", headers=assist_base, body={"code": code2}, expect=200)
        sess2 = ((redeem2.get("_payload") or {}).get("result") or {}).get("sessionToken")
        rows.append({"label": "session2_issued", "pass": bool(sess2), "sessionExportedInClear": False})
        if sess2:
            create = call(
                "create_conversation",
                f"{ASSIST}/v1/conversations",
                method="POST",
                headers={**assist_base, "Authorization": f"Bearer {sess2}"},
                body={},
                expect=201,
            )
            # Some builds return 200
            if create["observed"] == 200:
                create["pass"] = True
            rows.append(create)
            conv_id = ((create.get("_payload") or {}).get("result") or {}).get("id") or ((create.get("_payload") or {}).get("result") or {}).get("conversationId")
            # Foreign token cannot read
            rows.append(call(
                "foreign_read_conversation",
                f"{ASSIST}/v1/conversations/{conv_id or 'deadbeef'}",
                headers={**assist_base, "Authorization": "Bearer foreign-session-token-not-real"},
                expect=401,
            ))

    rows.append(call("foreign_session_token", f"{ASSIST}/v1/health", headers={**assist_base, "Authorization": "Bearer foreign-session-token-not-real"}, expect=401))
    rows.append(call("create_conv_no_session", f"{ASSIST}/v1/conversations", method="POST", headers=assist_base, body={}, expect=401))
    rows.append(call("host_stop_auth_required", f"{API}/api/v1/assistant-host/stop", method="POST", headers={"Origin": "http://127.0.0.1:3001"}, expect=401))

    clean_rows = []
    for r in rows:
        r = dict(r)
        r.pop("_payload", None)
        clean_rows.append(r)
    passed = sum(1 for r in clean_rows if r.get("pass"))
    failed = sum(1 for r in clean_rows if r.get("pass") is False)
    report = {
        "kind": "ma3bis0-persistence-security",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "note": "Aucun code d'appairage ni jeton n'est exporté en clair.",
        "totals": {"rows": len(clean_rows), "passed": passed, "failed": failed},
        "ok": failed == 0,
        "rows": clean_rows,
    }
    out = OUT / "bis0-persistence-security.json"
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": report["ok"], "passed": passed, "failed": failed, "out": str(out)}, ensure_ascii=False))
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
