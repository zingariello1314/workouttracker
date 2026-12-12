"""A2 — seek GSMTC + cycle de vie audio (visibility simulée via stop/start)."""

from __future__ import annotations

import json
import time
import urllib.error
import urllib.request
from pathlib import Path

BASE = "http://127.0.0.1:8000/api/v1/atmosphere"
OUT = Path(__file__).resolve().parents[2] / "diagnostics" / "momentum-atmosphere" / "proof" / "a2_seek_lifecycle.json"


def req(method, path, data=None, headers=None):
    h = {"Accept": "application/json", "Origin": "http://127.0.0.1:3001"}
    if headers:
        h.update(headers)
    body = None
    if data is not None:
        body = json.dumps(data).encode()
        h["Content-Type"] = "application/json"
    r = urllib.request.Request(BASE + path, data=body, headers=h, method=method)
    try:
        with urllib.request.urlopen(r, timeout=12) as resp:
            return resp.status, json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()


def main():
    log = []
    st, sess = req("POST", "/lab/session")
    token = sess["token"]
    auth = {"Authorization": f"Bearer {token}"}
    log.append({"step": "session", "status": st})

    req("POST", "/media/control-consent", {"allowed": True}, auth)
    st, snap = req("GET", "/media/snapshot")
    sel = snap.get("selected") if isinstance(snap, dict) else None
    log.append(
        {
            "step": "before",
            "title": (sel or {}).get("title"),
            "positionMs": (sel or {}).get("positionMs"),
            "durationMs": (sel or {}).get("durationMs"),
            "seek": ((sel or {}).get("controls") or {}).get("seek"),
            "state": (sel or {}).get("state"),
        }
    )

    if sel and (sel.get("controls") or {}).get("seek") and sel.get("durationMs"):
        target = max(5000, int(sel["durationMs"] * 0.35))
        st, body = req(
            "POST",
            "/media/command",
            {"command": "seek", "seekMs": target},
            auth,
        )
        after = body.get("snapshot", {}).get("selected") if isinstance(body, dict) else None
        log.append(
            {
                "step": "seek",
                "status": st,
                "ok": body.get("ok") if isinstance(body, dict) else None,
                "error": body.get("error") if isinstance(body, dict) else body,
                "targetMs": target,
                "observedPositionMs": (after or {}).get("positionMs"),
                "observedState": body.get("observedState") if isinstance(body, dict) else None,
            }
        )
    else:
        log.append({"step": "seek", "skipped": True, "reason": "seek_unsupported_or_no_session"})

    # Audio lifecycle stop/start (page hide simulation)
    st, body = req("POST", "/consent/audio", {"allowed": True}, auth)
    log.append({"step": "audio_on", "status": st, "running": (body or {}).get("running") if isinstance(body, dict) else None})
    time.sleep(0.8)
    st, body = req("POST", "/audio/stop", headers=auth)
    log.append({"step": "audio_stop", "status": st, "running": (body or {}).get("running") if isinstance(body, dict) else None})
    st, body = req("POST", "/audio/start", headers=auth)
    log.append({"step": "audio_restart", "status": st, "body": body if isinstance(body, dict) else str(body)[:200]})
    req("POST", "/consent/audio", {"allowed": False}, auth)
    req("POST", "/kill-switch", headers=auth)

    OUT.write_text(json.dumps({"log": log}, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(log, indent=2, ensure_ascii=False))
    print("wrote", OUT)


if __name__ == "__main__":
    main()
