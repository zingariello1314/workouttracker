#!/usr/bin/env python3
"""Probe capture-system-or-process-audio — no PCM written to disk."""

from __future__ import annotations

import json
import math
import struct
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def rms_i16(pcm: memoryview, channels: int) -> float:
    n = len(pcm) // 2
    if n <= 0:
        return 0.0
    fmt = "<" + "h" * n
    try:
        samples = struct.unpack(fmt, pcm.tobytes() if hasattr(pcm, "tobytes") else bytes(pcm))
    except Exception:
        return 0.0
    # mixdown rough
    acc = 0.0
    for i in range(0, len(samples), max(1, channels)):
        acc += (samples[i] / 32768.0) ** 2
    frames = max(1, len(samples) // max(1, channels))
    return math.sqrt(acc / frames)


def main():
    import capture_system_or_process_audio as cspa

    catalog = cspa.discover(active_only=False)
    apps = []
    for t in catalog.applications:
        apps.append(
            {
                "name": t.name,
                "pid": t.pid,
                "active_audio": bool(t.active_audio),
                "app_id": getattr(t, "app_id", None),
                "executable_path": str(getattr(t, "executable_path", "") or ""),
            }
        )

    # Prefer Spotify process capture; fallback default_output (global — documented)
    target = None
    mode = None
    for t in catalog.applications:
        name = (t.name or "").lower()
        exe = str(getattr(t, "executable_path", "") or "").lower()
        if "spotify" in name or "spotify" in exe:
            if t.active_audio:
                target = t
                mode = "process_spotify_active"
                break
            if target is None:
                target = t
                mode = "process_spotify"
    if target is None:
        target = cspa.default_output()
        mode = "default_output_loopback"

    energies = []
    frames_total = 0
    err = None
    try:
        with cspa.capture(target) as stream:
            t0 = time.time()
            for outcome in stream:
                for block in outcome.blocks:
                    mv = memoryview(block)
                    e = rms_i16(mv, int(block.channels))
                    energies.append(round(e, 5))
                    frames_total += int(block.frames)
                if time.time() - t0 > 1.2:
                    break
    except Exception as exc:  # noqa: BLE001
        err = str(exc)

    payload = {
        "ok": err is None and len(energies) > 0,
        "ts": datetime.now(timezone.utc).isoformat(),
        "package": "capture-system-or-process-audio==1.4.1",
        "license": "Apache-2.0",
        "mode": mode,
        "targetName": getattr(target, "name", None),
        "targetPid": getattr(target, "pid", None),
        "appsDiscovered": len(apps),
        "apps": apps[:24],
        "spotifyCandidates": [a for a in apps if "spotify" in (a["name"] or "").lower()],
        "energySamples": energies[:40],
        "energyMean": round(sum(energies) / len(energies), 5) if energies else None,
        "framesTotal": frames_total,
        "pcmWrittenToDisk": False,
        "error": err,
        "note": "PCM never written. Process capture preferred; default_output is global fallback.",
    }
    out = ROOT / "diagnostics" / "momentum-atmosphere" / "proof" / "cspa_probe_a1c.json"
    out.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(payload, ensure_ascii=False, indent=2))
    print("wrote", out)


if __name__ == "__main__":
    main()
