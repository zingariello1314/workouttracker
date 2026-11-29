"""Bornage du contexte conversationnel."""

from __future__ import annotations

from ..providers.base import ChatMessage
from .store import Conversation, Message


def build_messages(
    conversation: Conversation,
    *,
    system_prompt: str,
    max_messages: int,
    max_chars: int,
) -> list[ChatMessage]:
    """Conserve le system prompt + les N derniers tours user/assistant bornés en taille."""
    out: list[ChatMessage] = [ChatMessage(role="system", content=system_prompt)]
    history = [m for m in conversation.messages if m.role in {"user", "assistant"}]
    # Garder les plus récents.
    selected: list[Message] = []
    chars = 0
    for msg in reversed(history):
        if len(selected) >= max_messages:
            break
        if chars + len(msg.content) > max_chars and selected:
            break
        selected.append(msg)
        chars += len(msg.content)
    selected.reverse()
    for msg in selected:
        out.append(ChatMessage(role=msg.role, content=msg.content))
    return out
