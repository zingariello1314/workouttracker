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
    log.append({"step": "features", "status": st, "feat": feat if isinstance(feat, dict) else feat[:300]})

    st, status = req("GET", "/audio/status")
    log.append({"step": "status_running", "status": st, "body": status if isinstance(status, dict) else status[:300]})

    st, body = req("POST", "/consent/audio", {"allowed": False}, auth)
    log.append({"step": "consent_off", "status": st, "body": body if isinstance(body, dict) else body[:300]})

    time.sleep(0.5)
    st, status2 = req("GET", "/audio/status")
    log.append({"step": "status_after_revoke", "status": st, "body": status2 if isinstance(status2, dict) else status2[:300]})

    req("POST", "/kill-switch", headers=auth)
    OUT.write_text(json.dumps({"log": log}, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(log, indent=2, ensure_ascii=False))
    print("wrote", OUT)


if __name__ == "__main__":
    main()
