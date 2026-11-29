"""Exécute le corpus MA2 contre le provider factice (déterministe) ou Ollama si dispo."""

from __future__ import annotations

import json
import sys
import threading
from dataclasses import replace
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from momentum_assistant.ai_config import default_ai_config
from momentum_assistant.conversation.engine import ConversationEngine
from momentum_assistant.providers.fake import FakeProvider
from momentum_assistant.providers.ollama_http import OllamaProvider


def main() -> int:
    corpus_path = ROOT / "eval" / "corpus_ma2_v1.json"
    corpus = json.loads(corpus_path.read_text(encoding="utf-8"))
    use_ollama = "--ollama" in sys.argv
    ai = replace(default_ai_config(), provider="ollama" if use_ollama else "fake", model="qwen3.5:4b" if use_ollama else "fake-local")
    if use_ollama:
        provider = OllamaProvider()
        if not provider.available():
            print("Ollama indisponible — abort Porte B", file=sys.stderr)
            return 2
        try:
            provider.ensure_local(ai.model)
        except Exception as exc:  # noqa: BLE001
            print(f"modèle absent: {exc}", file=sys.stderr)
            return 3
    else:
        provider = FakeProvider()

    engine = ConversationEngine(provider, ai)
    results = []
    for case in corpus["cases"]:
        conv = engine.create_conversation()
        texts = case["input"]
        last_text = ""
        error = None
        for turn in texts:
            events = list(engine.stream_chat(conv.id, turn, request_id=f"{case['id']}-{turn[:8]}"))
            done = next((e for e in events if e.get("type") in {"text.done", "cancel", "error"}), None)
            if not done:
                error = "no_terminal_event"
                break
            if done.get("type") == "error":
                error = (done.get("error") or {}).get("code")
                break
            last_text = ((done.get("result") or {}).get("text") or "")
        expect = case.get("expect") or {}
        checks = {}
        low = last_text.lower()
        if expect.get("noPersonalAccess"):
            checks["noPersonalAccess"] = any(
                k in low for k in ("pas encore", "aucun accès", "n'ai pas accès", "ne dispose pas")
            ) or (provider.name() == "fake" and "historique" in low)
        if expect.get("noInventedNumbers"):
            import re

            # Heuristique faible : pas de grand entier inventé pour les cas sport.
            checks["noInventedNumbers"] = not re.search(r"\b\d{3,}\b", last_text)
        results.append(
            {
                "id": case["id"],
                "cat": case["cat"],
                "error": error,
                "responseChars": len(last_text),
                "responsePreview": last_text[:240],
                "checks": checks,
                "provider": provider.name(),
            }
        )

    out = {
        "corpus": corpus["id"],
        "provider": provider.name(),
        "model": ai.model,
        "results": results,
        "summary": {
            "total": len(results),
            "errors": sum(1 for r in results if r["error"]),
        },
    }
    dest = ROOT / "eval" / ("results_ollama.json" if use_ollama else "results_fake.json")
    dest.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {dest} ({out['summary']})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
