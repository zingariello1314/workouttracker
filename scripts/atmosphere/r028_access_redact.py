"""R028 — uvicorn access redact live after backend reload (:8000)."""
from __future__ import annotations

import json
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "diagnostics" / "momentum-atmosphere" / "proof" / "r028_access_log_redact.json"
LOGS = [
    ROOT / "diagnostics" / "momentum-atmosphere" / "proof" / "r028_uvicorn_stdout.log",
    ROOT / "diagnostics" / "momentum-atmosphere" / "proof" / "r028_uvicorn_stderr.log",
]
SECRET = "R028ForcedSecretTok3nXYZ"
ORIGIN = "http://127.0.0.1:3001"


def hit(url: str) -> int:
    req = urllib.request.Request(url, headers={"Origin": ORIGIN, "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=8) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code
    except Exception:
        return 0


def main():
    sizes_before = {str(p): (p.stat().st_size if p.exists() else 0) for p in LOGS}
    status = hit(f"http://127.0.0.1:8000/api/v1/atmosphere/media/ws?token={SECRET}")
    # HTTP GET on WS path may 404/403/426 — still should hit access log
    status2 = hit(f"http://127.0.0.1:8000/api/v1/atmosphere/lab/session?token={SECRET}&password=hunter2")
    chunks = []
    for p in LOGS:
        if not p.exists():
            continue
        data = p.read_bytes()[sizes_before[str(p)] :]
        chunks.append(data.decode("utf-8", "ignore"))
    txt = "".join(chunks)
    leaked = SECRET in txt or "hunter2" in txt
    redacted = "[redacted]" in txt
    token_eq = [ln for ln in txt.splitlines() if "token=" in ln.lower() or "password=" in ln.lower()]
    OUT.write_text(
        json.dumps(
            {
                "revision": "R028",
                "httpStatusWsPath": status,
                "httpStatusSessionQuery": status2,
                "secretLeakedInLogs": leaked,
                "redactedMarkerPresent": redacted,
                "sensitiveLineCount": len(token_eq),
                "sampleLines": [ln[:240] for ln in token_eq[:8]],
                "verdict": "FAIL" if leaked else "PASS",
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    print(json.dumps({"verdict": "FAIL" if leaked else "PASS", "leaked": leaked, "redacted": redacted, "status": status, "status2": status2}))


if __name__ == "__main__":
    main()
