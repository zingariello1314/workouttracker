"""R027 AXE4 — query strings sensibles doivent être [redacted] dans uvicorn.access."""
from __future__ import annotations

import logging
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from zlib_server import _UvicornAccessQueryRedact  # noqa: E402


def emit(msg: str, args=None, extra=None) -> str:
    log = logging.getLogger("uvicorn.access.test-r027")
    log.handlers.clear()
    log.setLevel(logging.INFO)
    log.addFilter(_UvicornAccessQueryRedact())
    captured: list[str] = []

    class H(logging.Handler):
        def emit(self, record):
            captured.append(self.format(record))

    h = H()
    h.setFormatter(logging.Formatter("%(message)s"))
    log.addHandler(h)
    if extra:
        rec = logging.LogRecord("uvicorn.access.test-r027", logging.INFO, "", 0, msg, args, None)
        rec.args = extra
        log.handle(rec)
    else:
        log.info(msg)
    return captured[0] if captured else ""


def main():
    cases = []
    s = emit('127.0.0.1:1 - "GET /api/v1/atmosphere/audio/ws?token=SECRET123 HTTP/1.1" 403')
    cases.append({"id": "token_query_403", "out": s, "ok": "SECRET123" not in s and "[redacted]" in s})
    s = emit('x - "POST /auth/login?password=hunter2 HTTP/1.1" 401')
    cases.append({"id": "password_401", "out": s, "ok": "hunter2" not in s})
    s = emit("%s", extra={"request_line": "GET /x?code=999111 HTTP/1.1", "status_code": 200})
    cases.append(
        {
            "id": "request_line_dict",
            "out": s,
            "ok": "999111" not in s,
        }
    )
    ok = all(c["ok"] for c in cases)
    out = {"round": "R027", "ok": ok, "cases": cases}
    dest = ROOT / "diagnostics" / "momentum-atmosphere" / "proof" / "r027_access_log_redact.json"
    dest.write_text(__import__("json").dumps(out, indent=2), encoding="utf-8")
    print(__import__("json").dumps(out, indent=2))
    raise SystemExit(0 if ok else 1)


if __name__ == "__main__":
    main()
