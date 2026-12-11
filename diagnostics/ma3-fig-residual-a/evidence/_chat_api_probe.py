import json
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
HOME = ROOT / "diagnostics/ma3-fig-residual-a/assistant-home"
OUT = ROOT / "diagnostics/ma3-fig-residual-a/evidence/CHAT-API-PROBE.json"
cred = json.loads(
    (ROOT / "diagnostics/ma3-fig-residual-a/evidence/SYNTH-CREDENTIALS.local.json").read_text(encoding="utf-8")
)
token = (HOME / "token").read_text(encoding="utf-8").strip()
owner = cred["userId"]
ASSIST = "http://127.0.0.1:8791"


def req_json(method, path, body=None, bearer=None, master=False, timeout=30):
    data = None if body is None else json.dumps(body).encode()
    headers = {"Accept": "application/json", "Origin": "http://127.0.0.1:3001"}
    if data is not None:
        headers["Content-Type"] = "application/json"
    if master:
        headers["Authorization"] = f"Bearer {token}"
    elif bearer:
        headers["Authorization"] = f"Bearer {bearer}"
    r = urllib.request.Request(ASSIST + path, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(r, timeout=timeout) as res:
            raw = res.read().decode()
            return res.status, (json.loads(raw) if raw.strip() else {})
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            j = json.loads(raw) if raw.strip() else {}
        except Exception:
            j = {"raw": raw[:300]}
        return e.code, j


def stream_message(cid: str, text: str, bearer: str, timeout: int = 120) -> dict:
    payload = json.dumps({"text": text}).encode()
    headers = {
        "Accept": "text/event-stream",
        "Content-Type": "application/json",
        "Content-Length": str(len(payload)),
        "Origin": "http://127.0.0.1:3001",
        "Authorization": f"Bearer {bearer}",
    }
    r = urllib.request.Request(
        f"{ASSIST}/v1/conversations/{cid}/messages",
        data=payload,
        headers=headers,
        method="POST",
    )
    buf = b""
    assembled = ""
    last = {}
    with urllib.request.urlopen(r, timeout=timeout) as res:
        while True:
            chunk = res.read(256)
            if not chunk:
                break
            buf += chunk
            while b"\n\n" in buf:
                block, buf = buf.split(b"\n\n", 1)
                data_line = ""
                for raw_line in block.split(b"\n"):
                    line = raw_line.decode("utf-8", errors="replace")
                    if line.startswith("data:"):
                        data_line = line[5:].strip()
                if not data_line:
                    continue
                try:
                    event = json.loads(data_line)
                except json.JSONDecodeError:
                    continue
                last = event
                if event.get("type") == "text.delta" or (event.get("result") or {}).get("text"):
                    piece = (event.get("result") or {}).get("text") or ""
                    assembled += piece
                if event.get("type") in {"error", "message.completed", "done"}:
                    break
    return {"last": last, "text": assembled}


events = []
req_json("POST", "/v1/privacy/unlock", {"durableOwnerId": owner}, master=True)
st, j = req_json("POST", "/v1/pair/challenge", {"durableOwnerId": owner}, master=True)
code = (j.get("result") or {}).get("code")
events.append({"challenge": st, "code": bool(code)})
st, j = req_json("POST", "/v1/pair/redeem", {"code": code})
sess = (j.get("result") or {}).get("sessionToken")
events.append({"redeem": st, "sess": bool(sess)})
st, j = req_json("GET", "/v1/provider", bearer=sess)
events.append({"provider": st, "body": j})
st, j = req_json("POST", "/v1/conversations", {}, bearer=sess)
cid = (j.get("result") or {}).get("id") or (j.get("result") or {}).get("conversationId")
events.append({"conv": st, "cid": cid})
marker = "P" + str(int(time.time()) % 100000)
t0 = time.time()
streamed = stream_message(cid, f"Reply with only the token ACK_{marker} and nothing else.", sess)
events.append({"stream_ms": int((time.time() - t0) * 1000), "stream_len": len(streamed.get("text") or ""), "preview": (streamed.get("text") or "")[:200]})
ack = f"ACK_{marker}" in (streamed.get("text") or "")
# Fallback: list messages
st, j = req_json("GET", f"/v1/conversations/{cid}/messages", bearer=sess)
msgs = (j.get("result") or {}).get("items") or (j.get("result") or {}).get("messages") or j.get("result") or []
if isinstance(msgs, list):
    texts = [str(m.get("content") or m.get("text") or "") for m in msgs]
    if any(f"ACK_{marker}" in t for t in texts):
        ack = True
    events.append({"list_status": st, "n": len(texts), "last": (texts[-1][:160] if texts else None)})
OUT.write_text(json.dumps({"ok": ack, "marker": marker, "events": events}, indent=2), encoding="utf-8")
print("DONE", ack)
