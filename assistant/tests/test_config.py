from __future__ import annotations

import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from momentum_assistant.config import (
    ConfigInvalid,
    ConfigUnreadable,
    default_config,
    ensure_config,
    load_config,
    parse_config,
    save_config,
)


class ConfigTests(unittest.TestCase):
    def test_defaults_roundtrip(self) -> None:
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "config.json"
            cfg = ensure_config(path)
            self.assertEqual(cfg.host, "127.0.0.1")
            again = load_config(path)
            self.assertEqual(again.to_dict(), cfg.to_dict())

    def test_invalid_host(self) -> None:
        data = default_config().to_dict()
        data["host"] = "0.0.0.0"
        with self.assertRaises(ConfigInvalid):
            parse_config(data)

    def test_future_key_rejected(self) -> None:
        data = default_config().to_dict()
        data["enabled"] = True
        with self.assertRaises(ConfigInvalid) as ctx:
            parse_config(data)
        self.assertTrue(any("opérationnel" in p for p in ctx.exception.problems))

    def test_unreadable_not_overwritten(self) -> None:
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "config.json"
            path.write_text("{not-json", encoding="utf-8")
            original = path.read_bytes()
            with self.assertRaises(ConfigUnreadable):
                load_config(path)
            with self.assertRaises(ConfigUnreadable):
                save_config(path, default_config())
            self.assertEqual(path.read_bytes(), original)

    def test_atomic_replace_keeps_valid(self) -> None:
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "config.json"
            ensure_config(path)
            cfg = default_config()
            cfg_dict = cfg.to_dict()
            cfg_dict["port"] = 8899
            from momentum_assistant.config import parse_config

            save_config(path, parse_config(cfg_dict))
            self.assertEqual(load_config(path).port, 8899)

    def test_origin_must_be_canonical(self) -> None:
        data = default_config().to_dict()
        data["browserOrigins"] = ["http://localhost:3001/"]
        with self.assertRaises(ConfigInvalid):
            parse_config(data)

    def test_valid_origin(self) -> None:
        data = default_config().to_dict()
        data["browserOrigins"] = ["http://localhost:3001"]
        cfg = parse_config(data)
        self.assertEqual(cfg.browser_origins, ("http://localhost:3001",))


if __name__ == "__main__":
    unittest.main()
