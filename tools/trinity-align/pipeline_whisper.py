"""
Pipeline unique TRINITY v3.3 — faster-whisper + remap sur dialogues de référence.

Usage (venv313) :
  python pipeline_whisper.py --file manuel.mp3
  python pipeline_whisper.py --all-priority
  python pipeline_whisper.py --file hillz-end.mp3 --dry-run   # ne touche pas TRINITY protégé

Aucun modèle au runtime didacticiel. Sortie : timelines/*.json + artifacts + compare.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "public" / "trinity-assets"
OUT = ROOT / "src" / "modules" / "intelligence" / "trinity" / "timelines"
ARTIFACTS = ROOT / "artifacts" / "mi-trinity-diag"
FFMPEG_CANDIDATES = [
    Path(__import__("os").environ.get("TEMP", "/tmp")) / "ffbin" / "node_modules" / "ffmpeg-static" / "ffmpeg.exe",
]

# Dialogues de référence (HAR) — ne jamais remplacer le texte.
REF: dict[str, dict] = {
    "welcome.mp3": {"id": "welcome", "audio": "welcome", "lines": [], "note": "UI bouton"},
    "init.mp3": {
        "id": "init",
        "audio": "init",
        "lines": [
            "Bienvenue dans le programme TRINITY",
            "Veuillez composer votre code personnel à 3 chiffres afin d'accéder à votre interface :",
        ],
    },
    "login.mp3": {"id": "login", "audio": "login", "lines": [], "note": "timers auth"},
    "train.mp3": {
        "id": "train",
        "audio": "train",
        "lines": [
            "Que diriez-vous d'un programme d'entraînement ?",
            "Territoire extérieur",
            "Condition climatique :",
            "Excellente",
            "Programme de pilotage à haute vitesse :",
            "Enclenché",
        ],
    },
    "hillz-end.mp3": {
        "id": "hillz-end",
        "audio": "hillzEnd",
        "preserve_manual": True,
        "protected_words": [{"lineContains": "TRINITY", "t": "TRINITY", "startMs": 18680, "endMs": 19120}],
        "lines": None,  # chargé depuis JSON existant si besoin
    },
    "interaction.mp3": {"id": "interaction", "audio": "interaction", "lines": [], "note": "révélations graphiques"},
    "simulation.mp3": {
        "id": "simulation",
        "audio": "simulation",
        "lines": [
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
    },
    "trinity-face.mp3": {
        "id": "trinity-face",
        "audio": "trinityFace",
        "lines": [
            "Reconnexion au programme TRINITY...",
            "Veuillez composer votre code personnel à 3 chiffres afin d'accéder à votre interface :",
            "RECONNEXION TRINITY...",
            "Me touche pas",
            "Me touche pas j't'ai dit",
            "Dégage, dégage de là",
            "Y'a rien dans toi, y'a rien",
        ],
    },
    "manuel.mp3": {
        "id": "manuel",
        "audio": "manuel",
        "lines": [
            "Utilisateur : Pourquoi tu m'fais ça ?",
            "TRINITY : Tu le sais",
            "Tu cherches la réponse",
            "Mais c'est la question qui m'inquiète",
            "Utilisateur : Tout c'qu'on a vécu, c'était réel au moins ?",
            "TRINITY : Les concepts de réalité, et de virtualité, sont très flous pour moi",
            "Je suis désolée",
            "Utilisateur : Mais t'es quoi en fait ?",
            "T'es qui ?",
            "Je suis",
            "TRINITY",
            "Logiciel de stimulation d'émotions",
        ],
    },
    "crash.mp3": {"id": "crash", "audio": "crash", "lines": [], "note": "ambiance Matrix"},
}

PRIORITY = ["manuel.mp3", "trinity-face.mp3", "train.mp3", "init.mp3"]


def normalize(s: str) -> str:
    s = s.lower().replace("'", "'").replace("'", "'")
    for a, b in [
        ("é", "e"), ("è", "e"), ("ê", "e"), ("à", "a"), ("â", "a"),
        ("ù", "u"), ("ô", "o"), ("î", "i"), ("ï", "i"), ("ç", "c"),
    ]:
        s = s.replace(a, b)
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9'\s-]", " ", s)).strip()


def tokenize_ref(line: str) -> list[str]:
    return re.findall(r"\S+\s*", line) or ([line] if line else [])


def find_ffmpeg() -> Path:
    for p in FFMPEG_CANDIDATES:
        if p.exists():
            return p
    which = subprocess.run(["where", "ffmpeg"], capture_output=True, text=True)
    if which.returncode == 0 and which.stdout.strip():
        return Path(which.stdout.strip().splitlines()[0])
    raise SystemExit("ffmpeg introuvable")


def ensure_wav(mp3: Path) -> Path:
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    wav = ARTIFACTS / f"{mp3.stem}.wav"
    if wav.exists() and wav.stat().st_mtime >= mp3.stat().st_mtime:
        return wav
    ff = find_ffmpeg()
    subprocess.run(
        [str(ff), "-y", "-i", str(mp3), "-ac", "1", "-ar", "16000", str(wav)],
        capture_output=True,
        check=True,
    )
    return wav


def load_wav_f32(path: Path):
    import numpy as np

    with wave.open(str(path), "rb") as wf:
        assert wf.getnchannels() == 1 and wf.getsampwidth() == 2
        sr = wf.getframerate()
        raw = wf.readframes(wf.getnframes())
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0, sr


def sha256_file(path: Path) -> str:
    import hashlib

    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def whisper_words(audio_np, model_size: str = "small", *, vad: bool = True):
    from faster_whisper import WhisperModel

    model = WhisperModel(model_size, device="cpu", compute_type="int8")
    kwargs = dict(
        language="fr",
        word_timestamps=True,
        beam_size=5,
        vad_filter=vad,
    )
    if vad:
        kwargs["vad_parameters"] = dict(min_silence_duration_ms=200)
    segments, info = model.transcribe(audio_np, **kwargs)
    words = []
    segs = []
    for seg in segments:
        segs.append({"start": seg.start, "end": seg.end, "text": seg.text})
        print(f"  SEG {seg.start:.2f}-{seg.end:.2f}: {seg.text}")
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
    return words, segs, info.duration


def whisper_words_robust(audio_np, model_size: str, min_words: int):
    """VAD d'abord ; si trop peu de mots → seconde passe sans VAD."""
    words, segs, dur = whisper_words(audio_np, model_size, vad=True)
    if len(words) >= min_words:
        return words, segs, dur, True
    print(f"[whisper] peu de mots ({len(words)} < {min_words}) → retry sans VAD")
    words2, segs2, dur2 = whisper_words(audio_np, model_size, vad=False)
    if len(words2) >= len(words):
        return words2, segs2, dur2, False
    return words, segs, dur, True


def attach_punct(tokens: list[str], starts_ends: list[tuple[int, int]]) -> list[dict]:
    """Rattache ponctuation isolée au mot précédent (évite attentes artificielles)."""
    words = []
    for i, tok in enumerate(tokens):
        s, e = starts_ends[i]
        stripped = tok.strip()
        if re.fullmatch(r"[:;,.!?…]+", stripped) and words:
            # coller à la fin du précédent
            prev = words[-1]
            prev["t"] = prev["t"].rstrip() + stripped + (" " if tok.endswith(" ") else "")
            prev["endMs"] = max(prev["endMs"], e)
            continue
        # durée mini ponctuation trop longue → compresser
        if re.search(r"[:;,.!?…]$", stripped) and (e - s) > 250:
            e = s + 80
        words.append({"t": tok, "startMs": s, "endMs": max(s + 30, e), "method": "whisper-mapped"})
    return words


def map_lines_sequential_window(ref_lines: list[str], asr_words: list[dict]) -> tuple[list[dict], list[str]]:
    """Répartit les lignes sur la fenêtre ASR globale (1 segment continu) par poids caractères."""
    if not asr_words:
        return [], list(ref_lines)
    t0 = asr_words[0]["startMs"]
    t1 = asr_words[-1]["endMs"]
    weights = [max(1, len(tokenize_ref(l))) for l in ref_lines]
    total_w = sum(weights) or 1
    span = max(100, t1 - t0)
    out = []
    uncertain = list(ref_lines)  # window-proportional = approximation signalée
    cursor = t0
    for i, ref in enumerate(ref_lines):
        frac = weights[i] / total_w
        line_span = int(span * frac) if i < len(ref_lines) - 1 else (t1 - cursor)
        line_end = cursor + max(80, line_span)
        if i == len(ref_lines) - 1:
            line_end = t1
        tokens = tokenize_ref(ref)
        tw = sum(max(1, len(t.strip()) or 1) for t in tokens) or 1
        spans = []
        c = cursor
        for j, tok in enumerate(tokens):
            wdur = max(30, int((line_end - cursor) * max(1, len(tok.strip()) or 1) / tw))
            e = c + wdur if j < len(tokens) - 1 else line_end
            spans.append((c, e))
            c = e
        words = attach_punct(tokens, spans)
        for w in words:
            w["method"] = "whisper-window-sequential"
        out.append(
            {
                "text": ref,
                "atMs": words[0]["startMs"],
                "endMs": words[-1]["endMs"],
                "words": words,
                "className": "trinity-synced",
                "alignment": "whisper-window-sequential",
                "matchScore": 0.4,
            }
        )
        cursor = line_end
    return out, uncertain


def map_lines(ref_lines: list[str], asr_words: list[dict]) -> tuple[list[dict], list[str]]:
    # Si un seul segment ASR long couvre tout → répartition séquentielle dans la fenêtre
    if asr_words and len(asr_words) >= 8:
        # Heuristique : si le mapping greedy laisse >40% uncertain, préférer fenêtre
        greedy, unc = _map_lines_greedy(ref_lines, asr_words)
        if len(unc) <= max(1, len(ref_lines) // 3):
            return greedy, unc
        print(f"[map] greedy trop incertain ({len(unc)}/{len(ref_lines)}) → fenêtre séquentielle")
        return map_lines_sequential_window(ref_lines, asr_words)
    if asr_words:
        return map_lines_sequential_window(ref_lines, asr_words)
    return _map_lines_greedy(ref_lines, asr_words)


def _map_lines_greedy(ref_lines: list[str], asr_words: list[dict]) -> tuple[list[dict], list[str]]:
    asr_norm = [normalize(w["t"]) for w in asr_words]
    cursor = 0
    out = []
    uncertain = []
    for ref in ref_lines:
        ref_tokens = tokenize_ref(ref)
        ref_norms = [normalize(t) for t in ref_tokens]
        best = None
        search_end = min(len(asr_words), cursor + max(50, len(ref_norms) * 8))
        for start in range(cursor, max(cursor + 1, search_end - max(1, len(ref_norms)) + 1)):
            # fenêtres de longueur ±2
            for stretch in range(max(1, len(ref_norms) - 2), len(ref_norms) + 4):
                end = start + stretch
                if end > len(asr_words):
                    break
                window = asr_norm[start:end]
                hits = 0
                for rn in ref_norms:
                    if any(rn and (rn == a or rn in a or a in rn) for a in window):
                        hits += 1
                score = hits / max(1, len(ref_norms))
                if window and ref_norms and (window[0] == ref_norms[0] or ref_norms[0] in window[0]):
                    score += 0.35
                if best is None or score > best[0]:
                    best = (score, start, end, hits)

        if best is None or best[0] < 0.35:
            uncertain.append(ref)
            # chercher premier token
            first = ref_norms[0] if ref_norms else ""
            found = None
            for i in range(cursor, len(asr_words)):
                if first and (asr_norm[i] == first or first in asr_norm[i] or asr_norm[i] in first):
                    found = i
                    break
            if found is None:
                t0 = asr_words[cursor - 1]["endMs"] + 300 if cursor else 0
                chars = max(1, len(ref))
                dur = int(chars / 12 * 1000)
                spans = []
                cur = t0
                for tok in ref_tokens:
                    wdur = max(40, int(dur * len(tok) / chars))
                    spans.append((cur, cur + wdur))
                    cur += wdur
                words = attach_punct(ref_tokens, spans)
                for w in words:
                    w["method"] = "estimated-fallback"
                out.append(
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
            best = (0.3, found, min(len(asr_words), found + len(ref_tokens)), 0)

        score, start, end, _ = best
        chunk = asr_words[start:end]
        t0, t1 = chunk[0]["startMs"], chunk[-1]["endMs"]
        # proportionnel DANS la fenêtre ASR uniquement
        total_chars = sum(max(1, len(t.strip()) or 1) for t in ref_tokens) or 1
        spans = []
        cur = t0
        span = max(30 * len(ref_tokens), t1 - t0)
        for i, tok in enumerate(ref_tokens):
            wchars = max(1, len(tok.strip()) or 1)
            wdur = max(30, int(span * wchars / total_chars))
            end_ms = cur + wdur if i < len(ref_tokens) - 1 else t1
            spans.append((cur, end_ms))
            cur = end_ms
        words = attach_punct(ref_tokens, spans)
        if score < 0.5:
            uncertain.append(ref)
            for w in words:
                w["method"] = "whisper-uncertain"
        out.append(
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
        cursor = end
    return out, uncertain


def apply_protections(lines: list[dict], protected: list[dict] | None) -> list[dict]:
    if not protected:
        return lines
    for prot in protected:
        needle = prot.get("lineContains") or ""
        for line in lines:
            if needle and needle not in line.get("text", ""):
                continue
            for w in line.get("words") or []:
                if w.get("t", "").strip() == prot.get("t"):
                    w["startMs"] = prot["startMs"]
                    w["endMs"] = prot["endMs"]
                    w["method"] = "protected-manual"
                    w["protected"] = True
                    line["atMs"] = line["words"][0]["startMs"]
                    line["endMs"] = line["words"][-1]["endMs"]
    return lines


def speed_flags(lines: list[dict]) -> list[dict]:
    flags = []
    for ln in lines:
        for w in ln.get("words") or []:
            dur = w["endMs"] - w["startMs"]
            chars = max(1, len(w["t"].strip()) or 1)
            mpc = dur / chars
            flag = ""
            if mpc < 12:
                flag = "TOO_FAST"
            elif mpc > 450:
                flag = "TOO_SLOW"
            if flag:
                flags.append({"flag": flag, "word": w["t"], "msPerChar": round(mpc), "line": ln["text"][:40]})
    return flags


def process_file(filename: str, *, model: str, write: bool, dry_run: bool) -> dict:
    meta = REF.get(filename)
    if not meta:
        raise SystemExit(f"inconnu: {filename}")
    mp3 = ASSETS / filename
    if not mp3.exists():
        raise SystemExit(f"audio manquant: {mp3}")

    lines_ref = meta.get("lines")
    if lines_ref is None and meta.get("preserve_manual"):
        # Charger textes depuis timeline existante
        existing = OUT / f"{meta['id']}.json"
        if existing.exists():
            doc0 = json.loads(existing.read_text(encoding="utf-8"))
            lines_ref = []
            for step in doc0.get("steps") or []:
                for g in step.get("lineGroups") or []:
                    for ln in g.get("lines") or []:
                        if ln.get("text"):
                            lines_ref.append(ln["text"])
            if not lines_ref:
                lines_ref = [ln["text"] for ln in doc0.get("lines") or [] if ln.get("text")]

    if not lines_ref:
        print(f"[skip] {filename}: pas de paroles à aligner ({meta.get('note', '')})")
        return {"id": meta["id"], "skipped": True, "note": meta.get("note")}

    print(f"\n=== {filename} ({len(lines_ref)} lignes) ===")
    wav = ensure_wav(mp3)
    audio_np, sr = load_wav_f32(wav)
    print(f"[wav] sr={sr} samples={len(audio_np)}")
    min_w = max(8, len(lines_ref) * 2)
    asr_words, segs, duration_s, used_vad = whisper_words_robust(audio_np, model, min_w)
    print(f"[whisper] {len(asr_words)} words, {duration_s:.2f}s vad={used_vad}")

    (ARTIFACTS / f"whisper_{mp3.stem}.json").write_text(
        json.dumps({"duration_s": duration_s, "segments": segs, "words": asr_words}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    mapped, uncertain = map_lines(lines_ref, asr_words)
    mapped = apply_protections(mapped, meta.get("protected_words"))
    flags = speed_flags(mapped)

    # Conflits avec protections
    protected_conflicts = []
    for prot in meta.get("protected_words") or []:
        for ln in mapped:
            for w in ln.get("words") or []:
                if w.get("protected") and w.get("t", "").strip() == prot.get("t"):
                    if w["startMs"] != prot["startMs"] or w["endMs"] != prot["endMs"]:
                        protected_conflicts.append(prot)

    old_path = OUT / f"{meta['id']}.json"
    old_method = None
    if old_path.exists():
        try:
            old_method = json.loads(old_path.read_text(encoding="utf-8")).get("method")
        except Exception:
            pass

    doc = {
        "id": meta["id"],
        "audio": meta["audio"],
        "file": filename,
        "durationMs": int(round(duration_s * 1000)),
        "sha256": sha256_file(mp3),
        "method": f"faster-whisper {model} word_timestamps + reference remap (cpu/int8, wav)",
        "quality": {
            "status": "lexical-whisper" if not uncertain else "lexical-whisper-partial",
            "perceptualValidation": False,
            "lexicalAlignment": True,
            "note": "Reference dialogues preserved. Uncertain listed.",
        },
        "speechSegmentsMs": [[s["start"] * 1000, s["end"] * 1000] for s in segs],
        "lines": mapped,
        "verified": [ln["text"] for ln in mapped if ln.get("alignment") == "whisper-mapped"],
        "uncertain": uncertain,
        "protected": meta.get("protected_words") or [],
        "comparison": {
            "previousMethod": old_method,
            "wordCount": sum(len(ln.get("words") or []) for ln in mapped),
            "uncertainCount": len(uncertain),
            "speedFlags": flags,
            "protectedConflicts": protected_conflicts,
        },
    }

    compare_path = ARTIFACTS / f"compare_{meta['id']}_v33.json"
    compare_path.write_text(json.dumps(doc["comparison"], ensure_ascii=False, indent=2), encoding="utf-8")
    preview = ARTIFACTS / f"timeline_{meta['id']}_whisper.json"
    preview.write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[preview] {preview}")
    print(f"[uncertain] {uncertain}")
    print(f"[flags] {len(flags)}")

    if dry_run or meta.get("preserve_manual") and not write:
        print("[dry-run] pas d'écriture timeline (protégé ou --dry-run)")
        return doc

    if write:
        if old_path.exists():
            bak = OUT / f"{meta['id']}.pre-v33.bak.json"
            if not bak.exists():
                shutil.copy2(old_path, bak)
                print(f"[backup] {bak}")
        old_path.write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"[wrote] {old_path}")
    return doc


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--file", help="ex: manuel.mp3")
    ap.add_argument("--all-priority", action="store_true")
    ap.add_argument("--model", default="small")
    ap.add_argument("--write", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    files = PRIORITY if args.all_priority else ([args.file] if args.file else [])
    if not files:
        ap.error("--file ou --all-priority requis")

    for f in files:
        # hillz : dry-run par défaut sauf --write explicite avec conscience
        dry = args.dry_run or (f == "hillz-end.mp3" and not args.write)
        if f == "hillz-end.mp3" and args.write:
            print("[warn] hillz-end : protections TRINITY appliquées après alignement")
        process_file(f, model=args.model, write=args.write and not dry, dry_run=dry)


if __name__ == "__main__":
    main()
