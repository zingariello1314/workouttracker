from __future__ import annotations

import ast
import os
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PKG = ROOT / "momentum_assistant"

FORBIDDEN_IMPORTS = {
    "fastapi",
    "uvicorn",
    "torch",
    "whisper",
    "faster_whisper",
    "ollama",
    "openai",
    "anthropic",
    "openwakeword",
    "sounddevice",
    "piper",
    "docker",
    "mcp",
    "playwright",
}

FORBIDDEN_PATH_FRAGMENTS = (
    "WorkoutTrackerDB",
    "GarminDataDB",
    "QuietQuestDB",
    "indexedDB",
    "localStorage",
    "Chrome",
    "auth_server.db",
)


class IsolationTests(unittest.TestCase):
    def test_no_heavy_deps_in_pyproject(self) -> None:
        text = (ROOT / "pyproject.toml").read_text(encoding="utf-8")
        self.assertIn("dependencies = []", text)

    def test_source_imports(self) -> None:
        for path in PKG.rglob("*.py"):
            tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
            for node in ast.walk(tree):
                names: list[str] = []
                if isinstance(node, ast.Import):
                    names = [alias.name.split(".")[0] for alias in node.names]
                elif isinstance(node, ast.ImportFrom) and node.module:
                    names = [node.module.split(".")[0]]
                for name in names:
                    self.assertNotIn(name, FORBIDDEN_IMPORTS, f"{path.name} importe {name}")

    def test_no_momentum_data_literals(self) -> None:
        for path in PKG.rglob("*.py"):
            text = path.read_text(encoding="utf-8")
            for fragment in FORBIDDEN_PATH_FRAGMENTS:
                self.assertNotIn(fragment, text, f"{path} contient {fragment}")

    def test_not_using_backend_venv(self) -> None:
        exe = Path(os.path.realpath(__import__("sys").executable))
        self.assertNotIn("backend", [p.lower() for p in exe.parts])


if __name__ == "__main__":
    unittest.main()
