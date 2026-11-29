"""Prépare le home MA3-A verify : config + origins + ollama + service (provider ollama)."""

from __future__ import annotations

import json
import os
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from dataclasses import replace

from momentum_assistant.ai_config import ai_config_path, default_ai_config
from momentum_assistant.atomic import atomic_write_text
from momentum_assistant.lifecycle_config import default_lifecycle_config, lifecycle_path
from tests.support import free_port, write_profile

HOME = Path(os.environ.get("LOCALAPPDATA", "")) / "MomentumAssistant" / "home-ma3a-verify"
PORT = 18766
ORIGINS = ["http://127.0.0.1:3001", "http://localhost:3001"]


def main() -> int:
    HOME.mkdir(parents=True, exist_ok=True)
    write_profile(HOME, port=PORT, origins=ORIGINS)
    # Raise timeout to max allowed
    cfg_path = HOME / "config.json"
    cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
    cfg["requestTimeoutSeconds"] = 30.0
    cfg["maxRequestBytes"] = 65536
    atomic_write_text(cfg_path, json.dumps(cfg, ensure_ascii=False, indent=2) + "\n")

    ai = replace(default_ai_config(), provider="ollama", model="qwen3.5:4b", think=False)
    atomic_write_text(ai_config_path(HOME), json.dumps(ai.to_dict(), ensure_ascii=False, indent=2) + "\n")
    atomic_write_text(
        lifecycle_path(HOME),
        json.dumps(default_lifecycle_config().to_dict(), ensure_ascii=False, indent=2) + "\n",
    )

    # Start ollama portable
    subprocess.check_call([sys.executable, str(ROOT / "scripts" / "ollama_portable.py"), "start"])

    # Stop previous service if any
    env = os.environ.copy()
    env["MOMENTUM_ASSISTANT_HOME"] = str(HOME)
    env.pop("MA_PROVIDER", None)
    subprocess.run(
        [sys.executable, "-m", "momentum_assistant", "--home", str(HOME), "stop"],
        cwd=str(ROOT),
        env=env,
        capture_output=True,
    )
    lock = HOME / "instance.lock"
    if lock.exists():
        try:
            lock.unlink()
        except OSError:
            pass

    log = HOME / "verify-start.out.log"
    err = HOME / "verify-start.err.log"
    proc = subprocess.Popen(
        [sys.executable, "-m", "momentum_assistant", "--home", str(HOME), "start"],
        cwd=str(ROOT),
        env=env,
        stdout=open(log, "a", encoding="utf-8"),
        stderr=open(err, "a", encoding="utf-8"),
    )
    # wait health
    import urllib.request

    for _ in range(40):
        try:
            req = urllib.request.Request(
                f"http://127.0.0.1:{PORT}/v1/health",
                headers={"Host": "127.0.0.1", "Authorization": f"Bearer {(HOME / 'token').read_text(encoding='utf-8').strip()}"},
            )
            with urllib.request.urlopen(req, timeout=2) as r:
                if r.status == 200:
                    print(json.dumps({"ok": True, "home": str(HOME), "port": PORT, "pid": proc.pid}))
                    return 0
        except Exception:
            time.sleep(0.25)
    print(json.dumps({"ok": False, "home": str(HOME), "err": err.read_text(encoding='utf-8')[-500:] if err.exists() else ""}))
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
