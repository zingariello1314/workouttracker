"""États réellement tenus en MA1. Les états futurs sont seulement nommés."""

from __future__ import annotations

from enum import Enum


class State(str, Enum):
    UNCONFIGURED = "unconfigured"
    INITIALIZING = "initializing"
    IDLE = "idle"
    ERROR = "error"
    STOPPING = "stopping"
    STOPPED = "stopped"


# Documentés pour les phases vocales et conversationnelles. Jamais émis en MA1.
FUTURE_STATES = (
    "listening",
    "transcribing",
    "reasoning",
    "tool",
    "generating",
    "speaking",
)

_ALLOWED: dict[State, frozenset[State]] = {
    State.UNCONFIGURED: frozenset({State.INITIALIZING}),
    State.INITIALIZING: frozenset({State.IDLE, State.ERROR, State.STOPPING}),
    State.IDLE: frozenset({State.ERROR, State.STOPPING}),
    State.ERROR: frozenset({State.STOPPING}),
    State.STOPPING: frozenset({State.STOPPED}),
    State.STOPPED: frozenset(),
}


class IllegalTransition(RuntimeError):
    pass


class Machine:
    def __init__(self, initial: State = State.UNCONFIGURED) -> None:
        self.state = initial

    def transition(self, target: State) -> State:
        if target not in _ALLOWED[self.state]:
            raise IllegalTransition(f"{self.state.value} -> {target.value}")
        previous = self.state
        self.state = target
        return previous
