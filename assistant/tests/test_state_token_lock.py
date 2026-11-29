from __future__ import annotations

import json
import os
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from momentum_assistant.lock import AlreadyRunning, LockRecord, acquire, holder_is_alive, read_lock, release
from momentum_assistant.protocol import envelope, now_iso
from momentum_assistant.state import FUTURE_STATES, IllegalTransition, Machine, State
from momentum_assistant.tokenstore import ensure_token, generate_token, read_token, tokens_match, write_token


class StateTests(unittest.TestCase):
    def test_happy_path(self) -> None:
        m = Machine()
        m.transition(State.INITIALIZING)
        m.transition(State.IDLE)
        m.transition(State.STOPPING)
        m.transition(State.STOPPED)
        self.assertEqual(m.state, State.STOPPED)

    def test_illegal(self) -> None:
        m = Machine()
        with self.assertRaises(IllegalTransition):
            m.transition(State.IDLE)

    def test_future_named(self) -> None:
        self.assertIn("listening", FUTURE_STATES)


class TokenTests(unittest.TestCase):
    def test_roundtrip(self) -> None:
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "token"
            token = ensure_token(path)
            self.assertTrue(tokens_match(read_token(path), token))

    def test_match(self) -> None:
        a = generate_token()
        self.assertTrue(tokens_match(a, a))
        self.assertFalse(tokens_match(a, a + "x"))


class LockTests(unittest.TestCase):
    def test_stale_lock_reclaimed(self) -> None:
        with TemporaryDirectory() as tmp:
            home = Path(tmp)
            path = home / "instance.lock"
            stale = {
                "pid": 4_294_967_294,
                "instanceId": "deadbeef",
                "home": str(home),
                "port": 1,
                "image": None,
                "marker": "momentum-assistant",
                "startedAt": now_iso(),
            }
            path.write_text(json.dumps(stale), encoding="utf-8")
            held = acquire(path, home=home, port=8791, started_at=now_iso())
            self.assertEqual(held.record.pid, os.getpid())
            self.assertFalse(holder_is_alive(
                LockRecord(
                    pid=4_294_967_294,
                    instance_id="deadbeef",
                    home=str(home),
                    port=1,
                    image=None,
                    marker="momentum-assistant",
                    started_at=now_iso(),
                )
            ))
            release(held)
            self.assertIsNone(read_lock(path))

    def test_invalid_lock_file(self) -> None:
        with TemporaryDirectory() as tmp:
            home = Path(tmp)
            path = home / "instance.lock"
            path.write_text("not-json", encoding="utf-8")
            held = acquire(path, home=home, port=8791, started_at=now_iso())
            release(held)

    def test_protocol_envelope(self) -> None:
        body = envelope("health", ok=True, request_id="abc", result={"status": "ok"})
        self.assertEqual(body["protocolVersion"], 1)
        self.assertTrue(body["ok"])


if __name__ == "__main__":
    unittest.main()
