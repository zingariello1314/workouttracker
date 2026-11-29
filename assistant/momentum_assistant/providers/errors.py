"""Erreurs typées du connecteur d'intelligence (MA2)."""

from __future__ import annotations


class ProviderError(Exception):
    code = "provider_error"
    retryable = False

    def __init__(self, message: str, *, code: str | None = None, retryable: bool | None = None):
        super().__init__(message)
        if code:
            self.code = code
        if retryable is not None:
            self.retryable = retryable


class OllamaAbsent(ProviderError):
    code = "ollama_absent"


class OllamaStopped(ProviderError):
    code = "ollama_stopped"
    retryable = True


class ModelMissing(ProviderError):
    code = "model_missing"


class ModelIncompatible(ProviderError):
    code = "model_incompatible"


class RemoteModelForbidden(ProviderError):
    code = "remote_model_forbidden"


class InvalidProviderConfig(ProviderError):
    code = "invalid_provider_config"


class InsufficientMemory(ProviderError):
    code = "insufficient_memory"
    retryable = True


class GenerationTimeout(ProviderError):
    code = "timeout"
    retryable = True


class GenerationCancelled(ProviderError):
    code = "cancelled"


class MalformedResponse(ProviderError):
    code = "malformed_response"


class IncompleteStream(ProviderError):
    code = "incomplete_stream"


class ProtocolError(ProviderError):
    code = "protocol_error"


class ServiceBusy(ProviderError):
    code = "busy"
    retryable = True


class ConnectorUnavailable(ProviderError):
    code = "connector_unavailable"
    retryable = True
