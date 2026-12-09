"""Appairage navigateur — code temporaire à usage unique (MA3-A / MA3 bis).

Le jeton maître reste dans le fichier ACL local (CLI / superviseur).
Le navigateur reçoit uniquement un jeton de session distinct après redeem.
L'identité durable (compte Momentum) est liée au challenge par le pont hôte authentifié.
"""

from __future__ import annotations

import secrets
import threading
import time
from dataclasses import dataclass


@dataclass
class PairChallenge:
    code: str
    created_at: float
    expires_at: float
    consumed: bool = False
    durable_owner_id: str | None = None


@dataclass
class BrowserSession:
    token: str
    created_at: float
    expires_at: float
    origin: str
    revoked: bool = False
    label: str = "browser"
    durable_owner_id: str | None = None


class PairingStore:
    """Codes one-shot + sessions navigateur en mémoire processus."""

    def __init__(
        self,
        *,
        code_ttl_s: float = 60.0,
        session_ttl_s: float = 12 * 3600.0,
        max_attempts_per_window: int = 8,
        attempt_window_s: float = 60.0,
    ) -> None:
        self._lock = threading.RLock()
        self._challenge: PairChallenge | None = None
        self._sessions: dict[str, BrowserSession] = {}
        self._attempts: list[float] = []
        self.code_ttl_s = code_ttl_s
        self.session_ttl_s = session_ttl_s
        self.max_attempts = max_attempts_per_window
        self.attempt_window_s = attempt_window_s

    def create_challenge(self, *, durable_owner_id: str | None = None) -> dict:
        with self._lock:
            now = time.time()
            code = f"{secrets.randbelow(1_000_000):06d}"
            self._challenge = PairChallenge(
                code=code,
                created_at=now,
                expires_at=now + self.code_ttl_s,
                durable_owner_id=str(durable_owner_id) if durable_owner_id else None,
            )
            return {
                "code": code,
                "expiresInSeconds": int(self.code_ttl_s),
                "expiresAt": self._challenge.expires_at,
                "durableOwnerBound": bool(durable_owner_id),
            }

    def _prune_attempts(self, now: float) -> None:
        cutoff = now - self.attempt_window_s
        self._attempts = [t for t in self._attempts if t >= cutoff]

    def redeem(self, code: str, *, origin: str) -> tuple[dict | None, str | None]:
        """Retourne (session_public, error_code)."""
        with self._lock:
            now = time.time()
            self._prune_attempts(now)
            if len(self._attempts) >= self.max_attempts:
                return None, "pair_rate_limited"
            self._attempts.append(now)

            ch = self._challenge
            if ch is None:
                return None, "pair_no_challenge"
            if ch.consumed:
                return None, "pair_code_used"
            if now > ch.expires_at:
                return None, "pair_code_expired"
            if not secrets.compare_digest(ch.code, str(code).strip()):
                return None, "pair_code_invalid"

            ch.consumed = True
            token = secrets.token_urlsafe(32)
            session = BrowserSession(
                token=token,
                created_at=now,
                expires_at=now + self.session_ttl_s,
                origin=origin,
                durable_owner_id=ch.durable_owner_id,
            )
            self._sessions[token] = session
            return {
                "sessionToken": token,
                "expiresInSeconds": int(self.session_ttl_s),
                "expiresAt": session.expires_at,
                "origin": origin,
                "kind": "browser_session",
                "durableOwnerBound": bool(session.durable_owner_id),
            }, None

    def validate_session(self, token: str, *, origin: str | None) -> bool:
        with self._lock:
            sess = self._sessions.get(token)
            if sess is None or sess.revoked:
                return False
            if time.time() > sess.expires_at:
                return False
            if origin and sess.origin != origin:
                return False
            return True

    def get_session(self, token: str) -> BrowserSession | None:
        with self._lock:
            sess = self._sessions.get(token)
            if sess is None or sess.revoked:
                return None
            if time.time() > sess.expires_at:
                return None
            return sess

    def durable_owner_id(self, token: str) -> str | None:
        sess = self.get_session(token)
        return sess.durable_owner_id if sess else None

    def revoke(self, token: str) -> bool:
        with self._lock:
            sess = self._sessions.get(token)
            if not sess:
                return False
            sess.revoked = True
            return True

    def revoke_all(self) -> int:
        with self._lock:
            n = 0
            for sess in self._sessions.values():
                if not sess.revoked:
                    sess.revoked = True
                    n += 1
            return n

    def list_public(self) -> list[dict]:
        with self._lock:
            now = time.time()
            out = []
            for sess in self._sessions.values():
                out.append(
                    {
                        "origin": sess.origin,
                        "createdAt": sess.created_at,
                        "expiresAt": sess.expires_at,
                        "revoked": sess.revoked,
                        "expired": now > sess.expires_at,
                        "label": sess.label,
                        "durableOwnerBound": bool(sess.durable_owner_id),
                    }
                )
            return out
