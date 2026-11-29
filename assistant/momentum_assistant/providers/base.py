"""Interface provider indépendante d'Ollama."""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any, Iterator


@dataclass(frozen=True)
class ChatMessage:
    role: str  # system | user | assistant | tool
    content: str
    name: str | None = None
    tool_call_id: str | None = None


@dataclass
class StreamDelta:
    text: str = ""
    done: bool = False
    cancelled: bool = False
    error: str | None = None
    metrics: dict[str, Any] = field(default_factory=dict)
    raw: dict[str, Any] | None = None
    tool_calls: list[dict[str, Any]] = field(default_factory=list)
    thinking: str = ""


@dataclass(frozen=True)
class ProviderCapabilities:
    name: str
    streaming: bool
    tools: bool
    local_only: bool
    models: tuple[str, ...]
    details: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class GenerationParams:
    model: str
    temperature: float = 0.7
    top_p: float = 0.9
    num_ctx: int = 4096
    keep_alive: str = "5m"
    max_tokens: int | None = None
    # Qwen3.5/Ollama : thinking optionnel (None = défaut serveur/modèle)
    think: bool | None = None


class LLMProvider(ABC):
    """Contrat interne — aucune dépendance au format HTTP d'un fournisseur."""

    @abstractmethod
    def name(self) -> str: ...

    @abstractmethod
    def available(self) -> bool: ...

    @abstractmethod
    def capabilities(self) -> ProviderCapabilities: ...

    @abstractmethod
    def list_models(self) -> list[dict[str, Any]]: ...

    @abstractmethod
    def ensure_local(self, model: str) -> None:
        """Refuse les modèles distants / cloud."""

    @abstractmethod
    def generate_stream(
        self,
        messages: list[ChatMessage],
        params: GenerationParams,
        *,
        cancel_event,
    ) -> Iterator[StreamDelta]:
        """Produit des deltas réels. cancel_event est un threading.Event."""

    def unload(self, model: str) -> None:
        """Optionnel — libération côté moteur."""
        return None

    def preload(self, model: str, params: GenerationParams) -> None:
        return None
