#!/usr/bin/env python3
"""Dump GSMTC timeline raw vs converted — A1 consolidation."""

from __future__ import annotations

import asyncio
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))


def inspect_timespan(label: str, value) -> dict:
    out = {
        "label": label,
        "pythonType": type(value).__name__ if value is not None else None,
        "repr": repr(value)[:200] if value is not None else None,
        "attrs": {},
        "durationAttr": None,
        "asInt": None,
        "msViaDuration": None,
    }
    if value is None:
        return out
    for name in dir(value):
        if name.startswith("_"):
            continue
        try:
            attr = getattr(value, name)
        except Exception as exc:  # noqa: BLE001
            out["attrs"][name] = f"<err {exc}>"
            continue
        if callable(attr):
            continue
        out["attrs"][name] = repr(attr)[:120]
    duration = getattr(value, "duration", None)
    out["durationAttr"] = duration
    try:
        out["asInt"] = int(value)
    except Exception:  # noqa: BLE001
        out["asInt"] = None
    try:
        if duration is not None:
            out["msViaDuration"] = int(duration) // 10_000
        elif out["asInt"] is not None:
            out["msViaDuration"] = int(out["asInt"]) // 10_000
    except Exception:  # noqa: BLE001
        out["msViaDuration"] = None
    return out


async def main():
    from winrt.windows.media.control import (
        GlobalSystemMediaTransportControlsSessionManager as SessionManager,
    )

    manager = await SessionManager.request_async()
    sessions = list(manager.get_sessions())
    rows = []
    for session in sessions:
        tl = session.get_timeline_properties()
        playback = session.get_playback_info()
        props = await session.try_get_media_properties_async()
        row = {
            "sourceAppId": session.source_app_user_model_id,
            "title": getattr(props, "title", None) if props else None,
            "playbackStatus": str(getattr(playback, "playback_status", None)),
            "timelineType": type(tl).__name__ if tl else None,
            "fields": {
                "position": inspect_timespan("position", getattr(tl, "position", None)),
                "start_time": inspect_timespan("start_time", getattr(tl, "start_time", None)),
                "end_time": inspect_timespan("end_time", getattr(tl, "end_time", None)),
                "min_seek_time": inspect_timespan("min_seek_time", getattr(tl, "min_seek_time", None)),
                "max_seek_time": inspect_timespan("max_seek_time", getattr(tl, "max_seek_time", None)),
            },
            "last_updated_time": inspect_timespan(
                "last_updated_time", getattr(tl, "last_updated_time", None)
            ),
            "playback_rate": getattr(playback, "playback_rate", None),
        }
        rows.append(row)

    payload = {
        "ts": datetime.now(timezone.utc).isoformat(),
        "sessionCount": len(rows),
        "sessions": rows,
        "note": "Investigation native WinRT timeline — aucune commande envoyée.",
    }
    out = ROOT / "diagnostics" / "momentum-atmosphere" / "proof" / "timeline_native_dump_a1c.json"
    out.write_text(json.dumps(payload, ensure_ascii=False, indent=2, default=str), encoding="utf-8")
    print(json.dumps(payload, ensure_ascii=False, indent=2, default=str)[:4000])
    print("wrote", out)


if __name__ == "__main__":
    asyncio.run(main())
