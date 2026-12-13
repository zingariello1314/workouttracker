"""Atmosphere Media Bridge — GSMTC (PyWinRT), loopback-only consumers.

Contrat v1 : snapshots versionnés, pochettes bornées, commandes derrière consentement.
Aucun PCM / aucune écriture sportive.
"""

from __future__ import annotations

import asyncio
import base64
import hashlib
import logging
import secrets
import time
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

logger = logging.getLogger("atmosphere.media_bridge")

CONTRACT_VERSION = 1
MAX_THUMB_BYTES = 1_500_000
PREFERRED_HINTS = (
    "spotify",
    "applemusic",
    "itunes",
    "youtubemusic",
    "soundcloud",
    "amazonmusic",
    "chrome",
    "msedge",
    "firefox",
)

# WinRT PlaybackStatus numeric fallbacks (A0 saw raw ints)
_STATUS_MAP = {
    0: "closed",
    1: "opened",
    2: "changing",
    3: "stopped",
    4: "playing",
    5: "paused",
}


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _timespan_to_ms(value: Any) -> Optional[int]:
    """Convert WinRT timeline values to ms.

    PyWinRT 4.x exposes TimeSpan as ``datetime.timedelta`` (no ``.duration``).
    Legacy projections may expose ``.duration`` in 100-ns ticks.
    """
    if value is None:
        return None
    if isinstance(value, timedelta):
        ms = int(value.total_seconds() * 1000)
        return ms if ms >= 0 else None
    duration = getattr(value, "duration", None)
    if duration is not None:
        try:
            n = int(duration)
            if n < 0:
                return None
            return n // 10_000
        except (TypeError, ValueError):
            pass
    try:
        n = int(value)
        if n < 0:
            return None
        # Heuristic: large ints are ticks; small ints may already be ms — prefer ticks
        if n > 10_000_000:
            return n // 10_000
        return n
    except (TypeError, ValueError):
        return None


def _ticks_to_ms(ticks: Any) -> Optional[int]:
    """Backward-compatible alias."""
    return _timespan_to_ms(ticks)


def _status_label(raw: Any) -> str:
    if raw is None:
        return "unknown"
    if isinstance(raw, int):
        return _STATUS_MAP.get(raw, f"unknown_{raw}")
    s = str(raw)
    if "." in s:
        s = s.split(".")[-1]
    return s.lower()


def _map_ui_state(status: str, title: Optional[str], artist: Optional[str]) -> str:
    if status in {"playing"}:
        return "playing" if (title or artist) else "unknown_meta"
    if status in {"paused", "opened", "changing"}:
        return "paused" if (title or artist) else "unknown_meta"
    if status in {"stopped", "closed"}:
        return "no_session" if not (title or artist) else "paused"
    return "unknown_meta"


@dataclass
class BridgeState:
    control_allowed: bool = False
    preferred_source_id: Optional[str] = None
    preferred_app_hint: Optional[str] = None
    selected_source_id: Optional[str] = None
    thumb_cache: dict[str, dict[str, Any]] = field(default_factory=dict)
    last_snapshot: Optional[dict[str, Any]] = None
    subscribers: set[asyncio.Queue] = field(default_factory=set)
    poll_task: Optional[asyncio.Task] = None
    running: bool = False


_STATE = BridgeState()
_LOCK = asyncio.Lock()


def get_bridge_state() -> BridgeState:
    return _STATE


async def set_control_allowed(allowed: bool) -> dict[str, Any]:
    _STATE.control_allowed = bool(allowed)
    return {"ok": True, "controlAllowed": _STATE.control_allowed, "updatedAt": _utc_now()}


async def set_preferred_source(
    source_id: Optional[str],
    *,
    preferred_app_hint: Optional[str] = None,
) -> dict[str, Any]:
    _STATE.preferred_source_id = (source_id or "").strip() or None
    if preferred_app_hint is not None:
        _STATE.preferred_app_hint = (preferred_app_hint or "").strip().lower() or None
    elif _STATE.preferred_source_id:
        sid = _STATE.preferred_source_id.lower()
        for hint in PREFERRED_HINTS:
            if hint in sid:
                _STATE.preferred_app_hint = hint
                break
    if _STATE.preferred_source_id:
        _STATE.selected_source_id = _STATE.preferred_source_id
    snap = await build_snapshot()
    await _broadcast(snap)
    return {
        "ok": True,
        "preferredSourceId": _STATE.preferred_source_id,
        "preferredAppHint": _STATE.preferred_app_hint,
        "snapshot": snap,
    }


def _score_session(
    source_id: str,
    status: str,
    is_windows_current: bool,
    *,
    has_metadata: bool = True,
    preferred_app_hint: Optional[str] = None,
) -> int:
    """Score de sélection. Métadonnées vides sont fortement déclassées (MEDIA-01/02)."""
    sid = (source_id or "").lower()
    score = 0
    for i, hint in enumerate(PREFERRED_HINTS):
        if hint in sid:
            score += 100 - i
            break
    if status == "playing":
        score += 50
    elif status == "paused":
        score += 20
    if is_windows_current:
        score += 5
    # Préférence exacte de session (manuel)
    if _STATE.preferred_source_id and source_id == _STATE.preferred_source_id:
        score += 200
    if _STATE.selected_source_id and source_id == _STATE.selected_source_id:
        score += 150
    # Préférence de famille d'app (spotify, chrome…) — retrouve une nouvelle instance
    hint = (preferred_app_hint or getattr(_STATE, "preferred_app_hint", None) or "").strip().lower()
    if hint and hint in sid:
        score += 180
    # Sans titre/artiste : ne pas gagner contre un lecteur réel (Chrome vide vs Spotify)
    if not has_metadata:
        score -= 120
    return score


async def _read_thumbnail_b64(props) -> tuple[Optional[str], Optional[str], Optional[str]]:
    """Returns (data_url, content_hash, error)."""
    try:
        thumb = getattr(props, "thumbnail", None)
        if not thumb:
            return None, None, None
        from winrt.windows.storage.streams import Buffer, InputStreamOptions

        ras = await thumb.open_read_async()
        size = int(ras.size)
        if size <= 0:
            return None, None, "empty_thumbnail"
        if size > MAX_THUMB_BYTES:
            return None, None, "thumbnail_too_large"
        buf = Buffer(size)
        await ras.read_async(buf, size, InputStreamOptions.NONE)
        raw = bytes(buf)
        digest = hashlib.sha256(raw).hexdigest()[:24]
        cached = _STATE.thumb_cache.get(digest)
        if cached:
            return cached["dataUrl"], digest, None
        # sniff mime
        mime = "image/jpeg"
        if raw[:8] == b"\x89PNG\r\n\x1a\n":
            mime = "image/png"
        elif raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
            mime = "image/webp"
        data_url = f"data:{mime};base64,{base64.b64encode(raw).decode('ascii')}"
        _STATE.thumb_cache[digest] = {"dataUrl": data_url, "ts": time.time(), "bytes": size}
        # bound cache
        if len(_STATE.thumb_cache) > 24:
            oldest = sorted(_STATE.thumb_cache.items(), key=lambda kv: kv[1]["ts"])[:8]
            for k, _ in oldest:
                _STATE.thumb_cache.pop(k, None)
        return data_url, digest, None
    except Exception as exc:  # noqa: BLE001
        logger.debug("thumbnail read failed: %s", exc)
        return None, None, str(exc)


async def _collect_sessions() -> dict[str, Any]:
    try:
        from winrt.windows.media.control import (
            GlobalSystemMediaTransportControlsSessionManager as SessionManager,
        )
    except ImportError as exc:
        return {
            "ok": False,
            "contractVersion": CONTRACT_VERSION,
            "error": "winrt_import_failed",
            "detail": str(exc),
            "sessions": [],
            "selected": None,
            "updatedAt": _utc_now(),
        }

    manager = await SessionManager.request_async()
    sessions = list(manager.get_sessions())
    current = manager.get_current_session()
    current_id = current.source_app_user_model_id if current else None

    out: list[dict[str, Any]] = []
    session_objs: dict[str, Any] = {}

    for session in sessions:
        source_id = session.source_app_user_model_id
        session_objs[source_id] = session
        props = await session.try_get_media_properties_async()
        playback = session.get_playback_info()
        timeline = session.get_timeline_properties()
        controls = playback.controls if playback else None
        status = _status_label(getattr(playback, "playback_status", None))
        title = (getattr(props, "title", None) or None) if props else None
        artist = (getattr(props, "artist", None) or None) if props else None
        album = (getattr(props, "album_title", None) or None) if props else None
        # IMPORTANT: pass the TimeSpan/timedelta object itself — not .duration
        # (PyWinRT 4 returns timedelta; .duration is absent → false nulls).
        position_raw = getattr(timeline, "position", None) if timeline else None
        start_raw = getattr(timeline, "start_time", None) if timeline else None
        end_raw = getattr(timeline, "end_time", None) if timeline else None
        min_seek_raw = getattr(timeline, "min_seek_time", None) if timeline else None
        max_seek_raw = getattr(timeline, "max_seek_time", None) if timeline else None
        last_updated_raw = getattr(timeline, "last_updated_time", None) if timeline else None

        pos_ms = _timespan_to_ms(position_raw)
        start_ms = _timespan_to_ms(start_raw)
        end_ms = _timespan_to_ms(end_raw)
        min_seek_ms = _timespan_to_ms(min_seek_raw)
        max_seek_ms = _timespan_to_ms(max_seek_raw)
        duration_ms = None
        if end_ms is not None and start_ms is not None and end_ms >= start_ms:
            duration_ms = end_ms - start_ms
        elif end_ms is not None and end_ms > 0:
            duration_ms = end_ms
        # last_updated_time may be DateTime — keep ISO if convertible
        last_updated_iso = None
        if isinstance(last_updated_raw, datetime):
            last_updated_iso = last_updated_raw.astimezone(timezone.utc).isoformat()
        elif last_updated_raw is not None:
            last_updated_iso = repr(last_updated_raw)[:120]

        playback_rate = getattr(playback, "playback_rate", None)
        try:
            playback_rate = float(playback_rate) if playback_rate is not None else None
        except (TypeError, ValueError):
            playback_rate = None

        thumb_url = None
        thumb_hash = None
        thumb_err = None
        # Only decode thumb for candidates we might select (costly)
        out.append(
            {
                "sourceAppId": source_id,
                "isWindowsCurrent": source_id == current_id,
                "title": title,
                "artist": artist,
                "album": album,
                "playbackStatus": status,
                "state": _map_ui_state(status, title, artist),
                "hasThumbnail": bool(getattr(props, "thumbnail", None)) if props else False,
                "thumbnailDataUrl": thumb_url,
                "thumbnailHash": thumb_hash,
                "thumbnailError": thumb_err,
                "positionMs": pos_ms,
                "durationMs": duration_ms,
                "minSeekMs": min_seek_ms,
                "maxSeekMs": max_seek_ms,
                "playbackRate": playback_rate,
                "timelineLastUpdated": last_updated_iso,
                "timelineNativeTypes": {
                    "position": type(position_raw).__name__ if position_raw is not None else None,
                    "end": type(end_raw).__name__ if end_raw is not None else None,
                },
                "timelineReliable": pos_ms is not None and duration_ms is not None and duration_ms > 0,
                "controls": {
                    "play": bool(getattr(controls, "is_play_enabled", False)) if controls else False,
                    "pause": bool(getattr(controls, "is_pause_enabled", False)) if controls else False,
                    "next": bool(getattr(controls, "is_next_enabled", False)) if controls else False,
                    "previous": bool(getattr(controls, "is_previous_enabled", False)) if controls else False,
                    "seek": bool(getattr(controls, "is_playback_position_enabled", False)) if controls else False,
                },
                "_props": props,
                "_score": _score_session(
                    source_id,
                    status,
                    source_id == current_id,
                    has_metadata=bool(title or artist),
                    preferred_app_hint=_STATE.preferred_app_hint,
                ),
            }
        )

    # pick selected
    if not out:
        return {
            "ok": True,
            "contractVersion": CONTRACT_VERSION,
            "bridge": "gsmtc",
            "controlAllowed": _STATE.control_allowed,
            "sessionCount": 0,
            "sessions": [],
            "selected": None,
            "state": "no_session",
            "updatedAt": _utc_now(),
            "_session_objs": session_objs,
        }

    ranked = sorted(out, key=lambda s: s["_score"], reverse=True)
    selected = ranked[0]
    _STATE.selected_source_id = selected["sourceAppId"]

    # decode thumbnail for selected only
    props = selected.pop("_props", None)
    for s in out:
        s.pop("_props", None)
        s.pop("_score", None)

    if props is not None and selected.get("hasThumbnail"):
        data_url, digest, err = await _read_thumbnail_b64(props)
        selected["thumbnailDataUrl"] = data_url
        selected["thumbnailHash"] = digest
        selected["thumbnailError"] = err

    sessions_public: list[dict[str, Any]] = []
    for s in out:
        row = {k: v for k, v in s.items() if k != "thumbnailDataUrl"}
        row["hasThumbnailData"] = bool(s.get("thumbnailDataUrl"))
        sessions_public.append(row)

    return {
        "ok": True,
        "contractVersion": CONTRACT_VERSION,
        "bridge": "gsmtc",
        "controlAllowed": _STATE.control_allowed,
        "sessionCount": len(out),
        "sessions": sessions_public,
        "selected": selected,
        "state": selected["state"] if selected else "no_session",
        "updatedAt": _utc_now(),
        "preferredSourceId": _STATE.preferred_source_id,
        "_session_objs": session_objs,
    }


async def build_snapshot() -> dict[str, Any]:
    async with _LOCK:
        raw = await _collect_sessions()
        # strip internal
        raw.pop("_session_objs", None)
        # keep selected thumbnail for frontend
        _STATE.last_snapshot = raw
        return raw


async def _broadcast(snapshot: dict[str, Any]) -> None:
    dead: list[asyncio.Queue] = []
    for q in list(_STATE.subscribers):
        try:
            if q.full():
                try:
                    q.get_nowait()
                except asyncio.QueueEmpty:
                    pass
            q.put_nowait(snapshot)
        except Exception:  # noqa: BLE001
            dead.append(q)
    for q in dead:
        _STATE.subscribers.discard(q)


async def subscribe() -> asyncio.Queue:
    q: asyncio.Queue = asyncio.Queue(maxsize=4)
    _STATE.subscribers.add(q)
    if _STATE.last_snapshot:
        await q.put(_STATE.last_snapshot)
    else:
        snap = await build_snapshot()
        await q.put(snap)
    await ensure_poller()
    return q


def unsubscribe(q: asyncio.Queue) -> None:
    _STATE.subscribers.discard(q)


async def force_close_subscribers(reason: str = "session_ended") -> int:
    """Réveille toutes les files WS avec un signal de fin (révocation / kill-switch)."""
    payload = {"type": reason, "ok": False}
    n = 0
    for q in list(_STATE.subscribers):
        try:
            if q.full():
                try:
                    q.get_nowait()
                except asyncio.QueueEmpty:
                    pass
            q.put_nowait(payload)
            n += 1
        except Exception:  # noqa: BLE001
            pass
    return n


async def ensure_poller() -> None:
    if _STATE.poll_task and not _STATE.poll_task.done():
        return
    _STATE.running = True

    async def _loop():
        while _STATE.running and _STATE.subscribers:
            try:
                snap = await build_snapshot()
                await _broadcast(snap)
            except Exception as exc:  # noqa: BLE001
                logger.warning("atmosphere poll error: %s", exc)
            await asyncio.sleep(1.0)
        _STATE.poll_task = None

    _STATE.poll_task = asyncio.create_task(_loop())


async def stop_poller() -> None:
    _STATE.running = False
    if _STATE.poll_task:
        _STATE.poll_task.cancel()
        _STATE.poll_task = None


async def execute_command(command: str, seek_ms: Optional[int] = None) -> dict[str, Any]:
    if not _STATE.control_allowed:
        return {
            "ok": False,
            "error": "control_not_allowed",
            "detail": "Activez le consentement commandes dans le lab Atmosphere.",
        }

    cmd = (command or "").strip().lower()
    if cmd not in {"play", "pause", "next", "previous", "seek"}:
        return {"ok": False, "error": "unknown_command"}

    async with _LOCK:
        raw = await _collect_sessions()
        session_objs = raw.pop("_session_objs", {})
        selected = raw.get("selected")
        if not selected:
            return {"ok": False, "error": "no_session", "snapshot": raw}
        source_id = selected["sourceAppId"]
        session = session_objs.get(source_id)
        if session is None:
            return {"ok": False, "error": "session_lost"}

        controls = selected.get("controls") or {}
        need = {
            "play": "play",
            "pause": "pause",
            "next": "next",
            "previous": "previous",
            "seek": "seek",
        }[cmd]
        if not controls.get(need):
            return {"ok": False, "error": "command_not_supported", "command": cmd, "snapshot": raw}

        try:
            if cmd == "play":
                ok = await session.try_play_async()
            elif cmd == "pause":
                ok = await session.try_pause_async()
            elif cmd == "next":
                ok = await session.try_skip_next_async()
            elif cmd == "previous":
                ok = await session.try_skip_previous_async()
            elif cmd == "seek":
                if seek_ms is None or seek_ms < 0:
                    return {"ok": False, "error": "invalid_seek"}
                # PyWinRT 4: try_change_playback_position_async attend des ticks 100 ns (int),
                # pas un TimeSpan/.NET ni un timedelta.
                ok = await session.try_change_playback_position_async(int(seek_ms) * 10_000)
            else:
                ok = False
        except Exception as exc:  # noqa: BLE001
            return {"ok": False, "error": "native_call_failed", "detail": str(exc)}

        await asyncio.sleep(0.35)
        after = await _collect_sessions()
        after.pop("_session_objs", None)
        _STATE.last_snapshot = after
        await _broadcast(after)
        return {
            "ok": bool(ok),
            "command": cmd,
            "sourceAppId": source_id,
            "nativeAccepted": bool(ok),
            "snapshot": after,
            "observedState": (after.get("selected") or {}).get("state"),
        }
