"""Appairage navigateur — code temporaire à usage unique (MA3-A / MA3 bis).

Le jeton maître reste dans le fichier ACL local (CLI / superviseur).
Le navigateur reçoit uniquement un jeton de session distinct après redeem.
L'identité durable (compte Momentum) est liée au challenge par le pont hôte authentifié.
"""

from __future__ import annotations

import json
import secrets
import threading
import time
from dataclasses import dataclass
from pathlib import Path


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
    """Codes one-shot + sessions navigateur en mémoire processus.

    L'état « propriétaire verrouillé » est durable sur disque (privacy_locks.json)
    pour survivre à un redémarrage assistant pendant un verrouillage Momentum.
    Les sessions elles-mêmes restent volatiles : un jeton antérieur ne réapparaît pas.
    """

    def __init__(
        self,
        *,
        code_ttl_s: float = 60.0,
        session_ttl_s: float = 12 * 3600.0,
        max_attempts_per_window: int = 8,
        attempt_window_s: float = 60.0,
        state_path: Path | str | None = None,
    ) -> None:
        self._lock = threading.RLock()
        self._challenge: PairChallenge | None = None
        self._sessions: dict[str, BrowserSession] = {}
        self._attempts: list[float] = []
        # Propriétaires Momentum actuellement verrouillés (autorité serveur, hors montage UI).
        self._locked_owners: dict[str, float] = {}
        self._lock_epoch: dict[str, int] = {}
        self._state_path = Path(state_path) if state_path else None
        self.code_ttl_s = code_ttl_s
        self.session_ttl_s = session_ttl_s
        self.max_attempts = max_attempts_per_window
        self.attempt_window_s = attempt_window_s
        self._load_durable_locks()

    def _load_durable_locks(self) -> None:
        path = self._state_path
        if path is None or not path.is_file():
            return
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            return
        if not isinstance(data, dict):
            return
        locked = data.get("lockedOwners") or {}
        epochs = data.get("lockEpoch") or {}
        if isinstance(locked, dict):
            for key, value in locked.items():
                owner = str(key).strip()
                if not owner:
                    continue
                try:
                    self._locked_owners[owner] = float(value)
                except (TypeError, ValueError):
                    self._locked_owners[owner] = time.time()
        if isinstance(epochs, dict):
            for key, value in epochs.items():
                owner = str(key).strip()
                if not owner:
                    continue
                try:
                    self._lock_epoch[owner] = int(value)
                except (TypeError, ValueError):
                    self._lock_epoch[owner] = 1

    def _persist_durable_locks(self) -> None:
        path = self._state_path
        if path is None:
            return
        payload = {
            "lockedOwners": dict(self._locked_owners),
            "lockEpoch": dict(self._lock_epoch),
            "updatedAt": time.time(),
            "contract": "PairingStore.lock_owner durable across assistant restart; sessions remain volatile.",
        }
        try:
            path.parent.mkdir(parents=True, exist_ok=True)
            tmp = path.with_suffix(path.suffix + ".tmp")
            tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            tmp.replace(path)
        except OSError:
            # Échec disque : l'état mémoire reste la source pour ce processus ;
            # le contrat post-redémarrage ne peut pas être garanti — journalisé par l'appelant si besoin.
            pass

    def _refresh_durable_locks_from_disk(self) -> None:
        """Relit privacy_locks.json écrit par le pont hôte même si lock_owner n'a pas abouti live.

        Fenêtre résiduelle : au plus une requête déjà en cours ; le prochain get_session /
        challenge voit le fichier. Ne remplace pas revoke_owner mémoire quand le POST live OK.
        """
        path = self._state_path
        if path is None or not path.is_file():
            return
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            return
        if not isinstance(data, dict):
            return
        locked = data.get("lockedOwners") or {}
        epochs = data.get("lockEpoch") or {}
        if not isinstance(locked, dict):
            return
        # Remplace l'ensemble pour refléter aussi les unlocks hôte.
        next_locked: dict[str, float] = {}
        for key, value in locked.items():
            owner = str(key).strip()
            if not owner:
                continue
            try:
                next_locked[owner] = float(value)
            except (TypeError, ValueError):
                next_locked[owner] = time.time()
        self._locked_owners = next_locked
        if isinstance(epochs, dict):
            next_epochs: dict[str, int] = {}
            for key, value in epochs.items():
                owner = str(key).strip()
                if not owner:
                    continue
                try:
                    next_epochs[owner] = int(value)
                except (TypeError, ValueError):
                    next_epochs[owner] = 1
            self._lock_epoch = next_epochs

    def is_owner_locked(self, durable_owner_id: str | None) -> bool:
        owner = (durable_owner_id or "").strip()
        if not owner:
            return False
        with self._lock:
            self._refresh_durable_locks_from_disk()
            return owner in self._locked_owners

    def lock_epoch(self, durable_owner_id: str | None) -> int:
        owner = (durable_owner_id or "").strip()
        with self._lock:
            return int(self._lock_epoch.get(owner, 0))

    def lock_owner(self, durable_owner_id: str) -> dict:
        """Verrouille un propriétaire : révoque sessions + invalide challenge en cours."""
        owner = (durable_owner_id or "").strip()
        if not owner:
            return {"locked": False, "revokedCount": 0, "challengeInvalidated": False}
        with self._lock:
            now = time.time()
            self._locked_owners[owner] = now
            self._lock_epoch[owner] = int(self._lock_epoch.get(owner, 0)) + 1
            revoked = 0
            for sess in self._sessions.values():
                if sess.revoked:
                    continue
                if sess.durable_owner_id == owner:
                    sess.revoked = True
                    revoked += 1
            challenge_invalidated = False
            ch = self._challenge
            if ch is not None and not ch.consumed and ch.durable_owner_id == owner:
                ch.consumed = True
                challenge_invalidated = True
            self._persist_durable_locks()
            return {
                "locked": True,
                "revokedCount": revoked,
                "challengeInvalidated": challenge_invalidated,
                "epoch": self._lock_epoch[owner],
                "lockedAt": now,
                "durable": bool(self._state_path),
            }

    def unlock_owner(self, durable_owner_id: str) -> dict:
        """Déverrouille sans réactiver les jetons déjà révoqués."""
        owner = (durable_owner_id or "").strip()
        if not owner:
            return {"unlocked": False}
        with self._lock:
            existed = owner in self._locked_owners
            self._locked_owners.pop(owner, None)
            self._persist_durable_locks()
            return {
                "unlocked": True,
                "wasLocked": existed,
                "epoch": int(self._lock_epoch.get(owner, 0)),
                "durable": bool(self._state_path),
                "note": "Les sessions précédemment révoquées restent invalides ; réappairage requis.",
            }

    def create_challenge(self, *, durable_owner_id: str | None = None) -> dict:
        with self._lock:
            self._refresh_durable_locks_from_disk()
            owner = str(durable_owner_id) if durable_owner_id else None
            if owner and owner in self._locked_owners:
                return {
                    "error": "owner_locked",
                    "code": None,
                    "expiresInSeconds": 0,
                    "durableOwnerBound": True,
                    "locked": True,
                }
            now = time.time()
            code = f"{secrets.randbelow(1_000_000):06d}"
            self._challenge = PairChallenge(
                code=code,
                created_at=now,
                expires_at=now + self.code_ttl_s,
                durable_owner_id=owner,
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
            if ch.durable_owner_id and ch.durable_owner_id in self._locked_owners:
                ch.consumed = True
                return None, "owner_locked"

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
        sess = self.get_session(token)
        if sess is None:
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
            # Échec fermé proportionné : verrou disque hôte ⇒ session morte sans attendre restart.
            self._refresh_durable_locks_from_disk()
            owner = (sess.durable_owner_id or "").strip()
            if owner and owner in self._locked_owners:
                sess.revoked = True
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

    def revoke_owner(self, durable_owner_id: str) -> int:
        """Révoque toutes les sessions browser du même propriétaire durable."""
        owner = (durable_owner_id or "").strip()
        if not owner:
            return 0
        with self._lock:
            n = 0
            for sess in self._sessions.values():
                if sess.revoked:
                    continue
                if sess.durable_owner_id == owner:
                    sess.revoked = True
                    n += 1
            return n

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
