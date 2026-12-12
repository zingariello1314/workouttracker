"""Session locale temporaire pour le lab Atmosphere (loopback).

Le token n'est jamais loggé. Stockage serveur : hash SHA-256.
Lecture seule (snapshot) reste possible avec Origin+loopback, mais
commandes / capture audio / prefer-session exigent le Bearer lab.
"""

from __future__ import annotations

import hashlib
import secrets
import time
from dataclasses import dataclass
from typing import Optional

from fastapi import Header, HTTPException, Request

TOKEN_TTL_S = 6 * 3600
_RATE: dict[str, list[float]] = {}


@dataclass
class LabSession:
    token_hash: str
    created_at: float
    expires_at: float
    control_allowed: bool = False
    audio_allowed: bool = False


_SESSION: Optional[LabSession] = None


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_lab_session() -> dict:
    global _SESSION
    token = secrets.token_urlsafe(32)
    now = time.time()
    _SESSION = LabSession(
        token_hash=_hash_token(token),
        created_at=now,
        expires_at=now + TOKEN_TTL_S,
    )
    return {
        "ok": True,
        "token": token,
        "expiresIn": TOKEN_TTL_S,
        "tokenType": "AtmosphereLab",
    }


def invalidate_lab_session() -> None:
    global _SESSION
    _SESSION = None


def get_session() -> Optional[LabSession]:
    global _SESSION
    if _SESSION is None:
        return None
    if time.time() > _SESSION.expires_at:
        _SESSION = None
        return None
    return _SESSION


def verify_lab_token(authorization: Optional[str], x_lab_token: Optional[str] = None) -> LabSession:
    raw = None
    if authorization and authorization.lower().startswith("bearer "):
        raw = authorization[7:].strip()
    elif x_lab_token:
        raw = x_lab_token.strip()
    if not raw:
        raise HTTPException(status_code=401, detail="jeton Atmosphere lab requis")
    sess = get_session()
    if sess is None:
        raise HTTPException(status_code=401, detail="session lab expirée ou absente")
    if not secrets.compare_digest(sess.token_hash, _hash_token(raw)):
        raise HTTPException(status_code=401, detail="jeton Atmosphere invalide")
    return sess


def require_control(sess: LabSession) -> None:
    if not sess.control_allowed:
        raise HTTPException(status_code=403, detail="consentement commandes requis")


def require_audio(sess: LabSession) -> None:
    if not sess.audio_allowed:
        raise HTTPException(status_code=403, detail="consentement audio requis")


def set_control_flag(allowed: bool) -> None:
    sess = get_session()
    if sess:
        sess.control_allowed = bool(allowed)


def set_audio_flag(allowed: bool) -> None:
    sess = get_session()
    if sess:
        sess.audio_allowed = bool(allowed)


def verify_ws_token(token: Optional[str]) -> Optional[LabSession]:
    """Vérifie un jeton WS sans lever HTTPException (retourne None si invalide)."""
    if not token:
        return None
    sess = get_session()
    if sess is None:
        return None
    if not secrets.compare_digest(sess.token_hash, _hash_token(token)):
        return None
    return sess


def rate_limit(request: Request, key: str, max_hits: int = 30, window_s: float = 60.0) -> None:
    host = (request.client.host if request.client else "unknown") or "unknown"
    bucket = f"{key}:{host}"
    now = time.time()
    hits = _RATE.get(bucket, [])
    hits = [t for t in hits if now - t < window_s]
    if len(hits) >= max_hits:
        raise HTTPException(status_code=429, detail="trop de requêtes Atmosphere")
    hits.append(now)
    _RATE[bucket] = hits
