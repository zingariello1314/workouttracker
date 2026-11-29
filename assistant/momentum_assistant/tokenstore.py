"""Jeton local. Le navigateur ne peut pas lire ce fichier : voir le rapport MA1."""

from __future__ import annotations

import hashlib
import hmac
import secrets
import subprocess
import sys
from pathlib import Path

from .atomic import atomic_write_bytes

_TOKEN_BYTES = 32


class TokenError(Exception):
    pass


class TokenUnreadable(TokenError):
    pass


def generate_token() -> str:
    return secrets.token_urlsafe(_TOKEN_BYTES)


def _valid_token_text(text: str) -> bool:
    if not text or any(ch.isspace() for ch in text):
        return False
    return all(32 < ord(ch) < 127 for ch in text)


def read_token(path: Path) -> str:
    try:
        text = path.read_text(encoding="utf-8")
    except FileNotFoundError:
        raise
    except OSError as exc:
        raise TokenUnreadable("jeton illisible") from exc
    text = text.strip("\ufeff").strip()
    if not _valid_token_text(text):
        raise TokenUnreadable("jeton illisible")
    return text


def restrict_to_current_user(path: Path) -> None:
    """Retire l'héritage et n'accorde la lecture/écriture qu'à l'utilisateur courant.

    Un administrateur ou un programme du même utilisateur peut toujours lire le
    fichier. Ce n'est pas une protection contre un logiciel malveillant local.
    """
    if sys.platform != "win32":
        raise TokenError("ACL Windows indisponible")
    user = subprocess.check_output(["whoami"], text=True).strip()
    if not user or any(ch in user for ch in "\r\n\"'"):
        raise TokenError("identité Windows inutilisable")
    base = ["icacls", str(path), "/inheritance:r", "/grant:r", f"{user}:(R,W)", "/q"]
    completed = subprocess.run(base, capture_output=True, text=True)
    if completed.returncode != 0:
        raise TokenError("ACL non appliquée")
    # Retrait best-effort des groupes courants. L'échec d'un nom absent est ignoré.
    for group in (
        "Everyone",
        "Tout le monde",
        "Users",
        "Utilisateurs",
        "BUILTIN\\Users",
        "BUILTIN\\Utilisateurs",
        "Authenticated Users",
        "Utilisateurs authentifiés",
        "NT AUTHORITY\\Authenticated Users",
        "AUTORITE NT\\Utilisateurs authentifiés",
    ):
        subprocess.run(
            ["icacls", str(path), "/remove", group, "/q"],
            capture_output=True,
            text=True,
        )


def write_token(path: Path, token: str) -> None:
    if not _valid_token_text(token):
        raise TokenError("jeton refusé")
    if path.exists():
        read_token(path)
    atomic_write_bytes(path, token.encode("utf-8"))
    try:
        restrict_to_current_user(path)
    except Exception:
        try:
            path.unlink()
        except OSError:
            pass
        raise


def ensure_token(path: Path) -> str:
    if path.exists():
        return read_token(path)
    token = generate_token()
    write_token(path, token)
    return token


def rotate_token(path: Path) -> str:
    """Remplace le jeton. L'ancien n'est pas conservé."""
    if path.exists():
        read_token(path)
    token = generate_token()
    # write_token refuse d'écraser un fichier illisible, et accepte un fichier valide.
    # On passe par un remplacement : write_token appelle read puis atomic replace.
    write_token(path, token)
    return token


def tokens_match(presented: str, expected: str) -> bool:
    if not _valid_token_text(presented) or not _valid_token_text(expected):
        return False
    left = hashlib.sha256(presented.encode("utf-8")).digest()
    right = hashlib.sha256(expected.encode("utf-8")).digest()
    return hmac.compare_digest(left, right)
