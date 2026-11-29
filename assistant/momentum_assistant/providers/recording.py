"""Provider instrumenté — capture les payloads réellement transmis (tests MA2-C)."""

from __future__ import annotations

import threading
from dataclasses import dataclass, field
from typing import Any, Iterator

from .base import (
    ChatMessage,
    GenerationParams,
    LLMProvider,
    ProviderCapabilities,
    StreamDelta,
)


@dataclass
class RecordedCall:
    conversation_hint: str | None
    messages: list[dict[str, str]]
    params: dict[str, Any]


class RecordingProvider(LLMProvider):
    """Délègue à un provider réel ou fake et enregistre chaque appel generate_stream."""

    def __init__(self, inner: LLMProvider):
        self.inner = inner
        self.calls: list[RecordedCall] = []
        self._lock = threading.Lock()
        self.last_conversation_hint: str | None = None

    def name(self) -> str:
        return f"recording:{self.inner.name()}"

    def available(self) -> bool:
        return self.inner.available()

    def capabilities(self) -> ProviderCapabilities:
        return self.inner.capabilities()

    def list_models(self) -> list[dict[str, Any]]:
        return self.inner.list_models()

    def ensure_local(self, model: str) -> None:
        return self.inner.ensure_local(model)

    def generate_stream(
        self,
        messages: list[ChatMessage],
        params: GenerationParams,
        *,
        cancel_event,
    ) -> Iterator[StreamDelta]:
        payload = [{"role": m.role, "content": m.content} for m in messages]
        rec = RecordedCall(
            conversation_hint=self.last_conversation_hint,
            messages=payload,
            params={
                "model": params.model,
                "temperature": params.temperature,
                "num_ctx": params.num_ctx,
                "think": params.think,
                "keep_alive": params.keep_alive,
            },
        )
        with self._lock:
            self.calls.append(rec)
        yield from self.inner.generate_stream(messages, params, cancel_event=cancel_event)

    def unload(self, model: str) -> None:
        return self.inner.unload(model)

    def preload(self, model: str, params: GenerationParams) -> None:
        return self.inner.preload(model, params)
