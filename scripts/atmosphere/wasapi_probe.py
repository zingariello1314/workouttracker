#!/usr/bin/env python3
"""Atmosphere A1 — sonde WASAPI / dépendances.

Essaie PyAudioWPatch si installé ; sinon documente le blocage.
Aucun PCM n'est écrit sur disque.
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--json", default="")
    args = parser.parse_args()

    payload = {
        "ok": False,
        "ts": datetime.now(timezone.utc).isoformat(),
        "python": sys.version.split()[0],
        "capture": None,
        "note": None,
    }

    try:
        import pyaudiowpatch as pyaudio  # type: ignore

        p = pyaudio.PyAudio()
        try:
            wasapi_info = p.get_host_api_info_by_type(pyaudio.paWASAPI)
            default_speakers = p.get_device_info_by_index(wasapi_info["defaultOutputDevice"])
            if not default_speakers.get("isLoopbackDevice"):
                for i in range(p.get_device_count()):
                    dev = p.get_device_info_by_index(i)
                    if default_speakers["name"] in dev["name"] and dev.get("isLoopbackDevice"):
                        default_speakers = dev
                        break
            payload.update(
                {
                    "ok": True,
                    "capture": "wasapi_loopback_available",
                    "device": default_speakers.get("name"),
                    "note": "PyAudioWPatch détecté — capture globale possible avec consentement. Aucun stream ouvert ici.",
                }
            )
        finally:
            p.terminate()
    except ImportError:
        payload.update(
            {
                "ok": False,
                "capture": "unavailable",
                "error": "pyaudiowpatch_not_installed",
                "hint": "pip install PyAudioWPatch  # licence à vérifier avant usage prod",
                "note": "Fallback A1 : signal simulé / tone dans le lab. Process-loopback MS samples non branchés.",
            }
        )
    except Exception as exc:  # noqa: BLE001
        payload.update({"ok": False, "error": str(exc), "capture": "error"})

    print(json.dumps(payload, indent=2, ensure_ascii=False))
    if args.json:
        with open(args.json, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2, ensure_ascii=False)


if __name__ == "__main__":
    main()
