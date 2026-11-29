from __future__ import annotations

import threading
import unittest

from momentum_assistant.providers.fake import FakeProvider
from momentum_assistant.providers.ollama_http import assert_loopback_base
from momentum_assistant.providers.base import ChatMessage, GenerationParams


class ProviderTests(unittest.TestCase):
    def test_loopback_only(self) -> None:
        self.assertEqual(assert_loopback_base("http://127.0.0.1:11434"), "http://127.0.0.1:11434")
        with self.assertRaises(Exception):
            assert_loopback_base("http://8.8.8.8:11434")
        with self.assertRaises(Exception):
            assert_loopback_base("https://127.0.0.1:11434")

    def test_fake_stream_and_cancel(self) -> None:
        p = FakeProvider(chunk_delay_s=0.01)
        cancel = threading.Event()
        params = GenerationParams(model="fake-local")
        messages = [ChatMessage(role="user", content="Bonjour")]
        parts = []
        for delta in p.generate_stream(messages, params, cancel_event=cancel):
            if delta.text:
                parts.append(delta.text)
            if len(parts) >= 2:
                cancel.set()
        text = "".join(parts)
        self.assertTrue(text)

    def test_fake_no_sport_invention(self) -> None:
        p = FakeProvider()
        cancel = threading.Event()
        params = GenerationParams(model="fake-local")
        messages = [ChatMessage(role="user", content="Combien de tractions ai-je faites ce mois-ci ?")]
        full = ""
        for delta in p.generate_stream(messages, params, cancel_event=cancel):
            full += delta.text
        self.assertIn("pas encore accès", full.lower())
        self.assertNotRegex(full, r"\b\d{2,}\b")


if __name__ == "__main__":
    unittest.main()
