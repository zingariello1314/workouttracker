from __future__ import annotations

import json
import threading
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import Request, urlopen

from momentum_assistant.ai_config import default_ai_config, parse_ai_config
from momentum_assistant.conversation.engine import ConversationEngine
from momentum_assistant.providers.fake import FakeProvider
from momentum_assistant.service import client_call
from momentum_assistant.tokenstore import read_token

from support import start_service, stop_service, wait_health, write_ai_profile, write_profile


class AIConfigTests(unittest.TestCase):
    def test_rejects_remote_url(self) -> None:
        data = default_ai_config().to_dict()
        data["ollamaBaseUrl"] = "http://10.0.0.1:11434"
        with self.assertRaises(Exception):
            parse_ai_config(data)

    def test_rejects_pull(self) -> None:
        data = default_ai_config().to_dict()
        data["allowModelPull"] = True
        with self.assertRaises(Exception):
            parse_ai_config(data)


class EngineUnitTests(unittest.TestCase):
    def test_context_followup_and_isolation(self) -> None:
        ai = default_ai_config()
        # model name for fake
        from dataclasses import replace

        ai = replace(ai, provider="fake", model="fake-local")
        engine = ConversationEngine(FakeProvider(), ai)
        a = engine.create_conversation()
        b = engine.create_conversation()
        events = list(
            engine.stream_chat(
                a.id,
                "Explique-moi la différence entre force et hypertrophie.",
                request_id="r1",
            )
        )
        self.assertTrue(any(e.get("type") == "text.done" for e in events))
        events2 = list(
            engine.stream_chat(a.id, "Et laquelle des deux est liée à la récupération ?", request_id="r2")
        )
        done = [e for e in events2 if e.get("type") == "text.done"][0]
        text = (done.get("result") or {}).get("text") or ""
        self.assertTrue(text)
        # Isolation
        self.assertEqual(len(engine.store.get(b.id).messages), 1)  # system only

    def test_cancel_mid_stream(self) -> None:
        from dataclasses import replace

        ai = replace(default_ai_config(), provider="fake", model="fake-local")
        engine = ConversationEngine(FakeProvider(chunk_delay_s=0.02), ai)
        conv = engine.create_conversation()

        def cancel_soon() -> None:
            import time

            time.sleep(0.05)
            engine.cancel("req-c")

        threading.Thread(target=cancel_soon, daemon=True).start()
        types = [e.get("type") for e in engine.stream_chat(conv.id, "Bonjour " * 40, request_id="req-c")]
        self.assertIn("cancel", types)


class ConversationHTTPTests(unittest.TestCase):
    def test_http_stream_unicode(self) -> None:
        with TemporaryDirectory() as tmp:
            home = Path(tmp)
            write_profile(home)
            write_ai_profile(home)
            proc = start_service(home)
            try:
                self.assertTrue(wait_health(home))
                status, created = client_call(home, "POST", "/v1/conversations", body=b"{}")
                self.assertIn(status, {200, 201})
                cid = created.get("conversationId") or (created.get("result") or {}).get("id")
                self.assertTrue(cid)
                port = json.loads((home / "config.json").read_text(encoding="utf-8"))["port"]
                token = read_token(home / "token")
                body = json.dumps({"text": "Bonjour — café naïve 日本語"}).encode("utf-8")
                req = Request(
                    f"http://127.0.0.1:{port}/v1/conversations/{cid}/messages",
                    data=body,
                    headers={
                        "Host": "127.0.0.1",
                        "Authorization": f"Bearer {token}",
                        "Content-Type": "application/json",
                        "Content-Length": str(len(body)),
                        "Accept": "text/event-stream",
                    },
                    method="POST",
                )
                with urlopen(req, timeout=30) as resp:
                    raw = resp.read().decode("utf-8")
                self.assertIn("text.delta", raw)
                self.assertIn("text.done", raw)
                self.assertIn("café", raw.lower() + raw)  # contenu echo factice
            finally:
                stop_service(home)
                proc.wait(timeout=10)

    def test_provider_route_auth(self) -> None:
        with TemporaryDirectory() as tmp:
            home = Path(tmp)
            write_profile(home)
            write_ai_profile(home)
            proc = start_service(home)
            try:
                self.assertTrue(wait_health(home))
                status, payload = client_call(home, "GET", "/v1/provider")
                self.assertEqual(status, 200)
                self.assertEqual(payload["result"]["provider"], "fake")
                self.assertFalse(payload["result"]["momentumDataAccess"])
            finally:
                stop_service(home)
                proc.wait(timeout=10)


if __name__ == "__main__":
    unittest.main()
