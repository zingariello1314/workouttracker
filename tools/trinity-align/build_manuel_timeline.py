"""Construit manuel.json — dialogue + révélation (horloge absolue ~57s).

Whisper prompté par fenêtres + remap référence. Ne place aucun mot sur le
bruitage final (~49100–51000).
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "src" / "modules" / "intelligence" / "trinity" / "timelines"
ARTIFACTS = ROOT / "artifacts" / "mi-trinity-diag"
MP3_SHA = "6092ad79404c216183db604c8583c9be584612299b4994b305af10be064ce947"
DURATION_MS = 56921  # ffprobe 00:00:56.92


def W(t, start, end, method="whisper-prompted", **extra):
    return {"t": t, "startMs": int(start), "endMs": int(end), "method": method, **extra}


def line(text, words, alignment="whisper-prompted", className="trinity-synced", **extra):
    return {
        "text": text,
        "atMs": words[0]["startMs"],
        "endMs": words[-1]["endMs"],
        "words": words,
        "className": className,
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
    # --- Dialogue (référence préservée) ---
    # L1 : énergie 2800–4500, ASR approximatif « … ça ? »
    l1 = line(
        "Utilisateur : Pourquoi tu m'fais ça ?",
        [
            W("Utilisateur : ", 2800, 3200, method="ui-speaker-label"),
            *prop(
                ["Pourquoi ", "tu ", "m'fais ", "ça ?"],
                3200,
                4500,
                method="energy-proportional",
            ),
        ],
        alignment="energy-proportional",
        uncertainNote="ASR n'a pas capté la phrase exacte — fenêtre énergie 2.8–4.5s.",
    )

    # L2–4 : fenêtre promptée 5.18–11.30
    l2 = line(
        "TRINITY : Tu le sais",
        [
            W("TRINITY : ", 5180, 5300, method="ui-speaker-label"),
            W("Tu ", 5180, 5820),
            W("le ", 5820, 5980),
            W("sais", 5980, 6280),
        ],
    )
    l3 = line(
        "Tu cherches la réponse",
        [
            W("Tu ", 7120, 7700),
            W("cherches ", 7700, 8060),
            W("la ", 8060, 8180),
            W("réponse", 8180, 8600),
        ],
    )
    l4 = line(
        "Mais c'est la question qui m'inquiète",
        [
            W("Mais ", 9460, 10020),
            W("c'est ", 10020, 10180),
            W("la ", 10180, 10280),
            W("question ", 10280, 10640),
            W("qui ", 10640, 10920),
            W("m'inquiète", 10920, 11300),
        ],
    )

    # L5 : 15.60–17.76
    l5 = line(
        "Utilisateur : Tout c'qu'on a vécu, c'était réel au moins ?",
        [
            W("Utilisateur : ", 15200, 15600, method="ui-speaker-label"),
            W("Tout ", 15600, 15800),
            W("c'qu'on ", 15800, 15940),
            W("a ", 15940, 16020),
            W("vécu, ", 16020, 16280),
            W("c'était ", 16360, 16520),
            W("réel ", 16520, 16860),
            W("au ", 16860, 17020),
            W("moins ?", 17020, 17760),
        ],
    )

    # L6 : 18.50–24.30
    l6 = line(
        "TRINITY : Les concepts de réalité, et de virtualité, sont très flous pour moi",
        [
            W("TRINITY : ", 18500, 18650, method="ui-speaker-label"),
            W("Les ", 18500, 19680),
            W("concepts ", 19680, 20040),
            W("de ", 20040, 20380),
            W("réalité, ", 20380, 20900),
            W("et ", 21320, 21620),
            W("de ", 21620, 21780),
            W("virtualité, ", 21780, 22600),
            W("sont ", 22600, 23220),
            W("très ", 23220, 23600),
            W("flous ", 23600, 23780),
            W("pour ", 23780, 24020),
            W("moi", 24020, 24300),
        ],
    )

    # L7
    l7 = line(
        "Je suis désolée",
        [
            W("Je ", 25940, 26480),
            W("suis ", 26480, 26680),
            W("désolée", 26680, 27320),
        ],
    )

    # L8–9
    l8 = line(
        "Utilisateur : Mais t'es quoi en fait ?",
        [
            W("Utilisateur : ", 31200, 31620, method="ui-speaker-label"),
            W("Mais ", 31620, 31980),
            W("t'es ", 31980, 32140),
            W("quoi ", 32140, 32320),
            W("en ", 32320, 32480),
            W("fait ?", 32480, 33400),
        ],
    )
    l9 = line(
        "T'es qui ?",
        [
            W("T'es ", 33400, 33700),
            W("qui ?", 33700, 34720),
        ],
        uncertainNote="ASR a ajouté « en fait » — fenêtre 33.4–34.7s, texte référence « T'es qui ? ».",
    )

    # --- Révélation ---
    # Free whisper: Je 39860–40260, suis 40260–40660 ; Trinity ~41160–41720
    l10 = line(
        "Je suis",
        [W("Je ", 39860, 40260), W("suis", 40260, 40660)],
        className="menu-content-title",
        role="reveal",
    )
    l11 = line(
        "TRINITY",
        [W("TRINITY", 41160, 41720)],
        className="menu-trinity glitch",
        role="reveal",
        alignment="whisper-prompted",
    )
    l12 = line(
        "Logiciel de stimulation d'émotions",
        [
            W("Logiciel ", 43380, 44040),
            W("de ", 44040, 44160),
            W("stimulation ", 44160, 44700),
            W("d'émotions", 44700, 45680),
        ],
        className="menu-content-bigtitle",
        role="reveal",
    )

    lines = [l1, l2, l3, l4, l5, l6, l7, l8, l9, l10, l11, l12]

    # Bruitage final (non vocal) — pic fort ~49100
    sfx_start, sfx_end = 49100, 51000
    reveal_at = l10["atMs"]  # Je suis
    matrix_at = reveal_at - 200  # pluie juste avant la révélation
    button_at = sfx_end + 800  # après bruitage conclusif

    uncertain = [
        ln["text"]
        for ln in lines
        if ln.get("alignment") in ("energy-proportional",)
        or ln.get("uncertainNote")
    ]
    verified = [ln["text"] for ln in lines if ln["text"] not in uncertain]

    doc = {
        "id": "manuel",
        "audio": "manuel",
        "file": "manuel.mp3",
        "durationMs": DURATION_MS,
        "sha256": MP3_SHA,
        "method": "faster-whisper small fenêtres promptées + remap référence (v3.4)",
        "quality": {
            "status": "lexical-whisper-manual",
            "perceptualValidation": False,
            "lexicalAlignment": True,
            "note": (
                "v3.4: timestamps sur ~57s (plus de compression ~27s). "
                "Bruitage final 49100–51000 exclu des mots. "
                "Révélation Je suis/TRINITY/Logiciel à 39.8–45.7s."
            ),
        },
        "speechSegmentsMs": [
            [2800, 4500],
            [5180, 11300],
            [15600, 17760],
            [18500, 24300],
            [25940, 27320],
            [31620, 34720],
            [39860, 41720],
            [43380, 45680],
        ],
        "soundEvents": [
            {
                "id": "final-sfx",
                "kind": "sfx",
                "atMs": sfx_start,
                "endMs": sfx_end,
                "label": "Bruitage conclusif (post-parole)",
                "triggersText": False,
            }
        ],
        "graphicEvents": [
            {
                "id": "matrix-rain",
                "kind": "visual",
                "atMs": matrix_at,
                "label": "Pluie numérique Matrix",
            },
            {
                "id": "reveal-scene",
                "kind": "scene",
                "atMs": reveal_at,
                "label": "Passage révélation (Je suis…)",
            },
            {
                "id": "reveal-trinity",
                "kind": "visual",
                "atMs": l11["atMs"],
                "label": "Mot TRINITY (point culminant)",
            },
            {
                "id": "consult-button",
                "kind": "ui",
                "atMs": button_at,
                "label": "Bouton CONSULTER MOMENTUM INTELLIGENCE",
            },
        ],
        "revealAtMs": reveal_at,
        "matrixAtMs": matrix_at,
        "buttonAtMs": button_at,
        "dialogueEndMs": l9["endMs"],
        "lastSpeechEndMs": l12["endMs"],
        "sfxAtMs": sfx_start,
        "sfxEndMs": sfx_end,
        "lines": lines,
        "verified": verified,
        "uncertain": uncertain,
        "comparisonVsV33": {
            "oldLastWordEndMs": 27220,
            "newLastSpeechEndMs": l12["endMs"],
            "oldRevealPackedBeforeMs": 27220,
            "newRevealAtMs": reveal_at,
            "rootCause": (
                "Remap whisper-window-sequential avait compressé les 12 lignes "
                "dans ~0–27s alors que la parole s'étend jusqu'à ~45.7s et le "
                "SFX jusqu'à ~51s. onDialogueTypingDone basculait alors trop tôt."
            ),
        },
    }

    print("=== speed check ===")
    flags = 0
    for ln in lines:
        for w in ln["words"]:
            dur = w["endMs"] - w["startMs"]
            chars = max(1, len(w["t"].strip()) or 1)
            mpc = dur / chars
            flag = "TOO_FAST" if mpc < 12 else ("TOO_SLOW" if mpc > 500 else "")
            if flag:
                flags += 1
                print(f"  {flag} {mpc:.0f}ms/ch {w['startMs']}-{w['endMs']} {w['t']!r}")
    print(f"flags={flags}")
    print(f"revealAt={reveal_at} matrixAt={matrix_at} buttonAt={button_at} sfx={sfx_start}-{sfx_end}")

    dest = OUT / "manuel.json"
    dest.write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")
    export = {
        **doc,
        "exportVersion": "trinity-manuel-v34",
        "exportedFor": "SyncLab + validation perceptuelle",
    }
    (ARTIFACTS / "timeline_manuel_v34.json").write_text(
        json.dumps(export, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"wrote {dest}")
    print(f"uncertain={uncertain}")


if __name__ == "__main__":
    main()
