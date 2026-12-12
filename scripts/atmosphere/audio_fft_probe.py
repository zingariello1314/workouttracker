#!/usr/bin/env python3
"""
Atmosphere A0 — sonde audio FFT (signal de test uniquement).

Usage :
  python scripts/atmosphere/audio_fft_probe.py
  python scripts/atmosphere/audio_fft_probe.py --json diagnostics/momentum-atmosphere/proof/audio_fft_test_a0.json

Ne capture PAS la sortie WASAPI. Démontre uniquement la chaîne :
  tone → frames → FFT → bandes → énergie → lissage → transitoire.
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from datetime import datetime, timezone


def generate_tone_frames(sr: int = 44100, seconds: float = 0.25, freq: float = 110.0):
    n = int(sr * seconds)
    for i in range(n):
        t = i / sr
        # Basse + harmonique pour énergie multi-bandes
        sample = 0.55 * math.sin(2 * math.pi * freq * t) + 0.25 * math.sin(2 * math.pi * freq * 2 * t)
        # Envelope pulse
        sample *= 0.4 + 0.6 * abs(math.sin(2 * math.pi * 2.2 * t))
        yield sample


def fft_bands(samples, n_bands: int = 8):
    # DFT naïve sur fenêtre (OK pour démo A0, pas pour prod)
    n = len(samples)
    if n < 32:
        return [0.0] * n_bands
    mags = []
    for k in range(1, n_bands + 1):
        re = 0.0
        im = 0.0
        for i, x in enumerate(samples):
            ang = 2 * math.pi * k * 8 * i / n
            re += x * math.cos(ang)
            im -= x * math.sin(ang)
        mags.append(math.sqrt(re * re + im * im) / n)
    peak = max(mags) or 1.0
    return [min(1.0, m / peak) for m in mags]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--json", default="")
    args = parser.parse_args()

    frames = list(generate_tone_frames())
    window = frames[-2048:] if len(frames) >= 2048 else frames
    bands = fft_bands(window)
    energy = sum(abs(x) for x in window) / max(1, len(window))
    energy_n = min(1.0, energy * 3.5)
    # Simple transient: delta vs previous energy proxy
    transient = min(1.0, abs(bands[0] - bands[1]) * 1.5)

    payload = {
        "ok": True,
        "source": "test_tone",
        "ts": datetime.now(timezone.utc).isoformat(),
        "python": sys.version.split()[0],
        "bands": [round(b, 4) for b in bands],
        "energy": round(energy_n, 4),
        "transient": round(transient, 4),
        "note": "Signal de test synthétique — PAS une capture WASAPI.",
    }
    print(json.dumps(payload, indent=2))
    if args.json:
        with open(args.json, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)


if __name__ == "__main__":
    main()
