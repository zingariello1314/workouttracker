"""Transcribe simulation.wav then map onto reference lines; write timeline."""
from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

# Reuse helpers from align_whisper
sys.path.insert(0, str(Path(__file__).resolve().parent))
from align_whisper import (  # noqa: E402
    REF_LINES,
    map_reference_to_asr,
    sha256_file,
    speech_segments_from_words,
)

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "public" / "trinity-assets"
OUT = ROOT / "src" / "modules" / "intelligence" / "trinity" / "timelines"
ARTIFACTS = ROOT / "artifacts" / "mi-trinity-diag"
WAV = ARTIFACTS / "simulation.wav"
MP3 = ASSETS / "simulation.mp3"


def load_wav_f32(path: Path):
    """Charge un WAV mono 16-bit → float32 (évite le bug PyAV 19 / metadata_errors)."""
    import wave
    import numpy as np

    with wave.open(str(path), "rb") as wf:
        assert wf.getnchannels() == 1, "attendu mono"
        assert wf.getsampwidth() == 2, "attendu 16-bit"
        sr = wf.getframerate()
        raw = wf.readframes(wf.getnframes())
    audio = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    return audio, sr


def main():
    from faster_whisper import WhisperModel

    if not WAV.exists():
        print("missing wav", WAV)
        sys.exit(1)

    audio_np, sr = load_wav_f32(WAV)
    print(f"[whisper] wav loaded sr={sr} samples={len(audio_np)}")

    print("[whisper] loading small/cpu/int8…")
    model = WhisperModel("small", device="cpu", compute_type="int8")
    print("[whisper] transcribing…")
    segments, info = model.transcribe(
        audio_np,
        language="fr",
        word_timestamps=True,
        vad_filter=True,
        vad_parameters=dict(min_silence_duration_ms=250),
        beam_size=5,
    )
    words = []
    seg_list = []
    for seg in segments:
        print(f"SEG {seg.start:.2f}-{seg.end:.2f}: {seg.text}")
        seg_list.append({"start": seg.start, "end": seg.end, "text": seg.text})
        if seg.words:
            for w in seg.words:
                words.append(
                    {
                        "t": w.word,
                        "startMs": int(round(w.start * 1000)),
                        "endMs": int(round(w.end * 1000)),
                        "prob": float(getattr(w, "probability", 0) or 0),
                    }
                )

    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    raw = {"duration_s": info.duration, "segments": seg_list, "words": words}
    (ARTIFACTS / "whisper_simulation.json").write_text(
        json.dumps(raw, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"[whisper] {len(words)} words, {info.duration:.2f}s")

    for w in words:
        print(f"  {w['startMs']:5d}-{w['endMs']:5d} {w['t']!r}")

    ref = REF_LINES["simulation.mp3"]
    lines, uncertain = map_reference_to_asr(ref, words)
    duration_ms = int(round(info.duration * 1000))

    doc = {
        "id": "simulation",
        "audio": "simulation",
        "file": "simulation.mp3",
        "durationMs": duration_ms,
        "sha256": sha256_file(MP3),
        "method": "faster-whisper small word_timestamps + reference mapping (cpu/int8, wav decode)",
        "quality": {
            "status": "lexical-whisper" if not uncertain else "lexical-whisper-partial",
            "perceptualValidation": False,
            "lexicalAlignment": True,
            "note": "ASR mapped onto authorized reference lines. Uncertain listed.",
        },
        "speechSegmentsMs": speech_segments_from_words(words),
        "lines": lines,
        "verified": [ln["text"] for ln in lines if ln.get("alignment") == "whisper-mapped"],
        "uncertain": uncertain,
    }

    preview = ARTIFACTS / "timeline_simulation_whisper.json"
    preview.write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[whisper] preview → {preview}")
    print(f"[whisper] uncertain: {uncertain}")

    print("\n=== speed flags ===")
    for ln in lines:
        for w in ln["words"]:
            dur = w["endMs"] - w["startMs"]
            chars = max(1, len(w["t"].strip()) or 1)
            mpc = dur / chars
            flag = ""
            if mpc < 15:
                flag = "TOO_FAST"
            elif mpc > 400:
                flag = "TOO_SLOW"
            elif dur > 3000 and chars < 8:
                flag = "STRETCHED"
            if flag:
                print(
                    f"  {flag} {mpc:.0f}ms/ch  {w['startMs']}-{w['endMs']}  {w['t']!r}  << {ln['text'][:40]}"
                )

    dest = OUT / "simulation.json"
    bak = OUT / "simulation.v31-energy.bak.json"
    if dest.exists() and not bak.exists():
        shutil.copy2(dest, bak)
        print(f"[whisper] backup → {bak}")
    elif dest.exists():
        bak2 = OUT / "simulation.pre-whisper.bak.json"
        shutil.copy2(dest, bak2)
        print(f"[whisper] backup → {bak2}")
    dest.write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[whisper] wrote → {dest}")


if __name__ == "__main__":
    main()
