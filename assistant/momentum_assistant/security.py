"""Validation des requêtes locales. Le loopback n'est pas une authentification."""

from __future__ import annotations

import hashlib
from urllib.parse import urlsplit

from .tokenstore import tokens_match


def session_owner_key(session_token: str) -> str:
    """Empreinte stable d'une session — jamais le jeton brut stocké sur la conversation."""
    return hashlib.sha256(session_token.encode("utf-8")).hexdigest()[:32]

_LOCAL_HOSTS = frozenset({"127.0.0.1", "localhost", "::1"})


def host_allowed(host_header: str | None) -> bool:
    if not host_header:
        return False
    value = host_header.strip().lower()
    if value.startswith("["):
        name = value[1:value.find("]")] if "]" in value else value[1:]
    elif value.count(":") == 1:
        name = value.rsplit(":", 1)[0]
    else:
        # IPv6 brut ou nom sans port
        name = value.split("%", 1)[0]
        if ":" in name and name not in {"::1"}:
            # Host avec plusieurs « : » hors forme [ipv6]:port : refuser.
            if not value.startswith("["):
                return False
    return name in _LOCAL_HOSTS


def has_proxy_headers(headers: dict[str, str]) -> bool:
    lowered = {k.lower(): v for k, v in headers.items()}
    for name in (
        "x-forwarded-for",
        "x-forwarded-host",
        "x-forwarded-proto",
        "forwarded",
        "x-real-ip",
    ):
        if name in lowered and lowered[name].strip():
            return True
    return False


def classify_client(headers: dict[str, str]) -> str:
    """browser | cli. Origin présent ⇒ navigateur. Origin absent ⇒ CLI locale."""
    origin = headers.get("Origin") or headers.get("origin")
    if origin is None or origin == "":
        return "cli"
    return "browser"


def origin_allowed(origin: str | None, allowlist: tuple[str, ...]) -> bool:
    if origin is None or origin == "":
        return False
    if origin == "null":
        return False
    if not allowlist:
        return False
    parts = urlsplit(origin)
    if parts.scheme not in {"http", "https"}:
        return False
    if not parts.hostname or parts.port is None:
        return False
    if parts.path != "" or parts.query or parts.fragment:
        return False
    canonical = f"{parts.scheme}://{parts.hostname}:{parts.port}"
    if origin != canonical:
        return False
    return canonical in allowlist


def extract_bearer(authorization: str | None) -> str | None:
    if not authorization:
        return None
    parts = authorization.strip().split(None, 1)
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    token = parts[1].strip()
    return token or None


def authorize(authorization: str | None, expected: str) -> bool:
    presented = extract_bearer(authorization)
    if presented is None:
        return False
    return tokens_match(presented, expected)


def authorize_master_or_session(
    authorization: str | None,
    *,
    master: str,
    pairing_store,
    origin: str | None,
) -> tuple[bool, str]:
    """Retourne (ok, principal) où principal ∈ {master, session, none}."""
    presented = extract_bearer(authorization)
    if presented is None:
        return False, "none"
    if tokens_match(presented, master):
        return True, "master"
    if pairing_store is not None and pairing_store.validate_session(presented, origin=origin):
        return True, "session"
    return False, "none"
