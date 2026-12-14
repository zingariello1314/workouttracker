"""Smoke capture audio réelle (consentement + start/stop + features)."""

from __future__ import annotations

import json
import time
import urllib.error
import urllib.request
from pathlib import Path

BASE = "http://127.0.0.1:8000/api/v1/atmosphere"
OUT = Path(__file__).resolve().parents[2] / "diagnostics" / "momentum-atmosphere" / "proof" / "a1c_audio_smoke.json"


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

    st, body = req("POST", "/consent/audio", {"allowed": True}, auth)
    log.append({"step": "consent_on", "status": st, "body": body if isinstance(body, dict) else body[:300]})

    time.sleep(1.2)
    st, feat = req("GET", "/audio/features", headers=auth)
    log.append({"step": "features", "status": st, "feat": feat if isinstance(feat, dict) else str(feat)[:300]})

    st, status = req("GET", "/audio/status")
    log.append({"step": "status_running", "status": st, "body": status if isinstance(status, dict) else str(status)[:800]})

    time.sleep(1.5)
    st, feat2 = req("GET", "/audio/features", headers=auth)
    st2, status2b = req("GET", "/audio/status")
    ts1 = (feat or {}).get("ts") if isinstance(feat, dict) else None
    ts2 = (feat2 or {}).get("ts") if isinstance(feat2, dict) else None
    seq1 = (status or {}).get("seq") if isinstance(status, dict) else None
    seq2 = (status2b or {}).get("seq") if isinstance(status2b, dict) else None
    log.append({
        "step": "freshness",
        "status": st,
        "ts1": ts1,
        "ts2": ts2,
        "seq1": seq1,
        "seq2": seq2,
        "signal": (status2b or {}).get("signal") if isinstance(status2b, dict) else None,
        "frames": (status2b or {}).get("frames") if isinstance(status2b, dict) else None,
        "stalled": (status2b or {}).get("stalled") if isinstance(status2b, dict) else None,
        "fresh": bool(ts1 and ts2 and ts2 != ts1) or (seq1 is not None and seq2 is not None and seq2 > seq1),
        "feat2": feat2 if isinstance(feat2, dict) else str(feat2)[:300],
        "status2": status2b if isinstance(status2b, dict) else str(status2b)[:800],
    })

    st, body = req("POST", "/consent/audio", {"allowed": False}, auth)
    log.append({"step": "consent_off", "status": st, "body": body if isinstance(body, dict) else body[:300]})

    time.sleep(0.5)
    st, status2 = req("GET", "/audio/status")
    log.append({"step": "status_after_revoke", "status": st, "body": status2 if isinstance(status2, dict) else status2[:300]})

    st, gone = req("DELETE", "/lab/session", headers=auth)
    log.append({"step": "delete_own_session", "status": st, "note": "pas de kill-switch global"})

    fresh = next((x for x in log if x.get("step") == "freshness"), {})
    ok = bool(fresh.get("fresh")) and all(
        x.get("status") == 200 for x in log if x.get("step") in ("session", "consent_on", "features")
    )
    payload = {"ok": ok, "log": log, "isolatedSessionOnly": True, "killSwitchUsed": False}
    OUT.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(payload, indent=2, ensure_ascii=False))
    print("wrote", OUT)
    raise SystemExit(0 if ok else 1)


if __name__ == "__main__":
    main()
