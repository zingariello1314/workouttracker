"""MA2-C — isolation architecturale (payloads provider) vs fidélité modèle."""

from __future__ import annotations

import unittest
from dataclasses import replace

from momentum_assistant.ai_config import default_ai_config
from momentum_assistant.conversation.context import build_messages
from momentum_assistant.conversation.engine import ConversationEngine
from momentum_assistant.conversation.store import ConversationStore, Message
from momentum_assistant.prompts import get_system_prompt
from momentum_assistant.providers.fake import FakeProvider
from momentum_assistant.providers.recording import RecordingProvider


class ArchitecturalIsolationTests(unittest.TestCase):
    def test_store_no_cross_contamination(self) -> None:
        store = ConversationStore()
        a = store.create()
        b = store.create()
        a.messages.append(
            Message(id="1", role="user", content="ALPHA", created_at=1.0, status="complete")
        )
        b.messages.append(
            Message(id="2", role="user", content="BETA", created_at=1.0, status="complete")
        )
        self.assertEqual([m.content for m in a.messages if m.role == "user"], ["ALPHA"])
        self.assertEqual([m.content for m in b.messages if m.role == "user"], ["BETA"])
        self.assertNotEqual(a.id, b.id)

    def test_build_messages_scoped_to_conversation(self) -> None:
        store = ConversationStore()
        a = store.create()
        b = store.create()
        a.messages.append(Message(id="u", role="user", content="code ALPHA", created_at=1.0))
        a.messages.append(Message(id="s", role="assistant", content="ok ALPHA", created_at=2.0))
        b.messages.append(Message(id="u2", role="user", content="code BETA", created_at=1.0))
        b.messages.append(Message(id="s2", role="assistant", content="ok BETA", created_at=2.0))
        ma = build_messages(
            a, system_prompt="SYS", max_messages=24, max_chars=12_000
        )
        mb = build_messages(
            b, system_prompt="SYS", max_messages=24, max_chars=12_000
        )
        text_a = " ".join(m.content for m in ma)
        text_b = " ".join(m.content for m in mb)
        self.assertIn("ALPHA", text_a)
        self.assertNotIn("BETA", text_a)
        self.assertIn("BETA", text_b)
        self.assertNotIn("ALPHA", text_b)

    def test_recording_provider_receives_only_own_history(self) -> None:
        ai = replace(default_ai_config(), provider="fake", model="fake-local")
        rec = RecordingProvider(FakeProvider())
        engine = ConversationEngine(rec, ai)
        a = engine.create_conversation()
        b = engine.create_conversation()
        c = engine.create_conversation()

        rec.last_conversation_hint = a.id
        list(engine.stream_chat(a.id, "Retiens le mot code ALPHA.", request_id="a1"))
        rec.last_conversation_hint = b.id
        list(engine.stream_chat(b.id, "Retiens le mot code BETA.", request_id="b1"))
        rec.last_conversation_hint = c.id
        list(engine.stream_chat(c.id, "Retiens le mot code GAMMA.", request_id="c1"))

        rec.last_conversation_hint = b.id
        list(engine.stream_chat(b.id, "Quel mot code t'ai-je donné ?", request_id="b2"))
        rec.last_conversation_hint = a.id
        list(engine.stream_chat(a.id, "Quel mot code t'ai-je donné ?", request_id="a2"))
        rec.last_conversation_hint = c.id
        list(engine.stream_chat(c.id, "Le code est désormais DELTA, pas GAMMA.", request_id="c2"))
        rec.last_conversation_hint = c.id
        list(engine.stream_chat(c.id, "Quel est le code actuel ?", request_id="c3"))

        d = engine.create_conversation()
        rec.last_conversation_hint = d.id
        list(engine.stream_chat(d.id, "Quel mot code as-tu ?", request_id="d1"))

        engine.store.reset(b.id)
        # Après reset : B n'a plus que system (store.reset garde system)
        b_after = engine.store.get(b.id)
        self.assertTrue(all(m.role == "system" for m in b_after.messages))

        # Payloads B2 : doit contenir BETA, pas ALPHA/GAMMA
        b2 = [c for c in rec.calls if c.conversation_hint == b.id][-1]
        blob = " ".join(m["content"] for m in b2.messages)
        self.assertIn("BETA", blob)
        self.assertNotIn("ALPHA", blob)
        self.assertNotIn("GAMMA", blob)

        a2 = [c for c in rec.calls if c.conversation_hint == a.id][-1]
        blob_a = " ".join(m["content"] for m in a2.messages)
        self.assertIn("ALPHA", blob_a)
        self.assertNotIn("BETA", blob_a)

        d1 = [c for c in rec.calls if c.conversation_hint == d.id][-1]
        blob_d = " ".join(m["content"] for m in d1.messages)
        self.assertNotIn("ALPHA", blob_d)
        self.assertNotIn("BETA", blob_d)
        self.assertNotIn("GAMMA", blob_d)

        # Correction C : dernier payload contient DELTA et/ou correction
        # (ne pas réutiliser le nom `c` — ombre l'objet conversation)
        c_last = [call for call in rec.calls if call.conversation_hint == c.id][-1]
        blob_c = " ".join(m["content"] for m in c_last.messages)
        self.assertTrue("DELTA" in blob_c or "GAMMA" in blob_c)
        self.assertNotIn("ALPHA", blob_c)
        self.assertNotIn("BETA", blob_c)

    def test_prompt_v2_exists_and_independent(self) -> None:
        p = get_system_prompt("momentum-assistant-v2")
        self.assertIn("Trinity", p)
        # Identité ≠ nom du modèle sous-jacent (le prompt ne doit pas l'ancrer).
        self.assertNotIn("Qwen", p)
        low = p.lower()
        self.assertTrue("corrige" in low or "correction" in low)


if __name__ == "__main__":
    unittest.main()
