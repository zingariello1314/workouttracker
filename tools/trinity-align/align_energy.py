"""
Alignement énergétique → timelines JSON (dev only).

Méthode: RMS → segments parlants → répartition pondérée des tokens
dans chaque segment. Ce n'est PAS un alignement lexical (WhisperX/MFA).
Statut produit: acoustic-annotation + proportional-within-speech.

Usage:
  python align_energy.py --all
  python align_energy.py --file hillz-end.mp3
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import struct
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "public" / "trinity-assets"
OUT = ROOT / "src" / "modules" / "intelligence" / "trinity" / "timelines"
FFMPEG = Path(os.environ.get("TEMP", "/tmp")) / "ffbin" / "node_modules" / "ffmpeg-static" / "ffmpeg.exe"

# Transcriptions autorisées (HAR / sequences.js) — ne pas inventer.
TRANSCRIPTS = {
    "welcome.mp3": {
        "id": "welcome",
        "audio": "welcome",
        "lines": [],  # UI bouton — pas de parole textée progressive
        "note": "Accueil : pas de typewriter vocal synchronisé",
    },
    "init.mp3": {
        "id": "init",
        "audio": "init",
        "lines": [
            "Bienvenue dans le programme TRINITY",
            "Veuillez composer votre code personnel à 3 chiffres afin d'accéder à votre interface :",
        ],
    },
    "login.mp3": {
        "id": "login",
        "audio": "login",
        "lines": [],  # phases Auth timer — pas de typewriter multi-mots
        "note": "Authentification : timers UI, pas de dialogue texté",
    },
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
        "note": "Timeline manuelle existante — refine TRINITY only if --force",
    },
    "interaction.mp3": {
        "id": "interaction",
        "audio": "interaction",
        "lines": [],
        "note": "Révélations graphiques (body/emotions) — pas de dialogue texté",
    },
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
    "crash.mp3": {
        "id": "crash",
        "audio": "crash",
        "lines": [],
        "note": "Crash Matrix : audio d'ambiance + canvas, pas de dialogue texté",
    },
}


def find_ffmpeg() -> Path:
    if FFMPEG.exists():
        return FFMPEG
    which = subprocess.run(["where", "ffmpeg"], capture_output=True, text=True)
    if which.returncode == 0 and which.stdout.strip():
        return Path(which.stdout.strip().splitlines()[0])
    raise SystemExit("ffmpeg introuvable")


def decode_pcm(mp3: Path, sr: int = 16000) -> list[float]:
    ff = find_ffmpeg()
    raw = Path(os.environ["TEMP"]) / f"trinity_{mp3.stem}.raw"
    subprocess.run(
        [str(ff), "-y", "-i", str(mp3), "-ac", "1", "-ar", str(sr), "-f", "f32le", str(raw)],
        capture_output=True,
        check=True,
    )
    data = raw.read_bytes()
    n = len(data) // 4
    return list(struct.unpack(f"<{n}f", data)), sr


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 16), b""):
            h.update(chunk)
    return h.hexdigest()


def speech_segments(samples: list[float], sr: int, thr: float = 0.08):
    win = int(0.025 * sr)
    hop = int(0.010 * sr)
    rms = []
    for i in range(0, len(samples) - win, hop):
        chunk = samples[i : i + win]
        e = math.sqrt(sum(x * x for x in chunk) / win)
        rms.append(e)
    mx = max(rms) or 1
    norm = [e / mx for e in rms]
    segs = []
    speech = False
    start = None
    for i, v in enumerate(norm):
        t = i * hop / sr * 1000
        if not speech and v >= thr:
            speech = True
            start = t
        elif speech and v < thr:
            ok = all(norm[j] < thr for j in range(i, min(i + 8, len(norm))))
            if ok:
                speech = False
                segs.append((start, t))
                start = None
    if speech and start is not None:
        segs.append((start, len(norm) * hop / sr * 1000))
    merged = []
    for s, e in segs:
        if merged and s - merged[-1][1] < 200:
            merged[-1] = (merged[-1][0], e)
        else:
            merged.append((s, e))
    return [(s, e) for s, e in merged if e - s > 180], norm, hop


def tokenize(text: str) -> list[str]:
    import re

    return re.findall(r"\S+\s*|\s+", text) or [text]


def token_weight(tok: str) -> float:
    import re

    if re.match(r"^\s+$", tok):
        return 0.12
    if re.match(r"^[.,;:!?…—–-]+$", tok.strip()):
        return 0.3
    letters = len(re.sub(r"[^\w']", "", tok, flags=re.UNICODE)) or len(tok)
    return max(0.4, letters * 0.55)


def distribute(text: str, start: float, end: float) -> list[dict]:
    tokens = tokenize(text)
    if not tokens:
        return []
    span = max(80.0, end - start)
    weights = [token_weight(t) for t in tokens]
    total = sum(weights) or 1
    cursor = start
    out = []
    for i, t in enumerate(tokens):
        dur = max(30.0, (weights[i] / total) * span)
        s = round(cursor)
        e = round(end if i == len(tokens) - 1 else cursor + dur)
        cursor = e
        out.append({"t": t, "startMs": s, "endMs": e})
    return out


def assign_lines_to_segments(lines: list[str], segs: list[tuple[float, float]]):
    """Mappe N lignes sur M segments parlants (fusion / split si besoin)."""
    if not lines:
        return []
    if not segs:
        # fallback : tout sur 0..durée inconnue
        return []

    # Si autant de segments que de lignes → 1:1
    if len(segs) == len(lines):
        return list(zip(lines, segs))

    # Sinon : découper la durée totale parlée proportionnellement au poids texte
    total_speech = sum(e - s for s, e in segs)
    weights = [max(1, len(tokenize(l))) for l in lines]
    tw = sum(weights)
    # aplatir les segments en une timeline continue
    flat_start = segs[0][0]
    # reconstruire bornes cumulées sur l'enveloppe parlante
    result = []
    cursor = 0.0
    speech_cursor = 0.0

    def map_speech_offset(ms_into_speech: float) -> float:
        rem = ms_into_speech
        for s, e in segs:
            dur = e - s
            if rem <= dur:
                return s + rem
            rem -= dur
        return segs[-1][1]

    for i, line in enumerate(lines):
        share = (weights[i] / tw) * total_speech
        a = map_speech_offset(speech_cursor)
        b = map_speech_offset(speech_cursor + share)
        speech_cursor += share
        if b <= a:
            b = a + 80
        result.append((line, (a, b)))
    return result


def build_timeline(mp3_name: str, force: bool = False) -> dict | None:
    meta = TRANSCRIPTS.get(mp3_name)
    if not meta:
        return None
    path = ASSETS / mp3_name
    if not path.exists():
        print("missing", path)
        return None

    if meta.get("preserve_manual") and not force:
        existing = OUT / f"{meta['id']}.json"
        if existing.exists():
            print(f"skip {mp3_name} (manual timeline preserved)")
            return None

    samples, sr = decode_pcm(path)
    duration_ms = int(len(samples) / sr * 1000)
    segs, _, _ = speech_segments(samples, sr)
    digest = sha256_file(path)

    lines_meta = meta.get("lines") or []
    mapped = assign_lines_to_segments(lines_meta, segs)

    out_lines = []
    for text, (a, b) in mapped:
        words = distribute(text, a, b)
        out_lines.append(
            {
                "text": text,
                "atMs": round(a),
                "endMs": round(b),
                "words": words,
                "className": "trinity-synced",
            }
        )

    doc = {
        "id": meta["id"],
        "audio": meta["audio"],
        "file": mp3_name,
        "durationMs": duration_ms,
        "sha256": digest,
        "method": "energy-segmentation + proportional tokens within speech (NOT lexical ASR)",
        "quality": {
            "status": "acoustic-annotation",
            "perceptualValidation": False,
            "lexicalAlignment": False,
            "note": meta.get("note", ""),
        },
        "speechSegmentsMs": [[round(s), round(e)] for s, e in segs],
        "lines": out_lines,
        "verified": [],
        "uncertain": [l["text"] for l in out_lines],
    }
    return doc


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--file")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)

    files = list(TRANSCRIPTS.keys()) if args.all else ([args.file] if args.file else [])
    if not files:
        ap.error("préciser --all ou --file")

    for name in files:
        doc = build_timeline(name, force=args.force)
        if not doc:
            continue
        out = OUT / f"{doc['id']}.json"
        out.write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"wrote {out} ({len(doc['lines'])} lines, {doc['durationMs']} ms)")


if __name__ == "__main__":
    main()
