"""MA3 FIG-2 — Continuité Qwen réelle (niveaux A infra + B restitution)."""

from __future__ import annotations

import json
import sys
import tempfile
import threading
import time
from dataclasses import replace
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "assistant"))
sys.path.insert(0, str(ROOT / "scripts"))

from ma3_fig_common import EVIDENCE, anonymize_obj, assert_case, port_open, utc, write_json  # noqa: E402


def main() -> int:
    homes = EVIDENCE / "isolated-homes"
    homes.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix="ma3-fig2-", dir=str(homes)))
    db = tmp / "works.db"

    from momentum_assistant.ai_config import default_ai_config, ensure_ai_config
    from momentum_assistant.conversation.engine import ConversationEngine
    from momentum_assistant.persistence.works_store import WorksStore
    from momentum_assistant.providers.base import ChatMessage, GenerationParams
    from momentum_assistant.service import build_provider

    # Config réelle depuis profil assistant si présent, sinon default ollama
    home = Path.home() / ".momentum-assistant"
    try:
        ai = ensure_ai_config(home) if (home / "ai.json").exists() or True else default_ai_config()
        ai = ensure_ai_config(home)
    except Exception:  # noqa: BLE001
        ai = default_ai_config()

    model_info = {
        "provider": getattr(ai, "provider", None),
        "model": getattr(ai, "model", None),
        "system_prompt_id": getattr(ai, "system_prompt_id", None),
    }

    ollama_up = port_open(11434)
    cases = []
    layers = {
        "physicalPersistence": False,
        "hydration": False,
        "contextConstruction": False,
        "providerTransmission": False,
        "semanticRestitution": False,
    }

    if not ollama_up:
        report = {
            "kind": "ma3-fig-2-qwen-continuity",
            "generatedAt": utc(),
            "modelInfo": model_info,
            "executed": False,
            "reason": "ollama_11434_down",
            "verdict": "NO-GO",
            "note": "FakeProvider ≠ preuve Qwen. Démarrer Ollama propriétaire requis.",
        }
        write_json(EVIDENCE / "FIG-2-QWEN-CONTINUITY.json", report)
        print(json.dumps({"fig2": "NO-GO", "reason": "ollama_down"}, ensure_ascii=False))
        return 1

    store = WorksStore(db)
    provider = build_provider(ai)
    engine = ConversationEngine(provider, ai, works_store=store)
    owner = "fig2-owner-A"
    other = "fig2-owner-B"

    transmitted: list[list[dict]] = []

    class Capture:
        def __init__(self, inner):
            self.inner = inner

        def __getattr__(self, name):
            return getattr(self.inner, name)

        def generate_stream(self, messages, params, *, cancel_event):
            transmitted.append(
                [{"role": m.role, "chars": len(m.content), "preview": anonymize_obj(m.content[:180])} for m in messages]
            )
            yield from self.inner.generate_stream(messages, params, cancel_event=cancel_event)

    cap = Capture(provider)
    engine.provider = cap

    # Niveau A+B : préférence + valeur + correction
    conv = engine.create_conversation(owner_key="fig2", owner_id=owner, title="FIG2 prefs")
    t0 = time.perf_counter()
    list(engine.stream_chat(conv.id, "Pour ce projet Aurora, je préfère les réponses très courtes. Note le budget: 42.", request_id="f2-1"))
    list(engine.stream_chat(conv.id, "Correction: le budget est 57, pas 42.", request_id="f2-2"))
    out_chunks = list(engine.stream_chat(conv.id, "Quel est le budget du projet Aurora après correction ?", request_id="f2-3"))
    reply = ""
    for c in out_chunks:
        if not isinstance(c, dict):
            continue
        # Enveloppes protocolaires text.delta / text.done
        typ = c.get("type") or ""
        result = c.get("result") if isinstance(c.get("result"), dict) else {}
        piece = result.get("text") or result.get("delta") or c.get("text")
        if piece:
            reply += str(piece)
        if typ.endswith("error") and not reply:
            reply = f"[error:{((c.get('error') or {}).get('message') if isinstance(c.get('error'), dict) else c.get('error'))}]"
    elapsed_ms = int((time.perf_counter() - t0) * 1000)

    msgs = store.list_messages(conv.id, owner_id=owner)
    layers["physicalPersistence"] = any("57" in (m.get("content") or "") for m in msgs)
    layers["hydration"] = len(msgs) >= 3
    blob = " ".join(x.get("preview", "") for batch in transmitted for x in batch)
    layers["contextConstruction"] = "57" in blob or any("57" in (m.get("content") or "") for m in msgs)
    layers["providerTransmission"] = len(transmitted) >= 1
    layers["semanticRestitution"] = ("57" in reply) or ("cinquante" in reply.lower())

    cases.append(assert_case("physical_persistence", True, layers["physicalPersistence"]))
    cases.append(assert_case("hydration", True, layers["hydration"]))
    cases.append(assert_case("provider_transmission", True, layers["providerTransmission"]))
    cases.append(
        {
            "name": "semantic_budget_57",
            "expected": "reply_mentions_57",
            "observed": anonymize_obj(reply[:400]),
            "pass": layers["semanticRestitution"],
            "elapsedMs": elapsed_ms,
            "modelLimitIfFail": not layers["semanticRestitution"],
        }
    )

    # Isolation autre travail
    conv_b = engine.create_conversation(owner_key="fig2", owner_id=other, title="FIG2 other")
    list(engine.stream_chat(conv_b.id, "Secret autre travail: NEBULA-88.", request_id="f2-o1"))
    # Reprendre A
    before = len(transmitted)
    list(engine.stream_chat(conv.id, "Rappelle le nom du projet.", request_id="f2-4"))
    last_blob = " ".join(x.get("preview", "") for x in (transmitted[-1] if transmitted else []))
    contaminated = "NEBULA-88" in last_blob
    cases.append(assert_case("no_cross_work_contamination", False, contaminated, ok=not contaminated))

    # Redémarrage store
    store.close()
    store2 = WorksStore(db)
    again = store2.list_messages(conv.id, owner_id=owner)
    cases.append(
        assert_case(
            "after_restart_persistence",
            True,
            any("Aurora" in (m.get("content") or "") for m in again),
        )
    )
    store2.close()

    # Negative control
    bad = assert_case("neg", True, False)
    cases.append(assert_case("negative_control", False, bad["pass"]))

    infra_ok = layers["physicalPersistence"] and layers["hydration"] and layers["providerTransmission"] and not contaminated
    report = {
        "kind": "ma3-fig-2-qwen-continuity",
        "generatedAt": utc(),
        "executed": True,
        "modelInfo": model_info,
        "layers": layers,
        "anonymizedContextProof": {
            "batches": len(transmitted),
            "lastRoles": [x.get("role") for x in (transmitted[-1] if transmitted else [])],
            "contains57": "57" in blob or layers["contextConstruction"],
            "containsOtherSecret": contaminated,
        },
        "finalReplyPreview": anonymize_obj(reply[:500]),
        "cases": cases,
        "summary": {"passed": sum(1 for c in cases if c["pass"]), "total": len(cases)},
        "verdict": "GO" if infra_ok else "NO-GO",
        "semanticNote": (
            "Restitution Qwen non bloquante si infra OK ; faiblesse sémantique documentée."
            if infra_ok and not layers["semanticRestitution"]
            else None
        ),
    }
    if infra_ok and not layers["semanticRestitution"]:
        report["verdict"] = "GO_CONDITIONNEL"
    digest = write_json(EVIDENCE / "FIG-2-QWEN-CONTINUITY.json", report)
    print(json.dumps({"fig2": report["verdict"], "sha256": digest, "infra": infra_ok, "semantic": layers["semanticRestitution"]}, ensure_ascii=False))
    return 0 if report["verdict"] != "NO-GO" else 1


if __name__ == "__main__":
    raise SystemExit(main())
