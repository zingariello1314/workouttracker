"""Construit simulation.json à la main à partir des timestamps Whisper (référence lexicale conservée)."""
from __future__ import annotations

import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "src" / "modules" / "intelligence" / "trinity" / "timelines"
ARTIFACTS = ROOT / "artifacts" / "mi-trinity-diag"
MP3_SHA = "6f05b5ad2e355a84a2e3eda3a0a83ad6a09962818cbec1d9e73329dd61655137"


def W(t, start, end, method="whisper-forced", **extra):
    return {"t": t, "startMs": start, "endMs": end, "method": method, **extra}


def line(text, words, alignment="whisper-forced", **extra):
    return {
        "text": text,
        "atMs": words[0]["startMs"],
        "endMs": words[-1]["endMs"],
        "words": words,
        "className": "trinity-synced",
        "alignment": alignment,
        **extra,
    }


def prop(tokens, t0, t1, method="whisper-window"):
    """Répartition proportionnelle UNIQUEMENT dans [t0,t1] (pas de silence)."""
    chars = [max(1, len(tok.strip()) or 1) for tok in tokens]
    total = sum(chars)
    span = max(30 * len(tokens), t1 - t0)
    out = []
    cur = t0
    for i, tok in enumerate(tokens):
        if i == len(tokens) - 1:
            end = t1
        else:
            end = cur + max(30, int(span * chars[i] / total))
        out.append(W(tok, cur, end, method))
        cur = end
    return out


def main():
    # Mapping manuel ASR → référence (voir whisper_simulation.json)
    lines = [
        line(
            "Tous vos taux sont au minimum",
            [
                W("Tous ", 3990, 4470, asr="Tous"),
                W("vos ", 4470, 4670, asr="vos"),
                W("taux ", 4670, 4870, asr="tours"),
                W("sont ", 4870, 5130, asr="sont"),
                W("au ", 5130, 5250, asr="au"),
                W("minimum", 5250, 5630, asr="minimum."),
            ],
        ),
        line(
            "Que diriez-vous d'un nouveau programme d'entrainement ?",
            [
                W("Que ", 7440, 7920),
                W("diriez-vous ", 7920, 8380),  # diriez + -vous
                W("d'un ", 8380, 8520),  # d + 'un
                W("nouveau ", 8520, 8700),
                W("programme ", 8700, 9060),
                W("d'entrainement ", 9060, 9640),  # d + 'entraînement
                W("?", 9640, 10360),
            ],
        ),
        line(
            "Le mode hélicoptère :",
            [
                W("Le ", 10710, 10910),
                W("mode ", 10910, 11190),
                W("hélicoptère ", 11190, 12310),
                W(":", 12310, 12500),  # ponctuation courte — pas le silence jusqu'à 12910
            ],
        ),
        line(
            "Ou bien la simulation ?",
            [
                W("Ou ", 14860, 15200),
                W("bien ", 15200, 15380),
                W("la ", 15380, 15520),
                W("simulation ", 15520, 16040),
                W("?", 16040, 16300),  # fin courte — silence avant sniper
            ],
        ),
        line(
            "Tir au sniper :",
            [
                W("Tir ", 16980, 17320, asr="Tire"),
                W("au ", 17320, 17440, asr="aux"),
                W("sniper ", 17440, 17900, asr="snipers."),
                W(":", 17900, 17980),
            ],
        ),
        # User outburst — ASR 20.43–23.09 + 24.62–25.74 ("C'est quoi ?" ≈ "T'sais quoi ?")
        line(
            "Arrête de parler dans ma tête, tu m'fais péter les plombs là. T'sais quoi ?",
            [
                W("Arrête ", 20430, 20910),
                W("de ", 20910, 21170),
                W("parler ", 21170, 21330),
                W("dans ", 21330, 21510),
                W("ma ", 21510, 21670),
                W("tête, ", 21670, 21870),
                # pause ASR 21870→22030 conservée (pas d'écriture)
                W("tu ", 22030, 22070, asr="je"),
                W("m'fais ", 22070, 22210, asr="me fais"),
                W("péter ", 22210, 22510),
                W("les ", 22510, 22610),
                W("plombs ", 22610, 22930, asr="pompes,"),
                W("là. ", 22990, 23090),
                # silence 23090→24620
                W("T'sais ", 24620, 24920, asr="C'est", note="ASR: C'est quoi"),
                W("quoi ", 24920, 25040),
                W("?", 25040, 25740),
            ],
            alignment="whisper-forced-with-asr-variants",
            uncertainNote="ASR a entendu « je me fais péter les pompes » / « C'est quoi » — timestamps conservés, texte référence préservé.",
        ),
        line(
            "Déconnecte-moi",
            [
                W("Déconnecte-", 27910, 28680, asr="Tu connectes"),
                W("moi", 28680, 28880, asr="-moi."),
            ],
            alignment="whisper-forced-with-asr-variants",
            uncertainNote="ASR: « Tu connectes-moi » — timestamps Whisper, texte référence.",
        ),
        # Whisper prompté (fenêtre 31–37s) : D 31980–32680 / 'accord 32680–33020
        line(
            "D'accord.",
            [
                W("D'", 31980, 32680),
                W("accord.", 32680, 33020),
            ],
        ),
        # Whisper prompté : « Choix confirmé » 35000–36540 (pas pendant le silence après D'accord)
        line(
            "Choix confirmé",
            [
                W("Choix ", 35000, 35820),
                W("confirmé", 35820, 36540),
            ],
        ),
    ]

    uncertain = [
        ln["text"]
        for ln in lines
        if ln.get("alignment") in ("estimated-manual", "whisper-forced-with-asr-variants")
    ]
    verified = [ln["text"] for ln in lines if ln["text"] not in uncertain]

    doc = {
        "id": "simulation",
        "audio": "simulation",
        "file": "simulation.mp3",
        "durationMs": 38920,
        "sha256": MP3_SHA,
        "method": "faster-whisper small word timestamps + manual reference remapping (no silence stretch)",
        "quality": {
            "status": "lexical-whisper-manual",
            "perceptualValidation": False,
            "lexicalAlignment": True,
            "note": "Whisper CPU/INT8 + fenêtres promptées. D'accord / Choix confirmé = lexical whisper (35.0–36.5s).",
        },
        "speechSegmentsMs": [
            [3990, 5630],
            [7440, 10360],
            [10710, 12500],
            [14860, 16300],
            [16980, 17980],
            [20430, 23090],
            [24620, 25740],
            [27910, 28880],
            [31980, 33020],
            [35000, 36540],
        ],
        "graphicEvents": [
            {"id": "heli-gif", "atMs": 12500, "kind": "image", "ref": "helicopter"},
            {"id": "sniper-gif", "atMs": 17980, "kind": "image", "ref": "sniper"},
            # Bouton après fin de « Choix confirmé » (whisper 36540)
            {"id": "disconnect-ready", "atMs": 36540, "kind": "ui", "ref": "disconnectButton"},
        ],
        "lines": lines,
        "verified": verified,
        "uncertain": uncertain,
        "comparisonVsEnergyV31": {
            "oldFirstSpeechMs": 590,
            "newFirstSpeechMs": 3990,
            "oldTirSniperEndMs": 10908,
            "newTirSniperEndMs": 17980,
            "oldUserLineSpanMs": 17433,
            "newUserLineSpanMs": 5310,
            "rootCause": "RMS segments missed soft speech; proportional allocator stretched words across SFX/silence gaps",
        },
    }

    # Diagnostic
    print("=== speed check ===")
    flags = 0
    for ln in lines:
        for w in ln["words"]:
            dur = w["endMs"] - w["startMs"]
            chars = max(1, len(w["t"].strip()) or 1)
            mpc = dur / chars
            flag = ""
            if mpc < 12:
                flag = "TOO_FAST"
            elif mpc > 450:
                flag = "TOO_SLOW"
            if flag:
                flags += 1
                print(f"  {flag} {mpc:.0f}ms/ch {w['startMs']}-{w['endMs']} {w['t']!r}")
    print(f"flags={flags}")

    dest = OUT / "simulation.json"
    bak = OUT / "simulation.v31-energy.bak.json"
    if dest.exists():
        # garder le backup v31 ; écraser l'auto-map whisper
        pass
    dest.write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")
    (ARTIFACTS / "timeline_simulation_v32.json").write_text(
        json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"wrote {dest}")
    print(f"uncertain: {uncertain}")


if __name__ == "__main__":
    main()
