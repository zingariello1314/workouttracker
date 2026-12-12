"""Tests négatifs sécurité + snapshot timeline (consolidation A1)."""

from __future__ import annotations

import json
import urllib.error
import urllib.request
from pathlib import Path

BASE = "http://127.0.0.1:8000/api/v1/atmosphere"
OUT = Path(__file__).resolve().parents[2] / "diagnostics" / "momentum-atmosphere" / "proof" / "a1c_security_snapshot.json"


def req(method, path, data=None, headers=None, origin=None):
    h = {"Accept": "application/json"}
    if headers:
        h.update(headers)
    if origin:
        h["Origin"] = origin
    body = None
    if data is not None:
        body = json.dumps(data).encode()
        h["Content-Type"] = "application/json"
    r = urllib.request.Request(BASE + path, data=body, headers=h, method=method)
    try:
        with urllib.request.urlopen(r, timeout=8) as resp:
            return resp.status, json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        try:
            detail = e.read().decode()
        except Exception:
            detail = ""
        return e.code, detail


def main():
    results = []

    st, body = req("POST", "/media/command", {"command": "pause"}, origin="http://127.0.0.1:3001")
    results.append({"case": "cmd_no_token", "status": st, "body": str(body)[:200]})

    st, body = req("GET", "/media/snapshot", origin="http://evil.example")
    results.append({"case": "snapshot_bad_origin", "status": st, "body": str(body)[:200]})

    st, sess = req("POST", "/lab/session", origin="http://127.0.0.1:3001")
    token = sess.get("token") if isinstance(sess, dict) else None
    results.append({"case": "lab_session", "status": st, "hasToken": bool(token)})

    st, body = req(
        "POST",
        "/media/command",
        {"command": "pause"},
        headers={"Authorization": f"Bearer {token}"},
        origin="http://127.0.0.1:3001",
    )
    results.append({"case": "cmd_no_consent", "status": st, "body": str(body)[:240]})

    st, body = req(
        "POST",
        "/audio/start",
        headers={"Authorization": f"Bearer {token}"},
        origin="http://127.0.0.1:3001",
    )
    results.append({"case": "audio_no_consent", "status": st, "body": str(body)[:240]})

    st, body = req(
        "POST",
        "/media/command",
        {"command": "next"},
        headers={"Authorization": "Bearer deadbeef"},
        origin="http://127.0.0.1:3001",
    )
    results.append({"case": "cmd_bad_token", "status": st, "body": str(body)[:200]})

    st, body = req("GET", "/media/snapshot", origin="http://127.0.0.1:3001")
    sel = body.get("selected") if isinstance(body, dict) else None
    results.append(
        {
            "case": "snapshot_ok",
            "status": st,
            "selected": {
                "title": (sel or {}).get("title"),
                "artist": (sel or {}).get("artist"),
                "positionMs": (sel or {}).get("positionMs"),
                "durationMs": (sel or {}).get("durationMs"),
                "timelineReliable": (sel or {}).get("timelineReliable"),
                "nativeTypes": (sel or {}).get("timelineNativeTypes"),
                "controls": (sel or {}).get("controls"),
                "state": (sel or {}).get("state"),
            }
            if sel
            else None,
        }
    )

    # Grant control, try next/previous (observed state)
    st, body = req(
        "POST",
        "/media/control-consent",
        {"allowed": True},
        headers={"Authorization": f"Bearer {token}"},
        origin="http://127.0.0.1:3001",
    )
    results.append({"case": "grant_control", "status": st, "body": body if isinstance(body, dict) else str(body)[:200]})

    for cmd in ("pause", "play", "next", "previous"):
        st, body = req(
            "POST",
            "/media/command",
            {"command": cmd},
            headers={"Authorization": f"Bearer {token}"},
            origin="http://127.0.0.1:3001",
        )
        if isinstance(body, dict):
            results.append(
                {
                    "case": f"cmd_{cmd}",
                    "status": st,
                    "ok": body.get("ok"),
                    "error": body.get("error"),
                    "nativeAccepted": body.get("nativeAccepted"),
                    "observedState": body.get("observedState"),
                }
            )
        else:
            results.append({"case": f"cmd_{cmd}", "status": st, "body": str(body)[:200]})

    # Revoke + kill
    st, body = req(
        "POST",
        "/media/control-consent",
        {"allowed": False},
        headers={"Authorization": f"Bearer {token}"},
        origin="http://127.0.0.1:3001",
    )
    results.append({"case": "revoke_control", "status": st})

    st, body = req(
        "POST",
        "/kill-switch",
        headers={"Authorization": f"Bearer {token}"},
        origin="http://127.0.0.1:3001",
    )
    results.append({"case": "kill", "status": st, "body": body if isinstance(body, dict) else str(body)[:120]})

    # Command after kill must fail auth
    st, body = req(
        "POST",
        "/media/command",
        {"command": "pause"},
        headers={"Authorization": f"Bearer {token}"},
        origin="http://127.0.0.1:3001",
    )
    results.append({"case": "cmd_after_kill", "status": st, "body": str(body)[:200]})

    OUT.write_text(json.dumps({"results": results}, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(results, indent=2, ensure_ascii=False))
    print("wrote", OUT)


if __name__ == "__main__":
    main()
