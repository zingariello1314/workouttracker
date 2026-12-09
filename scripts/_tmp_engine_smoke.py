"""Smoke local: conversation + stream via HTTP avec curl-equivalent."""
from __future__ import annotations

import json
import urllib.error
import urllib.request
from pathlib import Path

HOME = Path.home() / "AppData" / "Local" / "MomentumAssistant"
TOKEN = (HOME / "token").read_text(encoding="utf-8").strip()
BASE = "http://127.0.0.1:8791"


def call(method: str, path: str, body: dict | None = None, accept: str = "application/json"):
    data = None if body is None else json.dumps(body).encode("utf-8")
    req = urllib.request.Request(
        BASE + path,
        data=data,
        method=method,
        headers={
            "Authorization": f"Bearer {TOKEN}",
            "Accept": accept,
            "Connection": "close",
            **({"Content-Type": "application/json"} if data is not None else {}),
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=180) as resp:
            return resp.status, resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", errors="replace")


st, body = call("POST", "/v1/conversations", {})
print("create", st, body[:180])
cid = json.loads(body)["result"]["id"]
st2, body2 = call(
    "POST",
    f"/v1/conversations/{cid}/messages",
    {"text": "Reponds seulement avec le mot PING-OK.", "requestId": "smoke" + "0" * 27},
    accept="text/event-stream",
)
print("stream", st2)
print(body2[:1200])
print("---tail---")
print(body2[-400:])
st3, body3 = call("GET", "/v1/provider")
print("active", json.loads(body3)["result"].get("activeGeneration"))
