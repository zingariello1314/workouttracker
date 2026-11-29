"""Construit trinity-face.json — alignement whisper prompté (post-code + apparition)."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "src" / "modules" / "intelligence" / "trinity" / "timelines"
ARTIFACTS = ROOT / "artifacts" / "mi-trinity-diag"
MP3_SHA = "447ebf18d671fef5699dbc1a404e63543d6a7dbbc97d05265dac1de8fde84870"


def W(t, start, end, method="whisper-prompted", **extra):
    return {"t": t, "startMs": int(start), "endMs": int(end), "method": method, **extra}


def line(text, words, alignment="whisper-prompted", **extra):
    return {
        "text": text,
        "atMs": words[0]["startMs"],
        "endMs": words[-1]["endMs"],
        "words": words,
        "className": "trinity-synced",
        "alignment": alignment,
        **extra,
    }


def prop(tokens, t0, t1, method="energy-proportional"):
    chars = [max(1, len(tok.strip()) or 1) for tok in tokens]
    total = sum(chars)
    span = max(40 * len(tokens), t1 - t0)
    out = []
    cur = t0
    for i, tok in enumerate(tokens):
        end = t1 if i == len(tokens) - 1 else cur + max(40, int(span * chars[i] / total))
        out.append(W(tok, cur, end, method))
        cur = end
    return out


def main():
    # Intro : whisper voit « Reconnexion TRINITY » 0–3080 ; « Veuillez… » peu fiable ASR
    # → Reconnexion sur 0–3080 ; Veuillez sur énergie 8350–9980 (juste avant Me touche).
    lines = [
        line(
            "Reconnexion au programme TRINITY...",
            [
                W("Reconnexion ", 0, 1800),
                W("au ", 1800, 2050),
                W("programme ", 2050, 2600),
                W("TRINITY...", 2600, 3080),
            ],
            alignment="whisper-prompted+manual-fill",
            uncertainNote="ASR: Reconnexion/TRINITY — « au programme » intercalé dans la fenêtre.",
        ),
        line(
            "Veuillez composer votre code personnel à 3 chiffres afin d'accéder à votre interface :",
            prop(
                [
                    "Veuillez ",
                    "composer ",
                    "votre ",
                    "code ",
                    "personnel ",
                    "à ",
                    "3 ",
                    "chiffres ",
                    "afin ",
                    "d'accéder ",
                    "à ",
                    "votre ",
                    "interface :",
                ],
                8350,
                9980,
            ),
            alignment="energy-proportional",
            uncertainNote="ASR faible sur cette phrase — fenêtre énergie 8350–9980 avant « Me touche pas ».",
        ),
        # Après code : flash UI court (pas de parole claire dédiée) — timestamps relatifs
        # juste avant l'apparition pour SyncLab / preview, hors pause code.
        line(
            "RECONNEXION TRINITY...",
            [
                W("RECONNEXION ", 10000, 10360, method="ui-bridge"),
                W("TRINITY...", 10360, 10600, method="ui-bridge"),
            ],
            alignment="ui-bridge",
            uncertainNote="Pont UI post-code ; parole apparition commence ~10000 (Me touche).",
        ),
        # Apparition — whisper prompté fenêtre 10–17s / 15–23s
        line(
            "Me touche pas",
            [
                W("Me ", 10000, 10800, asr="Me/Ne"),
                W("touche ", 10800, 11040),
                W("pas", 11040, 11200),
            ],
        ),
        line(
            "Me touche pas j't'ai dit",
            [
                W("Me ", 11900, 12380),
                W("touche ", 12380, 12640),
                W("pas ", 12640, 12780),
                W("j't'ai ", 12780, 13060, asr="j't + 'ai"),
                W("dit", 13060, 13220),
            ],
        ),
        line(
            "Dégage, dégage de là",
            [
                W("Dégage, ", 15180, 15660),
                W("dégage ", 15820, 16300),
                W("de ", 16300, 16420),
                W("là", 16420, 16580, asr="moi/mot"),
            ],
            uncertainNote="ASR: « Dégage … moi/mot » — timestamps conservés, texte référence.",
        ),
        line(
            "Y'a rien dans toi, y'a rien",
            [
                W("Y'a ", 19840, 20800),
                W("rien ", 20800, 21040),
                W("dans ", 21040, 21260),
                W("toi, ", 21260, 21500),
                W("y'a ", 21580, 21720),
                W("rien", 21720, 21880),
            ],
        ),
    ]

    uncertain = [
        ln["text"]
        for ln in lines
        if ln.get("alignment")
        in ("energy-proportional", "ui-bridge", "whisper-prompted+manual-fill")
        or ln.get("uncertainNote")
    ]
    # Dégage a uncertainNote but whisper-prompted — keep in uncertain
    verified = [ln["text"] for ln in lines if ln["text"] not in uncertain]

    doc = {
        "id": "trinity-face",
        "audio": "trinityFace",
        "file": "trinity-face.mp3",
        "durationMs": 28444,
        "sha256": MP3_SHA,
        "method": "faster-whisper small + fenêtres promptées (apparition) / énergie (veuiller)",
        "quality": {
            "status": "lexical-whisper-partial",
            "perceptualValidation": False,
            "lexicalAlignment": True,
            "note": "Apparition Me touche/Dégage/Y'a rien = whisper prompté. Pause code avant 10000ms.",
        },
        "speechSegmentsMs": [
            [0, 3080],
            [8350, 11200],
            [11900, 13220],
            [15180, 16580],
            [19840, 21880],
        ],
        "codePauseBeforeMs": 10000,
        "lines": lines,
        "verified": verified,
        "uncertain": uncertain,
        "protected": [],
    }

    print("=== speed check ===")
    for ln in lines:
        for w in ln["words"]:
            dur = w["endMs"] - w["startMs"]
            chars = max(1, len(w["t"].strip()) or 1)
            mpc = dur / chars
            flag = "TOO_FAST" if mpc < 12 else ("TOO_SLOW" if mpc > 450 else "")
            if flag:
                print(f"  {flag} {mpc:.0f}ms/ch {w['startMs']}-{w['endMs']} {w['t']!r}")

    dest = OUT / "trinity-face.json"
    dest.write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")
    (ARTIFACTS / "timeline_trinity_face_v34.json").write_text(
        json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"wrote {dest}")
    print(f"verified={verified}")
    print(f"uncertain={uncertain}")


if __name__ == "__main__":
    main()
