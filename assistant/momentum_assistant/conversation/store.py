"""Conversations temporaires en mémoire processus (MA2)."""

from __future__ import annotations

import threading
import time
import uuid
from dataclasses import dataclass, field
from typing import Any, Literal

Role = Literal["system", "user", "assistant"]


@dataclass
class Message:
    id: str
    role: Role
    content: str
    created_at: float
    request_id: str | None = None
    status: str = "complete"  # complete | cancelled | error | streaming
    metrics: dict[str, Any] = field(default_factory=dict)


@dataclass
class Conversation:
    id: str
    created_at: float
    updated_at: float
    messages: list[Message] = field(default_factory=list)
    state: str = "idle"  # idle | generating | cancelled | error
    active_request_id: str | None = None
    # Empreinte session (sha256 tronquée) ou "master" — cloisonnement MA3-A verify
    owner_key: str | None = None

    def public(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "createdAt": self.created_at,
            "updatedAt": self.updated_at,
            "state": self.state,
            "messageCount": len(self.messages),
            "activeRequestId": self.active_request_id,
            "owned": bool(self.owner_key),
            "messages": [
                {
                    "id": m.id,
                    "role": m.role,
                    "content": m.content,
                    "createdAt": m.created_at,
                    "requestId": m.request_id,
                    "status": m.status,
                }
                for m in self.messages
                if m.role != "system"
            ],
        }


class ConversationStore:
    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._items: dict[str, Conversation] = {}

    def create(self, *, owner_key: str | None = None) -> Conversation:
        now = time.time()
        conv = Conversation(
            id=uuid.uuid4().hex,
            created_at=now,
            updated_at=now,
            owner_key=owner_key,
        )
        with self._lock:
            self._items[conv.id] = conv
        return conv

    def get(self, conversation_id: str) -> Conversation | None:
        with self._lock:
            return self._items.get(conversation_id)

    def reset(self, conversation_id: str) -> Conversation | None:
        with self._lock:
            conv = self._items.get(conversation_id)
            if not conv:
                return None
            conv.messages = [m for m in conv.messages if m.role == "system"]
            conv.state = "idle"
            conv.active_request_id = None
            conv.updated_at = time.time()
            return conv

    def list_ids(self) -> list[str]:
        with self._lock:
            return list(self._items.keys())

    def clear_all(self) -> None:
        with self._lock:
            self._items.clear()
