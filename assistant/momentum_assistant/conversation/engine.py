"""Moteur conversationnel MA2 — une génération active à la fois."""

from __future__ import annotations

import threading
import time
import uuid
from typing import Any, Callable, Iterator

from ..ai_config import AIConfig
from ..prompts import get_system_prompt
from ..providers.base import GenerationParams, LLMProvider, StreamDelta
from ..providers.errors import GenerationCancelled, ProviderError, ServiceBusy
from .context import build_messages
from .store import Conversation, ConversationStore, Message


EventSink = Callable[[dict[str, Any]], None]


class ConversationEngine:
    def __init__(self, provider: LLMProvider, ai: AIConfig) -> None:
        self.provider = provider
        self.ai = ai
        self.store = ConversationStore()
        self._gen_lock = threading.Lock()
        self._cancel = threading.Event()
        self._active_request_id: str | None = None
        self._active_conversation_id: str | None = None
        self._metrics: dict[str, Any] = {
            "generations": 0,
            "cancellations": 0,
            "errors": 0,
            "lastGeneration": None,
        }

    def create_conversation(self, *, owner_key: str | None = None) -> Conversation:
        conv = self.store.create(owner_key=owner_key)
        # System prompt stocké pour traçabilité interne ; non exposé tel quel si besoin.
        conv.messages.append(
            Message(
                id=uuid.uuid4().hex,
                role="system",
                content=get_system_prompt(self.ai.system_prompt_id),
                created_at=time.time(),
                status="complete",
            )
        )
        return conv

    def can_access(self, conversation_id: str, *, principal: str, owner_key: str | None) -> bool:
        """Master voit tout ; une session ne voit que ses conversations."""
        conv = self.store.get(conversation_id)
        if conv is None:
            return False
        if principal == "master":
            return True
        if principal != "session":
            return False
        if not conv.owner_key:
            # Conversations legacy sans owner : accessibles au master uniquement
            return False
        return conv.owner_key == owner_key

    def provider_status(self) -> dict[str, Any]:
        caps = None
        available = False
        error = None
        try:
            available = self.provider.available()
            caps = self.provider.capabilities()
        except ProviderError as exc:
            error = {"code": exc.code, "message": str(exc)}
        return {
            "provider": self.provider.name(),
            "available": available,
            "modelConfigured": self.ai.model,
            "localOnly": True,
            "momentumDataAccess": False,
            "capabilities": None
            if caps is None
            else {
                "streaming": caps.streaming,
                "tools": caps.tools,
                "localOnly": caps.local_only,
                "models": list(caps.models),
                "details": caps.details,
            },
            "error": error,
            "activeGeneration": self._active_request_id is not None,
            "metrics": dict(self._metrics),
        }

    def cancel(self, request_id: str | None = None) -> dict[str, Any]:
        if self._active_request_id is None:
            return {"cancelled": False, "reason": "aucune génération active"}
        if request_id and request_id != self._active_request_id:
            return {"cancelled": False, "reason": "requestId non actif"}
        self._cancel.set()
        self._metrics["cancellations"] += 1
        return {"cancelled": True, "requestId": self._active_request_id}

    def stream_chat(
        self,
        conversation_id: str,
        user_text: str,
        *,
        request_id: str,
    ) -> Iterator[dict[str, Any]]:
        """Produit des enveloppes protocolaires text.delta / text.done / error / cancel / state."""
        from .. import protocol

        conv = self.store.get(conversation_id)
        if conv is None:
            yield protocol.envelope(
                "error",
                ok=False,
                request_id=request_id,
                conversation_id=conversation_id,
                error=protocol.error_body("not_found", "conversation inconnue"),
            )
            return

        if not self._gen_lock.acquire(blocking=False):
            yield protocol.envelope(
                "error",
                ok=False,
                request_id=request_id,
                conversation_id=conversation_id,
                error=protocol.error_body("busy", "génération déjà en cours", retryable=True),
            )
            return

        self._cancel.clear()
        self._active_request_id = request_id
        self._active_conversation_id = conversation_id
        conv.state = "generating"
        conv.active_request_id = request_id
        started = time.monotonic()

        user_msg = Message(
            id=uuid.uuid4().hex,
            role="user",
            content=user_text,
            created_at=time.time(),
            request_id=request_id,
            status="complete",
        )
        assistant_msg = Message(
            id=uuid.uuid4().hex,
            role="assistant",
            content="",
            created_at=time.time(),
            request_id=request_id,
            status="streaming",
        )
        conv.messages.append(user_msg)
        conv.messages.append(assistant_msg)
        conv.updated_at = time.time()

        yield protocol.envelope(
            "state",
            ok=True,
            request_id=request_id,
            conversation_id=conversation_id,
            result={"state": "generating", "model": self.ai.model, "provider": self.provider.name()},
        )

        params = GenerationParams(
            model=self.ai.model,
            temperature=self.ai.temperature,
            top_p=self.ai.top_p,
            num_ctx=self.ai.num_ctx,
            keep_alive=self.ai.keep_alive,
            think=getattr(self.ai, "think", False),
        )
        messages = build_messages(
            conv,
            system_prompt=get_system_prompt(self.ai.system_prompt_id),
            max_messages=self.ai.max_history_messages,
            max_chars=self.ai.max_history_chars,
        )
        # Le message assistant vide courant n'est pas encore dans l'historique utile.
        messages = [m for m in messages if not (m.role == "assistant" and m.content == "")]

        full = ""
        cancelled = False
        err_payload = None
        metrics: dict[str, Any] = {}
        try:
            for delta in self.provider.generate_stream(messages, params, cancel_event=self._cancel):
                if self._cancel.is_set() or delta.cancelled:
                    cancelled = True
                    break
                if delta.text:
                    full += delta.text
                    assistant_msg.content = full
                    yield protocol.envelope(
                        "text.delta",
                        ok=True,
                        request_id=request_id,
                        conversation_id=conversation_id,
                        result={"text": delta.text, "messageId": assistant_msg.id},
                    )
                if delta.done and not delta.cancelled:
                    metrics = dict(delta.metrics or {})
                    break
        except GenerationCancelled:
            cancelled = True
        except ProviderError as exc:
            err_payload = protocol.error_body(exc.code, str(exc), retryable=exc.retryable)
            self._metrics["errors"] += 1
        except Exception as exc:  # noqa: BLE001
            err_payload = protocol.error_body("internal", str(exc), retryable=False)
            self._metrics["errors"] += 1
        finally:
            elapsed_ms = int((time.monotonic() - started) * 1000)
            metrics["elapsedMs"] = elapsed_ms
            if cancelled:
                assistant_msg.status = "cancelled"
                assistant_msg.content = full
                conv.state = "idle"
                yield protocol.envelope(
                    "cancel",
                    ok=True,
                    request_id=request_id,
                    conversation_id=conversation_id,
                    result={
                        "partial": True,
                        "text": full,
                        "messageId": assistant_msg.id,
                        "metrics": metrics,
                    },
                )
            elif err_payload:
                assistant_msg.status = "error"
                assistant_msg.content = full
                conv.state = "error"
                yield protocol.envelope(
                    "error",
                    ok=False,
                    request_id=request_id,
                    conversation_id=conversation_id,
                    error=err_payload,
                )
            else:
                assistant_msg.status = "complete"
                assistant_msg.content = full
                assistant_msg.metrics = metrics
                conv.state = "idle"
                yield protocol.envelope(
                    "text.done",
                    ok=True,
                    request_id=request_id,
                    conversation_id=conversation_id,
                    result={
                        "text": full,
                        "messageId": assistant_msg.id,
                        "metrics": metrics,
                        "model": self.ai.model,
                        "provider": self.provider.name(),
                    },
                )
            conv.active_request_id = None
            conv.updated_at = time.time()
            self._metrics["generations"] += 1
            self._metrics["lastGeneration"] = {
                "requestId": request_id,
                "conversationId": conversation_id,
                "elapsedMs": elapsed_ms,
                "cancelled": cancelled,
                "error": bool(err_payload),
                "chars": len(full),
            }
            self._active_request_id = None
            self._active_conversation_id = None
            self._cancel.clear()
            self._gen_lock.release()
