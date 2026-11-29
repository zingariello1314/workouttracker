"""Providers d'intelligence — interface + Ollama + factice."""

from .base import ChatMessage, GenerationParams, LLMProvider, ProviderCapabilities, StreamDelta
from .errors import ProviderError
from .fake import FakeProvider
from .ollama_http import OllamaProvider, assert_loopback_base

__all__ = [
    "ChatMessage",
    "GenerationParams",
    "LLMProvider",
    "ProviderCapabilities",
    "StreamDelta",
    "ProviderError",
    "FakeProvider",
    "OllamaProvider",
    "assert_loopback_base",
]
