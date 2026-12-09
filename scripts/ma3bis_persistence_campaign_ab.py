"""Campagne A+B — persistance deux travaux + isolation propriétaires."""
from __future__ import annotations

import json
import tempfile
import time
import urllib.error
import urllib.request
import uuid
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "momentum-assistant" / "ma3bis-evidence"
OUT.mkdir(parents=True, exist_ok=True)
API = "http://127.0.0.1:8000"
ASSIST = "http://127.0.0.1:8791"
AUTH = json.loads((Path(tempfile.gettempdir()) / "ma3c-auth-temp.json").read_text(encoding="utf-8"))


def http(url: str, *, method="GET", headers=None, body=None, expect=None):
    data = None if body is None else json.dumps(body).encode()
    hdrs = {"Accept": "application/json", **(headers or {})}
    if data is not None:
        hdrs["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=hdrs, method=method)
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            status = int(resp.status)
            payload = json.loads(resp.read().decode() or "{}")
    except urllib.error.HTTPError as exc:
        status = int(exc.code)
        payload = json.loads(exc.read().decode() or "{}")
    ok = True if expect is None else status == expect
    return {"status": status, "ok": ok, "json": payload}


def pair_session():
    ch = http(
        f"{API}/api/v1/assistant-host/pair-challenge",
        method="POST",
        headers={"Authorization": f"Bearer {AUTH['access']}", "Origin": "http://127.0.0.1:3001"},
        body={},
        expect=200,
    )
    code = (ch["json"] or {}).get("code")
    redeem = http(
        f"{ASSIST}/v1/pair/redeem",
        method="POST",
        headers={"Host": "127.0.0.1", "Origin": "http://127.0.0.1:3001"},
        body={"code": code},
        expect=200,
    )
    token = ((redeem["json"] or {}).get("result") or {}).get("sessionToken")
    return token, bool((ch["json"] or {}).get("durableOwnerBound")), code is not None


def assist(token, path, **kw):
    headers = {
        "Host": "127.0.0.1",
        "Origin": "http://127.0.0.1:3001",
        "Authorization": f"Bearer {token}",
    }
    return http(f"{ASSIST}{path}", headers=headers, **kw)


def stream_once(token, conv_id, text):
    """POST messages and collect SSE until done/cancel/error."""
    body = json.dumps({"text": text, "requestId": uuid.uuid4().hex}).encode()
    req = urllib.request.Request(
        f"{ASSIST}/v1/conversations/{conv_id}/messages",
        data=body,
        headers={
            "Host": "127.0.0.1",
            "Origin": "http://127.0.0.1:3001",
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "Accept": "text/event-stream",
        },
        method="POST",
    )
    chunks = []
    with urllib.request.urlopen(req, timeout=180) as resp:
        buf = b""
        while True:
            piece = resp.read(256)
            if not piece:
                break
            buf += piece
            while b"\n\n" in buf:
                frame, buf = buf.split(b"\n\n", 1)
                line = frame.decode("utf-8", errors="replace").strip()
                if line.startswith("data:"):
                    raw = line[5:].strip()
                    try:
                        chunks.append(json.loads(raw))
                    except json.JSONDecodeError:
                        pass
    texts = []
    terminal = None
    for c in chunks:
        t = c.get("type")
        if t == "text.delta":
            texts.append(((c.get("result") or {}).get("text") or ""))
        if t in {"text.done", "cancel", "error"}:
            terminal = c
    return {"joined": "".join(texts), "terminal": terminal, "n": len(chunks)}


def main() -> int:
    report = {"kind": "ma3bis-campaign-ab", "generatedAt": datetime.now(timezone.utc).isoformat(), "steps": []}
    token, durable_bound, _ = pair_session()
    report["steps"].append({"step": "pair", "ok": bool(token), "durableOwnerBound": durable_bound})
    if not token:
        report["ok"] = False
        (OUT / "bis-campaign-ab.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
        return 1

    # Work A
    ca = assist(token, "/v1/conversations", method="POST", body={}, expect=201)
    if ca["status"] == 200:
        ca["ok"] = True
    id_a = ((ca["json"] or {}).get("result") or {}).get("id")
    work_a = ((ca["json"] or {}).get("result") or {}).get("workId")
    stream_a1 = stream_once(token, id_a, "Retiens le code ALPHA-MA3BIS. Confirme uniquement par ACK-A.")
    stream_a2 = stream_once(token, id_a, "Quel code t'ai-je donné ?")

    # Work B
    cb = assist(token, "/v1/conversations", method="POST", body={}, expect=201)
    if cb["status"] == 200:
        cb["ok"] = True
    id_b = ((cb["json"] or {}).get("result") or {}).get("id")
    work_b = ((cb["json"] or {}).get("result") or {}).get("workId")
    stream_b1 = stream_once(token, id_b, "Retiens le code BETA-MA3BIS. Confirme uniquement par ACK-B.")
    stream_b2 = stream_once(token, id_b, "Quel code t'ai-je donné ?")

    works = assist(token, "/v1/works", expect=200)
    items = ((works["json"] or {}).get("result") or {}).get("items") or []

    # Isolation: foreign token
    foreign = assist("foreign-not-a-session", "/v1/works", expect=401)
    foreign_conv = assist("foreign-not-a-session", f"/v1/conversations/{id_a}", expect=401)

    # Re-pair same Momentum owner — should see same works if durable bound
    token2, durable2, _ = pair_session()
    works2 = assist(token2, "/v1/works", expect=200) if token2 else {"ok": False, "json": {}}
    items2 = ((works2["json"] or {}).get("result") or {}).get("items") or []
    ids2 = {w.get("id") for w in items2}
    resume_ok = bool(work_a and work_a in ids2 and work_b and work_b in ids2)

    # Reload conversation A after re-pair (hydrate)
    info_a = assist(token2, f"/v1/conversations/{id_a}", expect=200) if token2 else {"ok": False}
    msgs_a = ((info_a.get("json") or {}).get("result") or {}).get("messages") or []

    report.update(
        {
            "durableOwnerBound": durable_bound and durable2,
            "workA": {"conversationId": id_a, "workId": work_a, "stream1Chars": len(stream_a1["joined"]), "stream2Chars": len(stream_a2["joined"])},
            "workB": {"conversationId": id_b, "workId": work_b, "stream1Chars": len(stream_b1["joined"]), "stream2Chars": len(stream_b2["joined"])},
            "worksListed": len(items),
            "worksAfterRepair": len(items2),
            "resumeSameOwnerOk": resume_ok,
            "messagesAfterHydrate": len(msgs_a),
            "foreignWorksBlocked": foreign["ok"],
            "foreignConvBlocked": foreign_conv["ok"],
            "independentWorks": id_a != id_b and work_a != work_b,
            "storage": ((works["json"] or {}).get("result") or {}).get("storage"),
        }
    )
    report["ok"] = all(
        [
            bool(token),
            bool(id_a and id_b and work_a and work_b),
            report["independentWorks"],
            len(items) >= 2,
            foreign["ok"],
            foreign_conv["ok"],
            (resume_ok if durable_bound else True),
            len(msgs_a) >= 2 if durable_bound else True,
        ]
    )
    out = OUT / "bis-campaign-ab.json"
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": report["ok"], "out": str(out), "resumeSameOwnerOk": resume_ok, "durableOwnerBound": report["durableOwnerBound"], "worksListed": len(items)}, ensure_ascii=False))
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
