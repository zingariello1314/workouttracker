#!/usr/bin/env python3
"""
Atmosphere A0 — sonde GSMTC (Global System Media Transport Controls).

Usage (depuis la racine, venv activé) :
  python scripts/atmosphere/gsmtc_probe.py
  python scripts/atmosphere/gsmtc_probe.py --watch 8
  python scripts/atmosphere/gsmtc_probe.py --json out.json

Ne commande aucune session sans --allow-control (désactivé par défaut).
N'écrit aucune donnée personnelle hors le fichier JSON demandé.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import sys
from datetime import datetime, timezone


def _status_name(value) -> str:
    try:
        return str(value).split(".")[-1]
    except Exception:
        return str(value)


async def snapshot_sessions():
    try:
        from winrt.windows.media.control import (
            GlobalSystemMediaTransportControlsSessionManager as SessionManager,
        )
    except ImportError as exc:
        return {
            "ok": False,
            "error": "winrt_import_failed",
            "detail": str(exc),
            "hint": "pip install winrt-runtime winrt-Windows.Media.Control winrt-Windows.Foundation",
            "python": sys.version,
        }

    manager = await SessionManager.request_async()
    sessions = list(manager.get_sessions())
    current = manager.get_current_session()
    current_id = current.source_app_user_model_id if current else None

    out_sessions = []
    for session in sessions:
        props = await session.try_get_media_properties_async()
        playback = session.get_playback_info()
        timeline = session.get_timeline_properties()
        controls = playback.controls if playback else None
        out_sessions.append(
            {
                "source_app_user_model_id": session.source_app_user_model_id,
                "is_current": session.source_app_user_model_id == current_id,
                "title": getattr(props, "title", None) if props else None,
                "artist": getattr(props, "artist", None) if props else None,
                "album_title": getattr(props, "album_title", None) if props else None,
                "has_thumbnail": bool(getattr(props, "thumbnail", None)) if props else False,
                "playback_status": _status_name(getattr(playback, "playback_status", None)),
                "controls": {
                    "play": bool(getattr(controls, "is_play_enabled", False)) if controls else False,
                    "pause": bool(getattr(controls, "is_pause_enabled", False)) if controls else False,
                    "next": bool(getattr(controls, "is_next_enabled", False)) if controls else False,
                    "previous": bool(getattr(controls, "is_previous_enabled", False)) if controls else False,
                    "seek": bool(getattr(controls, "is_playback_position_enabled", False)) if controls else False,
                },
                "timeline": {
                    "position_ticks": getattr(getattr(timeline, "position", None), "duration", None),
                    "start_ticks": getattr(getattr(timeline, "start_time", None), "duration", None),
                    "end_ticks": getattr(getattr(timeline, "end_time", None), "duration", None),
                },
            }
        )

    return {
        "ok": True,
        "ts": datetime.now(timezone.utc).isoformat(),
        "python": sys.version.split()[0],
        "session_count": len(out_sessions),
        "sessions": out_sessions,
        "note": "Métadonnées locales GSMTC uniquement. Aucune commande envoyée.",
    }


async def main():
    parser = argparse.ArgumentParser(description="Atmosphere A0 GSMTC probe")
    parser.add_argument("--watch", type=float, default=0, help="Resample every N seconds (0 = once)")
    parser.add_argument("--json", type=str, default="", help="Write last snapshot to path")
    parser.add_argument(
        "--allow-control",
        action="store_true",
        help="Reserved — control remains disabled in A0 probe",
    )
    args = parser.parse_args()

    if args.allow_control:
        print("NOTE: --allow-control reconnu mais aucune commande n'est envoyée en A0.", file=sys.stderr)

    async def run_once():
        data = await snapshot_sessions()
        print(json.dumps(data, ensure_ascii=False, indent=2))
        if args.json:
            with open(args.json, "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False, indent=2)
        return data

    if args.watch and args.watch > 0:
        while True:
            await run_once()
            await asyncio.sleep(args.watch)
    else:
        await run_once()


if __name__ == "__main__":
    asyncio.run(main())
