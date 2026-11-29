"""
Alignement lexical via faster-whisper (dev only, venv .venv313).

Transcrit l'audio avec timestamps mot-à-mot, puis mappe les mots ASR
aux lignes de référence autorisées (pas de remplacement de dialogues).

Usage:
  .\\.venv313\\Scripts\\python.exe align_whisper.py --file simulation.mp3
  .\\.venv313\\Scripts\\python.exe align_whisper.py --file simulation.mp3 --model small --device cpu
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "public" / "trinity-assets"
OUT = ROOT / "src" / "modules" / "intelligence" / "trinity" / "timelines"
ARTIFACTS = ROOT / "artifacts" / "mi-trinity-diag"

# Transcriptions de référence — ne pas inventer / remplacer.
REF_LINES = {
    "simulation.mp3": [
        "Tous vos taux sont au minimum",
        "Que diriez-vous d'un nouveau programme d'entrainement ?",
        "Le mode hélicoptère :",
        "Ou bien la simulation ?",
        "Tir au sniper :",
        "Arrête de parler dans ma tête, tu m'fais péter les plombs là. T'sais quoi ?",
        "Déconnecte-moi",
        "D'accord.",
        "Choix confirmé",
    ],
}


def normalize(s: str) -> str:
    s = s.lower()
    s = s.replace("'", "'").replace("'", "'").replace("'", "'")
    s = s.replace("é", "e").replace("è", "e").replace("ê", "e").replace("ë", "e")
    s = s.replace("à", "a").replace("â", "a").replace("ä", "a")
    s = s.replace("ù", "u").replace("û", "u").replace("ü", "u")
    s = s.replace("ô", "o").replace("ö", "o")
    s = s.replace("î", "i").replace("ï", "i")
    s = s.replace("ç", "c")
    s = re.sub(r"[^a-z0-9'\s-]", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def tokenize_ref(line: str) -> list[str]:
    """Découpe une ligne de référence en tokens (espaces), ponctuation attachée."""
    # Garder la ponctuation avec le token précédent pour l'affichage Typewriter
    parts = re.findall(r"\S+\s*|\s+", line)
    tokens = []
    buf = ""
    for p in re.finditer(r"\S+\s*", line):
        tokens.append(p.group(0))
    if not tokens and line:
        tokens = [line]
    return tokens


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def transcribe(audio: Path, model_size: str, device: str, compute_type: str):
    from faster_whisper import WhisperModel

    print(f"[whisper] loading model={model_size} device={device} compute={compute_type}")
    model = WhisperModel(model_size, device=device, compute_type=compute_type)
    segments, info = model.transcribe(
        str(audio),
        language="fr",
        word_timestamps=True,
        vad_filter=True,
        vad_parameters=dict(min_silence_duration_ms=250),
        beam_size=5,
    )
    words = []
    seg_list = []
    for seg in segments:
        seg_list.append(
            {
                "start": seg.start,
                "end": seg.end,
                "text": seg.text,
            }
        )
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
    print(f"[whisper] duration≈{info.duration:.2f}s language={info.language} words={len(words)}")
    return words, seg_list, info.duration


def map_reference_to_asr(ref_lines: list[str], asr_words: list[dict]) -> tuple[list[dict], list[str]]:
    """
    Aligne chaque ligne de référence sur une fenêtre de mots ASR (greedy séquentiel).
    Retourne (lines_json, uncertain_texts).
    """
    asr_norm = [normalize(w["t"]) for w in asr_words]
    cursor = 0
    lines_out = []
    uncertain = []

    for ref in ref_lines:
        ref_tokens = tokenize_ref(ref)
        ref_norms = [normalize(t) for t in ref_tokens]
        # Cherche la meilleure fenêtre glissante à partir de cursor
        best = None
        search_end = min(len(asr_words), cursor + max(40, len(ref_norms) * 6))
        for start in range(cursor, max(cursor + 1, search_end - len(ref_norms) + 1)):
            end = start + len(ref_norms)
            if end > len(asr_words):
                break
            window = asr_norm[start:end]
            # score: tokens exacts / longueur
            hits = sum(1 for a, b in zip(window, ref_norms) if a and b and (a == b or a in b or b in a))
            # bonus si premier mot matche
            bonus = 0.5 if window and ref_norms and (window[0] == ref_norms[0] or ref_norms[0] in window[0]) else 0
            score = hits / max(1, len(ref_norms)) + bonus
            # durée raisonnable
            dur = asr_words[end - 1]["endMs"] - asr_words[start]["startMs"]
            cps = len(ref) / max(0.05, dur / 1000)
            if cps > 40:  # trop compressé
                score -= 0.3
            if best is None or score > best[0]:
                best = (score, start, end, hits)

        if best is None or best[0] < 0.35:
            # Fallback: chercher le premier token de la ligne
            first = ref_norms[0] if ref_norms else ""
            found = None
            for i in range(cursor, len(asr_words)):
                if first and (asr_norm[i] == first or first in asr_norm[i] or asr_norm[i] in first):
                    found = i
                    break
            if found is None:
                uncertain.append(ref)
                # Approximation signalée: place après cursor avec durée proportionnelle
                start_ms = asr_words[cursor - 1]["endMs"] + 200 if cursor > 0 else 0
                # ~12 char/s speaking rate estimate — MARKED
                chars = max(1, len(ref))
                dur = int(chars / 12 * 1000)
                words = []
                t0 = start_ms
                for tok in ref_tokens:
                    wdur = max(40, int(dur * len(tok) / chars))
                    words.append({"t": tok, "startMs": t0, "endMs": t0 + wdur, "method": "estimated-fallback"})
                    t0 += wdur
                lines_out.append(
                    {
                        "text": ref,
                        "atMs": words[0]["startMs"],
                        "endMs": words[-1]["endMs"],
                        "words": words,
                        "className": "trinity-synced",
                        "alignment": "estimated-fallback",
                    }
                )
                continue
            # Prendre len(ref_norms) mots à partir de found, ou jusqu'à pause
            start = found
            end = min(len(asr_words), start + len(ref_norms))
            best = (0.3, start, end, 0)
            uncertain.append(ref)

        score, start, end, hits = best
        chunk = asr_words[start:end]
        # Construire words avec TEXTE DE RÉFÉRENCE (pas ASR)
        words = []
        if len(chunk) == len(ref_tokens):
            for tok, aw in zip(ref_tokens, chunk):
                words.append(
                    {
                        "t": tok,
                        "startMs": aw["startMs"],
                        "endMs": max(aw["startMs"] + 30, aw["endMs"]),
                        "method": "whisper-word",
                        "asr": aw["t"].strip(),
                        "prob": aw.get("prob", 0),
                    }
                )
        else:
            # Redistribuer proportionnellement DANS la fenêtre ASR (pas hors silence)
            t0 = chunk[0]["startMs"]
            t1 = chunk[-1]["endMs"]
            total_chars = sum(max(1, len(t.strip())) for t in ref_tokens) or 1
            cursor_ms = t0
            span = max(30, t1 - t0)
            for i, tok in enumerate(ref_tokens):
                wchars = max(1, len(tok.strip()))
                wdur = max(30, int(span * wchars / total_chars))
                end_ms = cursor_ms + wdur if i < len(ref_tokens) - 1 else t1
                words.append(
                    {
                        "t": tok,
                        "startMs": cursor_ms,
                        "endMs": max(cursor_ms + 30, end_ms),
                        "method": "whisper-window-proportional",
                    }
                )
                cursor_ms = end_ms

        # Détecter silences entre mots > 400ms → ne pas étendre
        for i in range(len(words) - 1):
            gap = words[i + 1]["startMs"] - words[i]["endMs"]
            if gap > 400:
                # OK: silence between words is fine (typing pauses)
                pass

        lines_out.append(
            {
                "text": ref,
                "atMs": words[0]["startMs"],
                "endMs": words[-1]["endMs"],
                "words": words,
                "className": "trinity-synced",
                "alignment": "whisper-mapped" if score >= 0.5 else "whisper-uncertain",
                "matchScore": round(score, 3),
            }
        )
        if score < 0.5 and ref not in uncertain:
            uncertain.append(ref)
        cursor = end

    return lines_out, uncertain


def speech_segments_from_words(words: list[dict], gap_ms: int = 400) -> list[list[int]]:
    if not words:
        return []
    segs = []
    s = words[0]["startMs"]
    e = words[0]["endMs"]
    for w in words[1:]:
        if w["startMs"] - e > gap_ms:
            segs.append([s, e])
            s = w["startMs"]
        e = max(e, w["endMs"])
    segs.append([s, e])
    return segs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--file", required=True, help="ex: simulation.mp3")
    ap.add_argument("--model", default="small", help="tiny/base/small/medium")
    ap.add_argument("--device", default="cpu")
    ap.add_argument("--compute-type", default="int8")
    ap.add_argument("--write", action="store_true", help="Écrire timelines/*.json (avec backup)")
    args = ap.parse_args()

    audio = ASSETS / args.file
    if not audio.exists():
        print(f"missing audio: {audio}", file=sys.stderr)
        sys.exit(1)

    ref = REF_LINES.get(args.file)
    if ref is None:
        print(f"no reference lines for {args.file}", file=sys.stderr)
        sys.exit(1)

    asr_words, segments, duration_s = transcribe(
        audio, args.model, args.device, args.compute_type
    )

    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    raw_path = ARTIFACTS / f"whisper_{Path(args.file).stem}.json"
    raw_path.write_text(
        json.dumps({"segments": segments, "words": asr_words, "duration_s": duration_s}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"[whisper] raw → {raw_path}")

    lines, uncertain = map_reference_to_asr(ref, asr_words)
    duration_ms = int(round(duration_s * 1000))

    # Flatten words for speech segments
    flat = []
    for ln in lines:
        flat.extend(ln["words"])

    doc = {
        "id": Path(args.file).stem,
        "audio": Path(args.file).stem if Path(args.file).stem != "hillz-end" else "hillzEnd",
        "file": args.file,
        "durationMs": duration_ms,
        "sha256": sha256_file(audio),
        "method": f"faster-whisper {args.model} word_timestamps + reference mapping ({args.device}/{args.compute_type})",
        "quality": {
            "status": "lexical-whisper" if not uncertain else "lexical-whisper-partial",
            "perceptualValidation": False,
            "lexicalAlignment": True,
            "note": "Mapped ASR words onto authorized reference lines; uncertain listed below.",
        },
        "speechSegmentsMs": speech_segments_from_words(
            [{"startMs": w["startMs"], "endMs": w["endMs"]} for w in asr_words]
        ),
        "lines": lines,
        "verified": [ln["text"] for ln in lines if ln.get("alignment") == "whisper-mapped"],
        "uncertain": uncertain,
    }

    # Fix audio id for simulation
    if args.file == "simulation.mp3":
        doc["audio"] = "simulation"

    out_preview = ARTIFACTS / f"timeline_{Path(args.file).stem}_whisper.json"
    out_preview.write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[whisper] preview → {out_preview}")
    print(f"[whisper] uncertain ({len(uncertain)}): {uncertain}")

    # Diagnostic vitesses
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
                print(f"  {flag} {mpc:.0f}ms/ch  {w['startMs']}-{w['endMs']}  {w['t']!r}  << {ln['text'][:40]}")

    if args.write:
        dest = OUT / f"{Path(args.file).stem}.json"
        if dest.exists():
            bak = OUT / f"{Path(args.file).stem}.v31-energy.bak.json"
            if not bak.exists():
                shutil.copy2(dest, bak)
                print(f"[whisper] backup → {bak}")
            else:
                bak2 = OUT / f"{Path(args.file).stem}.pre-whisper.bak.json"
                shutil.copy2(dest, bak2)
                print(f"[whisper] backup → {bak2}")
        dest.write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"[whisper] wrote → {dest}")


if __name__ == "__main__":
    main()
