"""Enveloppe de protocole v1, et noms réservés pour les phases suivantes."""

from __future__ import annotations

import re
import uuid
from datetime import datetime, timezone
from typing import Any

PROTOCOL = "momentum.assistant.v1"
PROTOCOL_VERSION = 1
COMPATIBLE_VERSIONS = (1,)

# Implémentés par le serveur (MA1 + MA2 conversation).
IMPLEMENTED_TYPES = (
    "health",
    "status",
    "diagnostics",
    "shutdown",
    "token.rotate",
    "error",
    "text.delta",
    "text.done",
    "cancel",
    "state",
    "progress",
    "conversation.created",
    "conversation.info",
    "provider.status",
)

# Présents dans le contrat pour ne pas casser les clients futurs, sans traitement.
RESERVED_TYPES = (
    "transcript",
    "tool.call",
    "tool.result",
    "confirmation.request",
    "confirmation.response",
    "speech",
    "notice",
)

_ID = re.compile(r"^[A-Za-z0-9._:-]{1,80}$")


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def clean_id(value: str | None) -> str | None:
    if value is None:
        return None
    text = value.strip()
    if not _ID.fullmatch(text):
        return None
    return text


def new_request_id() -> str:
    return uuid.uuid4().hex


def envelope(
    message_type: str,
    *,
    ok: bool,
    request_id: str,
    result: dict[str, Any] | None = None,
    error: dict[str, Any] | None = None,
    session_id: str | None = None,
    conversation_id: str | None = None,
) -> dict[str, Any]:
    return {
        "protocol": PROTOCOL,
        "protocolVersion": PROTOCOL_VERSION,
        "compatible": list(COMPATIBLE_VERSIONS),
        "requestId": request_id,
        "sessionId": session_id,
        "conversationId": conversation_id,
        "type": message_type,
        "timestamp": now_iso(),
        "ok": ok,
        "result": result if ok else None,
        "error": error if not ok else None,
    }


def error_body(code: str, message: str, *, retryable: bool = False) -> dict[str, Any]:
    return {"code": code, "message": message, "retryable": retryable}
