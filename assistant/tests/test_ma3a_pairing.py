"""MA3-A — appairage code one-shot, sessions, origines étrangères."""

from __future__ import annotations

import json
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from momentum_assistant.pairing import PairingStore
from momentum_assistant.tokenstore import read_token
from support import env_for, free_port, start_service, stop_service, wait_health, write_profile


class PairingUnitTests(unittest.TestCase):
    def test_one_shot_and_rate_limit(self) -> None:
        store = PairingStore(code_ttl_s=60, max_attempts_per_window=3, attempt_window_s=60)
        ch = store.create_challenge()
        ok, err = store.redeem(ch["code"], origin="http://127.0.0.1:3001")
        self.assertIsNone(err)
        self.assertIn("sessionToken", ok or {})
        # reuse code
        _, err2 = store.redeem(ch["code"], origin="http://127.0.0.1:3001")
        self.assertEqual(err2, "pair_code_used")

    def test_session_origin_binding(self) -> None:
        store = PairingStore()
        ch = store.create_challenge()
        sess, _ = store.redeem(ch["code"], origin="http://127.0.0.1:3001")
        assert sess
        self.assertTrue(
            store.validate_session(sess["sessionToken"], origin="http://127.0.0.1:3001")
        )
        self.assertFalse(
            store.validate_session(sess["sessionToken"], origin="http://evil.example:443")
        )


class PairingHTTPTests(unittest.TestCase):
    def setUp(self) -> None:
        import tempfile
        from pathlib import Path

        self.tmp = tempfile.TemporaryDirectory()
        self.home = Path(self.tmp.name)
        self.port = write_profile(
            self.home, port=free_port(), origins=["http://127.0.0.1:3001"]
        )
        from momentum_assistant.ai_config import default_ai_config, ai_config_path
        from momentum_assistant.atomic import atomic_write_text
        from dataclasses import replace

        cfg = replace(default_ai_config(), provider="fake", model="fake-local")
        atomic_write_text(
            ai_config_path(self.home),
            json.dumps(cfg.to_dict(), ensure_ascii=False, indent=2) + "\n",
        )
        self.proc = start_service(self.home)
        self.assertTrue(wait_health(self.home, timeout=12))
        self.token = read_token(self.home / "token")

    def tearDown(self) -> None:
        stop_service(self.home)
        self.tmp.cleanup()

    def _call(
        self,
        method: str,
        path: str,
        *,
        token: str | None = None,
        origin: str | None = None,
        body: dict | None = None,
    ) -> tuple[int, dict]:
        data = None if body is None else json.dumps(body).encode("utf-8")
        headers = {"Host": "127.0.0.1", "Accept": "application/json"}
        if token:
            headers["Authorization"] = f"Bearer {token}"
        if origin:
            headers["Origin"] = origin
        if data is not None:
            headers["Content-Type"] = "application/json"
        req = Request(
            f"http://127.0.0.1:{self.port}{path}",
            data=data,
            headers=headers,
            method=method,
        )
        try:
            with urlopen(req, timeout=5) as resp:
                return int(resp.status), json.loads(resp.read().decode("utf-8"))
        except HTTPError as exc:
            return int(exc.code), json.loads(exc.read().decode("utf-8") or "{}")

    def test_pair_flow_and_foreign_origin(self) -> None:
        st, challenge = self._call(
            "POST", "/v1/pair/challenge", token=self.token, body={}
        )
        self.assertEqual(st, 200)
        code = (challenge.get("result") or {}).get("code")
        self.assertTrue(code)

        # foreign origin redeem rejected at gate
        st_bad, _ = self._call(
            "POST",
            "/v1/pair/redeem",
            origin="http://evil.example:443",
            body={"code": code},
        )
        self.assertEqual(st_bad, 403)

        st_ok, session = self._call(
            "POST",
            "/v1/pair/redeem",
            origin="http://127.0.0.1:3001",
            body={"code": code},
        )
        self.assertEqual(st_ok, 200)
        sess = (session.get("result") or {}).get("sessionToken")
        self.assertTrue(sess)

        # session can hit health
        st_h, _ = self._call(
            "GET", "/v1/health", token=sess, origin="http://127.0.0.1:3001"
        )
        self.assertEqual(st_h, 200)

        # unauthenticated
        st_u, _ = self._call("GET", "/v1/health")
        self.assertEqual(st_u, 401)

        # revoke
        st_r, _ = self._call(
            "POST", "/v1/pair/revoke", token=sess, origin="http://127.0.0.1:3001", body={}
        )
        self.assertEqual(st_r, 200)
        st_after, _ = self._call(
            "GET", "/v1/health", token=sess, origin="http://127.0.0.1:3001"
        )
        self.assertEqual(st_after, 401)

    def test_no_auth_capabilities_denied(self) -> None:
        st, _ = self._call("GET", "/v1/capabilities")
        self.assertEqual(st, 401)


if __name__ == "__main__":
    unittest.main()
