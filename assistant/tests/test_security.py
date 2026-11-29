from __future__ import annotations

import unittest

from momentum_assistant.security import (
    authorize,
    classify_client,
    has_proxy_headers,
    host_allowed,
    origin_allowed,
)
from momentum_assistant.tokenstore import generate_token


class SecurityTests(unittest.TestCase):
    def test_host(self) -> None:
        self.assertTrue(host_allowed("127.0.0.1"))
        self.assertTrue(host_allowed("127.0.0.1:8791"))
        self.assertTrue(host_allowed("localhost:3001"))
        self.assertFalse(host_allowed("evil.example"))
        self.assertFalse(host_allowed(""))
        self.assertFalse(host_allowed(None))

    def test_proxy(self) -> None:
        self.assertTrue(has_proxy_headers({"X-Forwarded-For": "1.2.3.4"}))
        self.assertFalse(has_proxy_headers({"Host": "127.0.0.1"}))

    def test_origin(self) -> None:
        allow = ("http://localhost:3001",)
        self.assertTrue(origin_allowed("http://localhost:3001", allow))
        self.assertFalse(origin_allowed("http://localhost:3001/", allow))
        self.assertFalse(origin_allowed("null", allow))
        self.assertFalse(origin_allowed("http://127.0.0.1:3001", allow))
        self.assertFalse(origin_allowed(None, allow))
        self.assertFalse(origin_allowed("http://localhost:3001", ()))

    def test_classify(self) -> None:
        self.assertEqual(classify_client({}), "cli")
        self.assertEqual(classify_client({"Origin": "http://localhost:3001"}), "browser")

    def test_authorize(self) -> None:
        token = generate_token()
        self.assertTrue(authorize(f"Bearer {token}", token))
        self.assertFalse(authorize(None, token))
        self.assertFalse(authorize(f"Bearer {token}x", token))
        self.assertFalse(authorize(token, token))


if __name__ == "__main__":
    unittest.main()
