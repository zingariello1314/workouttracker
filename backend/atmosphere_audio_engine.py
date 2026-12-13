"""Atmosphere Audio Engine — CSPA capture → FFT features (no PCM persistence).

Licence retenue : capture-system-or-process-audio Apache-2.0.
Préférence : capture processus musical ; fallback loopback global explicite.
"""

from __future__ import annotations

import asyncio
import logging
import math
import struct
import threading
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Optional

logger = logging.getLogger("atmosphere.audio")

N_BANDS = 8


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _rms_f32(raw: bytes) -> float:
    n = len(raw) // 4
    if n <= 0:
        return 0.0
    vals = struct.unpack("<" + "f" * n, raw)
    acc = 0.0
    for v in vals:
        acc += v * v
    return math.sqrt(acc / n)


def _bands_f32(raw: bytes, n_bands: int = N_BANDS) -> list[float]:
    """Lightweight DFT on downsampled mono mix — demo-grade, bounded."""
    n = len(raw) // 4
    if n < 64:
        return [0.0] * n_bands
    vals = struct.unpack("<" + "f" * n, raw)
    # mono mix every 2 samples if stereo-ish length even
    mono = []
    step = 2 if n % 2 == 0 else 1
    for i in range(0, min(n, 2048), step):
        if step == 2 and i + 1 < n:
            mono.append(0.5 * (vals[i] + vals[i + 1]))
        else:
            mono.append(vals[i])
    m = len(mono)
    bands = []
    for k in range(1, n_bands + 1):
        re = 0.0
        im = 0.0
        for i, x in enumerate(mono):
            ang = 2 * math.pi * k * 6 * i / m
            re += x * math.cos(ang)
            im -= x * math.sin(ang)
        bands.append(math.sqrt(re * re + im * im) / m)
    peak = max(bands) or 1e-9
    return [min(1.0, b / peak) for b in bands]


@dataclass
class AudioEngineState:
    consent: bool = False
    mode: str = "off"  # off | process | loopback | simulated | error
    scope_note: str = ""
    running: bool = False
    last_features: Optional[dict[str, Any]] = None
    subscribers: set[asyncio.Queue] = field(default_factory=set)
    thread: Optional[threading.Thread] = None
    stop_event: threading.Event = field(default_factory=threading.Event)
    error: Optional[str] = None
    env: float = 0.0
    noise_floor: float = 0.002


_AUDIO = AudioEngineState()
_MAIN_LOOP: Optional[asyncio.AbstractEventLoop] = None


def get_audio_state() -> AudioEngineState:
    return _AUDIO


def set_main_loop(loop: asyncio.AbstractEventLoop) -> None:
    global _MAIN_LOOP
    _MAIN_LOOP = loop


def audio_status() -> dict[str, Any]:
    return {
        "ok": True,
        "consent": _AUDIO.consent,
        "mode": _AUDIO.mode,
        "running": _AUDIO.running,
        "scopeNote": _AUDIO.scope_note,
        "error": _AUDIO.error,
        "lastFeatures": _AUDIO.last_features,
        "updatedAt": _utc_now(),
        "package": "capture-system-or-process-audio",
        "license": "Apache-2.0",
    }


async def set_audio_consent(allowed: bool, prefer_process: bool = True) -> dict[str, Any]:
    _AUDIO.consent = bool(allowed)
    if not _AUDIO.consent:
        await stop_capture()
        return {"ok": True, **audio_status()}
    await start_capture(prefer_process=prefer_process)
    return {"ok": True, **audio_status()}


def _pick_target(prefer_process: bool):
    import capture_system_or_process_audio as cspa

    if prefer_process:
        catalog = cspa.discover(active_only=False)
        # Prefer active Spotify / music apps
        ranked = []
        for t in catalog.applications:
            name = (t.name or "").lower()
            score = 0
            if "spotify" in name:
                score += 50
            if "music" in name:
                score += 20
            if t.active_audio:
                score += 30
            if "lively" in name:
                score -= 40  # wallpaper engine noise
            if score > 0:
                ranked.append((score, t))
        ranked.sort(key=lambda x: x[0], reverse=True)
        if ranked:
            t = ranked[0][1]
            return t, "process", f"Capture ciblée processus « {t.name} » (pid {t.pid})."
    return cspa.default_output(), "loopback", (
        "Fallback loopback global : tout son de la sortie système peut être analysé "
        "(notifications, vidéos, etc.). Aucun PCM n'est enregistré."
    )


def _capture_loop(prefer_process: bool) -> None:
    try:
        import capture_system_or_process_audio as cspa
    except ImportError as exc:
        _AUDIO.error = f"import_failed:{exc}"
        _AUDIO.mode = "error"
        _AUDIO.running = False
        return

    try:
        target, mode, note = _pick_target(prefer_process)
        _AUDIO.mode = mode
        _AUDIO.scope_note = note
        _AUDIO.error = None
        _AUDIO.noise_floor = 0.002
        _AUDIO.env = 0.0
        attack = 0.35
        release = 0.12
        with cspa.capture(target) as stream:
            _AUDIO.running = True
            for outcome in stream:
                if _AUDIO.stop_event.is_set() or not _AUDIO.consent:
                    break
                for block in outcome.blocks:
                    raw = block.to_bytes()
                    rms = _rms_f32(raw)
                    # adaptive noise gate — don't amplify silence to max
                    if rms < _AUDIO.noise_floor * 1.5:
                        _AUDIO.noise_floor = min(_AUDIO.noise_floor * 1.01 + 1e-5, 0.008)
                        gated = 0.0
                    else:
                        _AUDIO.noise_floor = max(0.001, _AUDIO.noise_floor * 0.995)
                        gated = min(1.0, (rms - _AUDIO.noise_floor) / max(0.05, 0.35 - _AUDIO.noise_floor))
                    if gated > _AUDIO.env:
                        _AUDIO.env += (gated - _AUDIO.env) * attack
                    else:
                        _AUDIO.env += (gated - _AUDIO.env) * release
                    bands = _bands_f32(raw)
                    transient = 0.0
                    if _AUDIO.last_features:
                        prev = float(_AUDIO.last_features.get("energy") or 0)
                        transient = max(0.0, min(1.0, (_AUDIO.env - prev) * 2.2))
                    features = {
                        "source": "wasapi_process" if mode == "process" else "wasapi_loopback",
                        "bands": [round(b, 4) for b in bands],
                        "energy": round(_AUDIO.env, 4),
                        "rmsRaw": round(rms, 5),
                        "transient": round(transient, 4),
                        "silence": bool(gated <= 0.02),
                        "ts": time.time(),
                        "rate": int(block.rate),
                        "channels": int(block.channels),
                    }
                    _AUDIO.last_features = features
                    _broadcast_threadsafe(features)
    except Exception as exc:  # noqa: BLE001
        logger.exception("audio capture failed")
        _AUDIO.error = str(exc)
        _AUDIO.mode = "error"
    finally:
        _AUDIO.running = False
        if _AUDIO.mode != "error":
            _AUDIO.mode = "off"


def _broadcast_threadsafe(features: dict[str, Any]) -> None:
    loop = _MAIN_LOOP
    if loop is None:
        return

    def _push():
        dead = []
        for q in list(_AUDIO.subscribers):
            try:
                if q.full():
                    try:
                        q.get_nowait()
                    except asyncio.QueueEmpty:
                        pass
                q.put_nowait(features)
            except Exception:  # noqa: BLE001
                dead.append(q)
        for q in dead:
            _AUDIO.subscribers.discard(q)

    try:
        loop.call_soon_threadsafe(_push)
    except Exception:  # noqa: BLE001
        pass


async def start_capture(prefer_process: bool = True) -> dict[str, Any]:
    if not _AUDIO.consent:
        return {"ok": False, "error": "consent_required"}
    if _AUDIO.running and _AUDIO.thread and _AUDIO.thread.is_alive():
        return {"ok": True, **audio_status()}
    await stop_capture()
    _AUDIO.stop_event = threading.Event()
    _AUDIO.thread = threading.Thread(
        target=_capture_loop, args=(prefer_process,), name="atm-audio", daemon=True
    )
    _AUDIO.thread.start()
    await asyncio.sleep(0.35)
    return {"ok": True, **audio_status()}


async def stop_capture() -> dict[str, Any]:
    _AUDIO.stop_event.set()
    th = _AUDIO.thread
    if th and th.is_alive():
        th.join(timeout=2.0)
    _AUDIO.thread = None
    _AUDIO.running = False
    if _AUDIO.mode not in {"error"}:
        _AUDIO.mode = "off"
    return {"ok": True, **audio_status()}


async def subscribe_audio() -> asyncio.Queue:
    q: asyncio.Queue = asyncio.Queue(maxsize=8)
    _AUDIO.subscribers.add(q)
    if _AUDIO.last_features:
        await q.put(_AUDIO.last_features)
    return q


def unsubscribe_audio(q: asyncio.Queue) -> None:
    _AUDIO.subscribers.discard(q)


async def force_close_audio_subscribers(reason: str = "session_ended") -> int:
    payload = {"type": reason, "ok": False}
    n = 0
    for q in list(_AUDIO.subscribers):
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
