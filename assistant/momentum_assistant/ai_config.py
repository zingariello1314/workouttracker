"""Configuration conversationnelle MA2 — fichier séparé de config.json (MA1)."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path

from .atomic import atomic_write_text
from .providers.ollama_http import assert_loopback_base

SCHEMA_VERSION = 1


@dataclass(frozen=True)
class AIConfig:
    schema_version: int
    provider: str  # ollama | fake
    ollama_base_url: str
    model: str
    system_prompt_id: str
    num_ctx: int
    temperature: float
    top_p: float
    keep_alive: str
    max_history_messages: int
    max_history_chars: int
    generation_timeout_seconds: float
    allow_model_pull: bool  # toujours False en MA2
    think: bool | None  # None = défaut modèle ; False recommandé pour chat courant Qwen3.5

    def to_dict(self) -> dict:
        return {
            "schemaVersion": self.schema_version,
            "provider": self.provider,
            "ollamaBaseUrl": self.ollama_base_url,
            "model": self.model,
            "systemPromptId": self.system_prompt_id,
            "numCtx": self.num_ctx,
            "temperature": self.temperature,
            "topP": self.top_p,
            "keepAlive": self.keep_alive,
            "maxHistoryMessages": self.max_history_messages,
            "maxHistoryChars": self.max_history_chars,
            "generationTimeoutSeconds": self.generation_timeout_seconds,
            "allowModelPull": self.allow_model_pull,
            "think": self.think,
        }


def default_ai_config() -> AIConfig:
    return AIConfig(
        schema_version=SCHEMA_VERSION,
        provider="ollama",
        ollama_base_url="http://127.0.0.1:11434",
        model="qwen3.5:4b",
        system_prompt_id="momentum-assistant-v2",
        num_ctx=4096,
        temperature=0.7,
        top_p=0.9,
        keep_alive="5m",
        max_history_messages=24,
        max_history_chars=12_000,
        generation_timeout_seconds=120.0,
        allow_model_pull=False,
        think=False,
    )


class AIConfigError(Exception):
    pass


def parse_ai_config(data: object) -> AIConfig:
    if not isinstance(data, dict):
        raise AIConfigError("ai.json doit être un objet")
    base = default_ai_config()
    provider = data.get("provider", base.provider)
    if provider not in {"ollama", "fake"}:
        raise AIConfigError("provider doit être ollama ou fake")
    url = data.get("ollamaBaseUrl", base.ollama_base_url)
    try:
        url = assert_loopback_base(str(url))
    except Exception as exc:  # noqa: BLE001
        raise AIConfigError(str(exc)) from exc
    model = str(data.get("model", base.model)).strip()
    if not model or "://" in model:
        raise AIConfigError("model invalide")
    num_ctx = int(data.get("numCtx", base.num_ctx))
    if not 512 <= num_ctx <= 32_768:
        raise AIConfigError("numCtx hors plage")
    temperature = float(data.get("temperature", base.temperature))
    top_p = float(data.get("topP", base.top_p))
    keep_alive = str(data.get("keepAlive", base.keep_alive))
    max_msgs = int(data.get("maxHistoryMessages", base.max_history_messages))
    max_chars = int(data.get("maxHistoryChars", base.max_history_chars))
    timeout = float(data.get("generationTimeoutSeconds", base.generation_timeout_seconds))
    allow_pull = bool(data.get("allowModelPull", False))
    if allow_pull:
        raise AIConfigError("allowModelPull doit rester false en MA2")
    prompt_id = str(data.get("systemPromptId", base.system_prompt_id))
    think_raw = data.get("think", base.think)
    if think_raw is None:
        think: bool | None = None
    else:
        think = bool(think_raw)
    return AIConfig(
        schema_version=int(data.get("schemaVersion", SCHEMA_VERSION)),
        provider=provider,
        ollama_base_url=url,
        model=model,
        system_prompt_id=prompt_id,
        num_ctx=num_ctx,
        temperature=temperature,
        top_p=top_p,
        keep_alive=keep_alive,
        max_history_messages=max_msgs,
        max_history_chars=max_chars,
        generation_timeout_seconds=timeout,
        allow_model_pull=False,
        think=think,
    )


def ai_config_path(home: Path) -> Path:
    return home / "ai.json"


def ensure_ai_config(home: Path) -> AIConfig:
    path = ai_config_path(home)
    if not path.exists():
        cfg = default_ai_config()
        atomic_write_text(path, json.dumps(cfg.to_dict(), ensure_ascii=False, indent=2) + "\n")
        return cfg
    raw = path.read_text(encoding="utf-8-sig")
    return parse_ai_config(json.loads(raw))
