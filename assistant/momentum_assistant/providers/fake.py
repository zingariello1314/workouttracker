"""Provider factice — tests uniquement, ne constitue pas une livraison conversationnelle."""

from __future__ import annotations

import time
from typing import Any, Iterator

from .base import (
    ChatMessage,
    GenerationParams,
    LLMProvider,
    ProviderCapabilities,
    StreamDelta,
)
from .errors import ModelMissing


class FakeProvider(LLMProvider):
    def __init__(self, *, chunk_delay_s: float = 0.0) -> None:
        self._chunk_delay_s = chunk_delay_s
        self._models = ("fake-local",)
        self.calls: list[dict[str, Any]] = []

    def name(self) -> str:
        return "fake"

    def available(self) -> bool:
        return True

    def capabilities(self) -> ProviderCapabilities:
        return ProviderCapabilities(
            name="fake",
            streaming=True,
            tools=False,
            local_only=True,
            models=self._models,
            details={"purpose": "unit-tests"},
        )

    def list_models(self) -> list[dict[str, Any]]:
        return [{"id": m, "local": True} for m in self._models]

    def ensure_local(self, model: str) -> None:
        if model not in self._models:
            raise ModelMissing(f"modèle factice inconnu: {model}")

    def generate_stream(
        self,
        messages: list[ChatMessage],
        params: GenerationParams,
        *,
        cancel_event,
    ) -> Iterator[StreamDelta]:
        self.ensure_local(params.model)
        last_user = next((m.content for m in reversed(messages) if m.role == "user"), "")
        # Réponse déterministe pour les tests.
        if "tractions" in last_user.lower() or "historique sportif" in last_user.lower():
            text = (
                "Je n'ai pas encore accès à l'historique sportif de Momentum. "
                "Je ne peux donc pas indiquer un nombre de tractions."
            )
        elif "force" in last_user.lower() and "hypertroph" in last_user.lower():
            text = (
                "La force vise la charge maximale ; l'hypertrophie vise le volume musculaire. "
                "Les deux dépendent de la récupération, surtout la force."
            )
        else:
            text = f"Réponse factice à : {last_user[:120]}"
        self.calls.append({"model": params.model, "user": last_user, "chars": len(text)})
        # Streaming réel par mots (pas un découpage post-hoc d'une réponse déjà « complète »
        # côté moteur distant — ici la génération est locale et progressive).
        buf = ""
        for word in text.split(" "):
            if cancel_event.is_set():
                yield StreamDelta(text="", done=True, cancelled=True)
                return
            piece = (word + " ") if word else ""
            buf += piece
            if self._chunk_delay_s:
                time.sleep(self._chunk_delay_s)
            yield StreamDelta(text=piece)
        yield StreamDelta(
            text="",
            done=True,
            metrics={"prompt_chars": sum(len(m.content) for m in messages), "completion_chars": len(buf)},
        )
