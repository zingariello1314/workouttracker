"""Événements opérationnels bornés — pas de secrets ni conversations privées."""

from __future__ import annotations

import threading
import time
import uuid
from typing import Any


class OperationEventLog:
    def __init__(self, *, capacity: int = 200) -> None:
        self._lock = threading.RLock()
        self._items: list[dict[str, Any]] = []
        self.capacity = capacity

    def emit(
        self,
        event_type: str,
        *,
        source: str,
        status: str = "ok",
        operation_id: str | None = None,
        generation_id: str | None = None,
        conversation_id: str | None = None,
        work_id: str | None = None,
        model: str | None = None,
        duration_ms: int | None = None,
        error_code: str | None = None,
        protocol_version: int | None = None,
    ) -> dict[str, Any]:
        evt = {
            "eventId": uuid.uuid4().hex,
            "operationId": operation_id or uuid.uuid4().hex,
            "generationId": generation_id,
            "conversationId": conversation_id,
            "workId": work_id,
            "type": event_type,
            "source": source,
            "timestamp": time.time(),
            "status": status,
            "durationMs": duration_ms,
            "model": model,
            "errorCode": error_code,
            "protocolVersion": protocol_version,
        }
        with self._lock:
            self._items.append(evt)
            if len(self._items) > self.capacity:
                self._items = self._items[-self.capacity :]
        return evt

    def list_recent(self, limit: int = 50) -> list[dict[str, Any]]:
        with self._lock:
            return list(self._items[-limit:])
