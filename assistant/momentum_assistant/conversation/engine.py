"""Moteur conversationnel MA2 — une génération active à la fois."""

from __future__ import annotations

import threading
import time
import uuid
from typing import Any, Callable, Iterator

from ..ai_config import AIConfig
from ..prompts import compose_system_prompt, get_system_prompt
from ..providers.base import GenerationParams, LLMProvider, StreamDelta
from ..providers.errors import GenerationCancelled, ProviderError, ServiceBusy
from .context import build_messages
from .store import Conversation, ConversationStore, Message


EventSink = Callable[[dict[str, Any]], None]


class ConversationEngine:
    def __init__(self, provider: LLMProvider, ai: AIConfig, *, works_store: Any | None = None) -> None:
        self.provider = provider
        self.ai = ai
        self.store = ConversationStore()
        self.works = works_store
        self._gen_lock = threading.Lock()
        self._cancel = threading.Event()
        self._active_request_id: str | None = None
        self._active_conversation_id: str | None = None
        self._checkpoint_chars = 0
        self._metrics: dict[str, Any] = {
            "generations": 0,
            "cancellations": 0,
            "errors": 0,
            "lastGeneration": None,
        }
        if self.works is not None:
            try:
                n = self.works.mark_streaming_uncertain_on_startup()
                if n:
                    self._metrics["recoveredUncertainMessages"] = n
            except Exception:  # noqa: BLE001
                pass

    def create_conversation(
        self,
        *,
        owner_key: str | None = None,
        owner_id: str | None = None,
        title: str = "Nouvelle conversation",
    ) -> Conversation:
        work_id = None
        conversation_id = None
        if self.works is not None and owner_id:
            work = self.works.create_work(owner_id=owner_id, title=title)
            work_id = work["id"]
            conversation_id = work["primary_conversation_id"]
        conv = self.store.create(
            owner_key=owner_key,
            owner_id=owner_id,
            work_id=work_id,
            conversation_id=conversation_id,
        )
        system_content = get_system_prompt(self.ai.system_prompt_id)
        # System prompt stocké pour traçabilité interne ; non exposé tel quel si besoin.
        conv.messages.append(
            Message(
                id=uuid.uuid4().hex,
                role="system",
                content=system_content,
                created_at=time.time(),
                status="complete",
            )
        )
        if self.works is not None and owner_id and conversation_id:
            try:
                self.works.append_message(
                    conversation_id=conversation_id,
                    owner_id=owner_id,
                    role="system",
                    content=system_content,
                    status="complete",
                )
            except Exception:  # noqa: BLE001
                pass
        return conv

    def can_access(
        self,
        conversation_id: str,
        *,
        principal: str,
        owner_key: str | None,
        owner_id: str | None = None,
    ) -> bool:
        """Master voit tout ; une session ne voit que ses conversations (owner durable prioritaire)."""
        conv = self.store.get(conversation_id)
        if conv is None and self.works is not None and owner_id:
            # Hydratation depuis SQLite si absente de la mémoire processus.
            self.hydrate_conversation(conversation_id, owner_id=owner_id)
            conv = self.store.get(conversation_id)
        if conv is None:
            return False
        if principal == "master":
            return True
        if principal != "session":
            return False
        if conv.owner_id and owner_id:
            return conv.owner_id == owner_id
        if not conv.owner_key:
            return False
        return conv.owner_key == owner_key

    def hydrate_conversation(self, conversation_id: str, *, owner_id: str) -> Conversation | None:
        if self.works is None:
            return None
        row = self.works.get_conversation(conversation_id, owner_id=owner_id)
        if not row:
            return None
        msgs = self.works.list_messages(conversation_id, owner_id=owner_id, limit=500, include_system=True)
        conv = Conversation(
            id=conversation_id,
            created_at=row["created_at"],
            updated_at=row["updated_at"],
            state=row["state"],
            active_request_id=row["active_request_id"],
            owner_id=owner_id,
            owner_key=None,
            work_id=row["work_id"],
            messages=[
                Message(
                    id=m["id"],
                    role=m["role"],  # type: ignore[arg-type]
                    content=m["content"],
                    created_at=m["createdAt"],
                    request_id=m.get("requestId"),
                    status=m["status"],
                )
                for m in msgs
            ],
        )
        self.store.put(conv)
        return conv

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
        transport_closed = False
        abort = getattr(self.provider, "abort_active", None)
        if callable(abort):
            try:
                transport_closed = bool(abort())
            except Exception:  # noqa: BLE001
                transport_closed = False
        self._metrics["cancellations"] += 1
        return {
            "cancelled": True,
            "requestId": self._active_request_id,
            "transportClosed": transport_closed,
            "inferenceAbortProven": False,
        }

    def stream_chat(
        self,
        conversation_id: str,
        user_text: str,
        *,
        request_id: str,
        presentation_style: str | None = None,
        personality_revision: str | None = None,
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

        # Idempotence applicative (même requestId) : une seule occurrence durable.
        prior_user = next(
            (m for m in conv.messages if m.role == "user" and m.request_id == request_id),
            None,
        )
        if prior_user is None and self.works is not None and conv.owner_id:
            try:
                prior_user_row = self.works.find_user_message_by_request_id(
                    conversation_id=conversation_id,
                    owner_id=conv.owner_id,
                    request_id=request_id,
                )
            except Exception:  # noqa: BLE001
                prior_user_row = None
            if prior_user_row:
                prior_user = Message(
                    id=str(prior_user_row.get("id") or ""),
                    role="user",
                    content=str(prior_user_row.get("content") or ""),
                    created_at=float(prior_user_row.get("createdAt") or time.time()),
                    request_id=request_id,
                    status=str(prior_user_row.get("status") or "complete"),
                )
        if prior_user is not None:
            if (prior_user.content or "") != (user_text or ""):
                yield protocol.envelope(
                    "error",
                    ok=False,
                    request_id=request_id,
                    conversation_id=conversation_id,
                    error=protocol.error_body(
                        "idempotency_conflict",
                        "même requestId avec contenu différent",
                        retryable=False,
                    ),
                )
                return
            prior_asst = next(
                (
                    m
                    for m in reversed(conv.messages)
                    if m.role == "assistant" and m.request_id == request_id
                ),
                None,
            )
            yield protocol.envelope(
                "state",
                ok=True,
                request_id=request_id,
                conversation_id=conversation_id,
                result={
                    "state": "idle",
                    "idempotentReplay": True,
                    "model": self.ai.model,
                    "provider": self.provider.name(),
                },
            )
            yield protocol.envelope(
                "text.done",
                ok=True,
                request_id=request_id,
                conversation_id=conversation_id,
                result={
                    "text": (prior_asst.content if prior_asst else ""),
                    "idempotentReplay": True,
                    "userMessageId": prior_user.id,
                },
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
        generation_id = uuid.uuid4().hex
        self._checkpoint_chars = 0
        self._persist_user_and_start(
            conv,
            user_msg=user_msg,
            assistant_msg=assistant_msg,
            request_id=request_id,
            generation_id=generation_id,
        )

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
        system_prompt = compose_system_prompt(
            self.ai.system_prompt_id,
            presentation_style=presentation_style,
        )
        messages = build_messages(
            conv,
            system_prompt=system_prompt,
            max_messages=self.ai.max_history_messages,
            max_chars=self.ai.max_history_chars,
        )
        # Le message assistant vide courant n'est pas encore dans l'historique utile.
        messages = [m for m in messages if not (m.role == "assistant" and m.content == "")]
        full = ""
        cancelled = False
        err_payload = None
        metrics: dict[str, Any] = {}
        terminal: dict[str, Any] | None = None
        if personality_revision:
            metrics["personalityRevision"] = str(personality_revision)[:200]
        try:
            for delta in self.provider.generate_stream(messages, params, cancel_event=self._cancel):
                if self._cancel.is_set() or delta.cancelled:
                    cancelled = True
                    break
                if delta.text:
                    full += delta.text
                    assistant_msg.content = full
                    if len(full) - self._checkpoint_chars >= 280:
                        self._checkpoint_assistant(conv, assistant_msg)
                        self._checkpoint_chars = len(full)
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
        except GeneratorExit:
            # Client a abandonné le générateur (BrokenPipe / close) — ne jamais
            # yield ici : un yield dans finally bloquait _gen_lock (busy permanent).
            cancelled = True
            raise
        finally:
            # Libération synchrone AVANT tout yield terminal.
            elapsed_ms = int((time.monotonic() - started) * 1000)
            metrics["elapsedMs"] = elapsed_ms
            if cancelled:
                assistant_msg.status = "cancelled"
                assistant_msg.content = full
                conv.state = "idle"
                terminal = protocol.envelope(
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
                terminal = protocol.envelope(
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
                terminal = protocol.envelope(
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
            self._persist_finalize(
                conv,
                assistant_msg=assistant_msg,
                generation_id=generation_id,
                status=assistant_msg.status,
                error=err_payload,
            )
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
            try:
                self._gen_lock.release()
            except RuntimeError:
                pass

        if terminal is not None:
            yield terminal

    def _persist_user_and_start(
        self,
        conv: Conversation,
        *,
        user_msg: Message,
        assistant_msg: Message,
        request_id: str,
        generation_id: str,
    ) -> None:
        if self.works is None or not conv.owner_id:
            return
        try:
            self.works.append_message(
                conversation_id=conv.id,
                owner_id=conv.owner_id,
                role="user",
                content=user_msg.content,
                status="complete",
                request_id=request_id,
                message_id=user_msg.id,
                generation_id=generation_id,
            )
            self.works.append_message(
                conversation_id=conv.id,
                owner_id=conv.owner_id,
                role="assistant",
                content="",
                status="streaming",
                request_id=request_id,
                message_id=assistant_msg.id,
                generation_id=generation_id,
            )
            self.works.create_generation(
                id=generation_id,
                request_id=request_id,
                conversation_id=conv.id,
                owner_id=conv.owner_id,
                user_message_id=user_msg.id,
                assistant_message_id=assistant_msg.id,
                model=self.ai.model,
                status="streaming",
            )
        except Exception:  # noqa: BLE001
            pass

    def _checkpoint_assistant(self, conv: Conversation, assistant_msg: Message) -> None:
        if self.works is None or not conv.owner_id:
            return
        try:
            self.works.update_message_content(
                assistant_msg.id,
                owner_id=conv.owner_id,
                content=assistant_msg.content,
                status="streaming",
            )
        except Exception:  # noqa: BLE001
            pass

    def _persist_finalize(
        self,
        conv: Conversation,
        *,
        assistant_msg: Message,
        generation_id: str,
        status: str,
        error: dict | None,
    ) -> None:
        if self.works is None or not conv.owner_id:
            return
        try:
            self.works.update_message_content(
                assistant_msg.id,
                owner_id=conv.owner_id,
                content=assistant_msg.content,
                status=status,
            )
            self.works.finalize_generation(
                generation_id,
                owner_id=conv.owner_id,
                status=status,
                error=error,
            )
        except Exception:  # noqa: BLE001
            pass
