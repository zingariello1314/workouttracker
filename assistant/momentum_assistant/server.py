"""Serveur HTTP stdlib, loopback uniquement. Remplaçable plus tard (WebSocket)."""

from __future__ import annotations

import json
import socket
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Callable
from urllib.parse import urlparse

from . import protocol, security
from .config import Config
from .journal import Journal

HandlerFactory = Callable[[], "RequestContext"]


class RequestContext:
    """État partagé injecté dans chaque requête."""

    def __init__(
        self,
        *,
        config: Config,
        token: str,
        journal: Journal,
        get_snapshot: Callable[[], dict[str, Any]],
        request_shutdown: Callable[[str], None],
        rotate_token: Callable[[], str],
        engine: Any | None = None,
        pairing: Any | None = None,
        events: Any | None = None,
    ) -> None:
        self.config = config
        self.token = token
        self.journal = journal
        self.get_snapshot = get_snapshot
        self.request_shutdown = request_shutdown
        self.rotate_token = rotate_token
        self.engine = engine
        self.pairing = pairing
        self.events = events
        self.started_at = time.monotonic()
        self.request_count = 0
        self.error_count = 0
        self._active = 0
        self._active_lock = threading.Lock()
        self.closed = False


class LocalServer(ThreadingHTTPServer):
    allow_reuse_address = False
    daemon_threads = True

    def __init__(self, server_address, RequestHandlerClass, context: RequestContext):
        self.context = context
        super().__init__(server_address, RequestHandlerClass)

    def server_bind(self) -> None:
        # Refuse toute tentative de bind hors loopback.
        host, port = self.server_address
        if host != "127.0.0.1":
            raise OSError("bind refusé hors 127.0.0.1")
        self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 0)
        super().server_bind()


def _headers(handler: BaseHTTPRequestHandler) -> dict[str, str]:
    return {k: v for k, v in handler.headers.items()}


def _cors(handler: BaseHTTPRequestHandler, origin: str | None, allowlist: tuple[str, ...]) -> None:
    if origin and security.origin_allowed(origin, allowlist):
        handler.send_header("Access-Control-Allow-Origin", origin)
        handler.send_header("Vary", "Origin")
        handler.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type, X-Request-Id")
        handler.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")


class AssistantHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    # Timeout par défaut court ; les routes de streaming le relâchent explicitement.
    timeout = 30

    @property
    def ctx(self) -> RequestContext:
        return self.server.context  # type: ignore[attr-defined]

    def log_message(self, fmt: str, *args) -> None:
        # Pas de journalisation des URL complètes avec éventuels secrets.
        self.ctx.journal.info(f"http {self.command} {self.path.split('?', 1)[0]} {fmt % args}")

    def _request_id(self) -> str:
        raw = self.headers.get("X-Request-Id")
        cleaned = protocol.clean_id(raw) if raw else None
        return cleaned or protocol.new_request_id()

    def _send_json(self, status: int, body: dict[str, Any], *, origin: str | None = None) -> None:
        payload = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        _cors(self, origin, self.ctx.config.browser_origins)
        self.end_headers()
        self.wfile.write(payload)

    def _error(
        self,
        status: int,
        code: str,
        message: str,
        *,
        request_id: str,
        origin: str | None = None,
        retryable: bool = False,
    ) -> None:
        self.ctx.error_count += 1
        body = protocol.envelope(
            "error",
            ok=False,
            request_id=request_id,
            error=protocol.error_body(code, message, retryable=retryable),
        )
        self._send_json(status, body, origin=origin)

    def _gate(self) -> tuple[bool, str, str | None, str]:
        """Retourne (ok, request_id, origin, principal) principal ∈ master|session|anonymous|none."""
        request_id = self._request_id()
        headers = _headers(self)
        origin_raw = headers.get("Origin")
        client = security.classify_client(headers)
        self._auth_principal = "none"
        self._session_owner_key = None
        self._durable_owner_id = None

        if self.client_address[0] not in {"127.0.0.1", "::1"}:
            self._error(403, "forbidden_peer", "pair non local", request_id=request_id)
            return False, request_id, None, "none"

        if security.has_proxy_headers(headers):
            self._error(403, "proxy_headers", "en-têtes de proxy refusés", request_id=request_id)
            return False, request_id, None, "none"

        if not security.host_allowed(headers.get("Host")):
            self._error(403, "bad_host", "Host non autorisé", request_id=request_id)
            return False, request_id, None, "none"

        if client == "browser":
            if not security.origin_allowed(origin_raw, self.ctx.config.browser_origins):
                self._error(403, "bad_origin", "Origin non autorisée", request_id=request_id)
                return False, request_id, None, "none"
        else:
            # CLI : Origin doit être absent. Une Origin trompeuse est refusée.
            if origin_raw not in (None, ""):
                self._error(403, "bad_origin", "Origin inattendue pour un client CLI", request_id=request_id)
                return False, request_id, None, "none"

        if self.command == "OPTIONS":
            return True, request_id, origin_raw, "anonymous"

        path = urlparse(self.path).path
        # Redeem : navigateur autorisé par Origin, sans Bearer (code one-shot).
        if path == "/v1/pair/redeem" and self.command == "POST" and client == "browser":
            self._auth_principal = "anonymous"
            return True, request_id, origin_raw, "anonymous"

        ok_auth, principal = security.authorize_master_or_session(
            headers.get("Authorization"),
            master=self.ctx.token,
            pairing_store=self.ctx.pairing,
            origin=origin_raw if client == "browser" else None,
        )
        if not ok_auth:
            self._error(401, "unauthorized", "jeton absent ou invalide", request_id=request_id, origin=origin_raw)
            return False, request_id, origin_raw, "none"

        self._auth_principal = principal
        self._durable_owner_id = None
        if principal == "session":
            presented = security.extract_bearer(headers.get("Authorization"))
            self._session_owner_key = security.session_owner_key(presented or "")
            if self.ctx.pairing is not None and presented:
                self._durable_owner_id = self.ctx.pairing.durable_owner_id(presented)
        return True, request_id, origin_raw, principal

    def _require_master(self, request_id: str, origin: str | None) -> bool:
        if getattr(self, "_auth_principal", "none") == "master":
            return True
        self._error(403, "forbidden", "opération réservée au jeton maître", request_id=request_id, origin=origin)
        return False

    def _enter(self) -> bool:
        with self.ctx._active_lock:
            if self.ctx.closed:
                return False
            if self.ctx._active >= self.ctx.config.max_concurrent_connections:
                return False
            self.ctx._active += 1
            return True

    def _leave(self) -> None:
        with self.ctx._active_lock:
            self.ctx._active = max(0, self.ctx._active - 1)

    def _read_body(self) -> bytes | None:
        length = int(self.headers.get("Content-Length") or "0")
        if length < 0 or length > self.ctx.config.max_request_bytes:
            return None
        if length == 0:
            return b""
        data = self.rfile.read(length)
        if data is None or len(data) != length:
            return None
        return data

    def do_OPTIONS(self) -> None:  # noqa: N802
        ok, request_id, origin, _principal = self._gate()
        if not ok:
            return
        self.send_response(204)
        _cors(self, origin, self.ctx.config.browser_origins)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self) -> None:  # noqa: N802
        self._dispatch_read()

    def do_POST(self) -> None:  # noqa: N802
        self._dispatch_write()

    def do_PUT(self) -> None:  # noqa: N802
        ok, request_id, origin, _principal = self._gate()
        if ok:
            self._error(405, "method_not_allowed", "méthode refusée", request_id=request_id, origin=origin)

    def do_DELETE(self) -> None:  # noqa: N802
        ok, request_id, origin, _principal = self._gate()
        if ok:
            self._error(405, "method_not_allowed", "méthode refusée", request_id=request_id, origin=origin)

    def _dispatch_read(self) -> None:
        if not self._enter():
            request_id = self._request_id()
            self._error(503, "busy", "trop de connexions", request_id=request_id, retryable=True)
            return
        try:
            ok, request_id, origin, _principal = self._gate()
            if not ok:
                return
            self.ctx.request_count += 1
            path = urlparse(self.path).path
            snapshot = self.ctx.get_snapshot()
            if path == "/v1/health":
                body = protocol.envelope(
                    "health",
                    ok=True,
                    request_id=request_id,
                    result={
                        "status": "ok",
                        "state": snapshot["state"],
                        "version": snapshot["version"],
                        "protocol": protocol.PROTOCOL,
                        "protocolVersion": protocol.PROTOCOL_VERSION,
                    },
                )
                self._send_json(200, body, origin=origin)
                return
            if path == "/v1/status":
                body = protocol.envelope(
                    "status",
                    ok=True,
                    request_id=request_id,
                    result=snapshot["status"],
                )
                self._send_json(200, body, origin=origin)
                return
            if path == "/v1/diagnostics":
                body = protocol.envelope(
                    "diagnostics",
                    ok=True,
                    request_id=request_id,
                    result=snapshot["diagnostics"],
                )
                self._send_json(200, body, origin=origin)
                return
            if path == "/v1/provider":
                if self.ctx.engine is None:
                    self._error(503, "connector_unavailable", "moteur absent", request_id=request_id, origin=origin)
                    return
                body = protocol.envelope(
                    "provider.status",
                    ok=True,
                    request_id=request_id,
                    result=self.ctx.engine.provider_status(),
                )
                self._send_json(200, body, origin=origin)
                return
            if path == "/v1/capabilities":
                caps = (snapshot.get("status") or {}).get("capabilities") or {}
                body = protocol.envelope(
                    "capabilities",
                    ok=True,
                    request_id=request_id,
                    result=caps,
                )
                self._send_json(200, body, origin=origin)
                return
            if path == "/v1/events":
                items = self.ctx.events.list_recent(50) if self.ctx.events else []
                body = protocol.envelope(
                    "events",
                    ok=True,
                    request_id=request_id,
                    result={"items": items},
                )
                self._send_json(200, body, origin=origin)
                return
            if path == "/v1/pair/sessions":
                items = self.ctx.pairing.list_public() if self.ctx.pairing else []
                body = protocol.envelope(
                    "pair.sessions",
                    ok=True,
                    request_id=request_id,
                    result={"sessions": items},
                )
                self._send_json(200, body, origin=origin)
                return
            if path.startswith("/v1/conversations/") and path.count("/") == 3:
                conv_id = path.rsplit("/", 1)[-1]
                if self.ctx.engine is None:
                    self._error(503, "connector_unavailable", "moteur absent", request_id=request_id, origin=origin)
                    return
                if not self.ctx.engine.can_access(
                    conv_id,
                    principal=getattr(self, "_auth_principal", "none"),
                    owner_key=getattr(self, "_session_owner_key", None),
                    owner_id=getattr(self, "_durable_owner_id", None),
                ):
                    self._error(404, "not_found", "conversation inconnue", request_id=request_id, origin=origin)
                    return
                conv = self.ctx.engine.store.get(conv_id)
                if conv is None:
                    self._error(404, "not_found", "conversation inconnue", request_id=request_id, origin=origin)
                    return
                body = protocol.envelope(
                    "conversation.info",
                    ok=True,
                    request_id=request_id,
                    conversation_id=conv_id,
                    result=conv.public(),
                )
                self._send_json(200, body, origin=origin)
                return
            if path == "/v1/works":
                owner_id = getattr(self, "_durable_owner_id", None)
                if not owner_id or self.ctx.engine is None or getattr(self.ctx.engine, "works", None) is None:
                    self._error(503, "works_unavailable", "persistance travaux indisponible", request_id=request_id, origin=origin)
                    return
                items = self.ctx.engine.works.list_works(owner_id=owner_id, limit=50)
                body = protocol.envelope(
                    "works.list",
                    ok=True,
                    request_id=request_id,
                    result={
                        "items": [
                            {
                                "id": w["id"],
                                "title": w["title"],
                                "updatedAt": w["updated_at"],
                                "createdAt": w["created_at"],
                                "pinned": bool(w["pinned"]),
                                "archived": bool(w["archived"]),
                                "state": w["state"],
                                "primaryConversationId": w["primary_conversation_id"],
                            }
                            for w in items
                        ],
                        "storage": self.ctx.engine.works.schema_info(),
                    },
                )
                self._send_json(200, body, origin=origin)
                return
            if path.startswith("/v1/works/") and "/export" in path:
                parts = [p for p in path.split("/") if p]
                # v1 works <id> export
                if len(parts) == 4 and parts[0] == "v1" and parts[1] == "works" and parts[3] == "export":
                    work_id = parts[2]
                    owner_id = getattr(self, "_durable_owner_id", None)
                    if not owner_id or self.ctx.engine is None or getattr(self.ctx.engine, "works", None) is None:
                        self._error(503, "works_unavailable", "persistance travaux indisponible", request_id=request_id, origin=origin)
                        return
                    exported = self.ctx.engine.works.export_work(work_id, owner_id=owner_id)
                    if not exported:
                        self._error(404, "not_found", "travail inconnu", request_id=request_id, origin=origin)
                        return
                    body = protocol.envelope(
                        "works.export",
                        ok=True,
                        request_id=request_id,
                        result=exported,
                    )
                    self._send_json(200, body, origin=origin)
                    return
            if path.startswith("/v1/works/") and path.count("/") == 3:
                work_id = path.rsplit("/", 1)[-1]
                owner_id = getattr(self, "_durable_owner_id", None)
                if not owner_id or self.ctx.engine is None or getattr(self.ctx.engine, "works", None) is None:
                    self._error(503, "works_unavailable", "persistance travaux indisponible", request_id=request_id, origin=origin)
                    return
                work = self.ctx.engine.works.get_work(work_id, owner_id=owner_id)
                if not work:
                    self._error(404, "not_found", "travail inconnu", request_id=request_id, origin=origin)
                    return
                body = protocol.envelope(
                    "works.info",
                    ok=True,
                    request_id=request_id,
                    result={
                        "id": work["id"],
                        "title": work["title"],
                        "updatedAt": work["updated_at"],
                        "pinned": bool(work["pinned"]),
                        "archived": bool(work["archived"]),
                        "primaryConversationId": work["primary_conversation_id"],
                    },
                )
                self._send_json(200, body, origin=origin)
                return
            self._error(404, "not_found", "route inconnue", request_id=request_id, origin=origin)
        finally:
            self._leave()

    def _dispatch_write(self) -> None:
        if not self._enter():
            request_id = self._request_id()
            self._error(503, "busy", "trop de connexions", request_id=request_id, retryable=True)
            return
        try:
            ok, request_id, origin, _principal = self._gate()
            if not ok:
                return
            body = self._read_body()
            if body is None:
                self._error(
                    413,
                    "payload_too_large",
                    "corps trop volumineux ou tronqué",
                    request_id=request_id,
                    origin=origin,
                )
                return
            self.ctx.request_count += 1
            path = urlparse(self.path).path
            if path == "/v1/shutdown":
                if not self._require_master(request_id, origin):
                    return
                self.ctx.request_shutdown("client")
                payload = protocol.envelope(
                    "shutdown",
                    ok=True,
                    request_id=request_id,
                    result={"accepted": True},
                )
                self._send_json(202, payload, origin=origin)
                return
            if path == "/v1/token/rotate":
                if not self._require_master(request_id, origin):
                    return
                new_token = self.ctx.rotate_token()
                # Le nouveau jeton n'est pas renvoyé dans le corps HTTP : le client
                # CLI le relit depuis le fichier ACL. Évite l'exposition navigateur.
                payload = protocol.envelope(
                    "token.rotate",
                    ok=True,
                    request_id=request_id,
                    result={"rotated": True, "hint": "relire le fichier token en local"},
                )
                self._send_json(200, payload, origin=origin)
                self.ctx.journal.info("jeton tourné")
                # new_token enregistré côté service via rotate callback
                _ = new_token
                return
            if path == "/v1/pair/challenge":
                # Réservé au jeton maître (CLI / superviseur).
                if not security.authorize(self.headers.get("Authorization"), self.ctx.token):
                    self._error(403, "forbidden", "challenge réservé au jeton maître", request_id=request_id, origin=origin)
                    return
                if self.ctx.pairing is None:
                    self._error(503, "busy", "appairage indisponible", request_id=request_id, origin=origin)
                    return
                durable_owner_id = None
                try:
                    ch_body = json.loads(body.decode("utf-8") or "{}")
                    if isinstance(ch_body, dict):
                        raw_owner = ch_body.get("durableOwnerId") or ch_body.get("durable_owner_id")
                        if isinstance(raw_owner, str) and raw_owner.strip():
                            durable_owner_id = raw_owner.strip()
                except json.JSONDecodeError:
                    durable_owner_id = None
                challenge = self.ctx.pairing.create_challenge(durable_owner_id=durable_owner_id)
                if isinstance(challenge, dict) and challenge.get("error") == "owner_locked":
                    self._error(
                        403,
                        "owner_locked",
                        "propriétaire verrouillé — challenge refusé",
                        request_id=request_id,
                        origin=origin,
                    )
                    return
                if self.ctx.events:
                    self.ctx.events.emit("pair.challenge", source="service", status="ok")
                payload = protocol.envelope(
                    "pair.challenge",
                    ok=True,
                    request_id=request_id,
                    result=challenge,
                )
                self._send_json(200, payload, origin=origin)
                return
            if path == "/v1/pair/redeem":
                if security.classify_client(_headers(self)) != "browser":
                    self._error(403, "forbidden", "redeem réservé au navigateur", request_id=request_id, origin=origin)
                    return
                if not origin:
                    self._error(403, "bad_origin", "Origin requise", request_id=request_id, origin=origin)
                    return
                try:
                    data = json.loads(body.decode("utf-8") or "{}")
                except json.JSONDecodeError:
                    self._error(400, "protocol_error", "JSON invalide", request_id=request_id, origin=origin)
                    return
                code = data.get("code") if isinstance(data, dict) else None
                if not isinstance(code, str) or not code.strip():
                    self._error(400, "protocol_error", "code requis", request_id=request_id, origin=origin)
                    return
                if self.ctx.pairing is None:
                    self._error(503, "busy", "appairage indisponible", request_id=request_id, origin=origin)
                    return
                session, err = self.ctx.pairing.redeem(code, origin=origin)
                if err:
                    if self.ctx.events:
                        self.ctx.events.emit("pair.redeem", source="service", status="error", error_code=err)
                    status = 429 if err == "pair_rate_limited" else 401
                    self._error(status, err, "appairage refusé", request_id=request_id, origin=origin)
                    return
                if self.ctx.events:
                    self.ctx.events.emit("pair.redeem", source="service", status="ok")
                payload = protocol.envelope(
                    "pair.session",
                    ok=True,
                    request_id=request_id,
                    result=session,
                )
                self._send_json(200, payload, origin=origin)
                return
            if path == "/v1/pair/revoke":
                try:
                    data = json.loads(body.decode("utf-8") or "{}")
                except json.JSONDecodeError:
                    data = {}
                presented = security.extract_bearer(_headers(self).get("Authorization"))
                target = data.get("sessionToken") if isinstance(data, dict) else None
                scope = data.get("scope") if isinstance(data, dict) else None
                revoked_count = 0
                if isinstance(target, str) and target:
                    # Révocation d'une session précise (maître).
                    if not security.authorize(_headers(self).get("Authorization"), self.ctx.token):
                        self._error(403, "forbidden", "révocation ciblée réservée au maître", request_id=request_id, origin=origin)
                        return
                    ok = bool(self.ctx.pairing and self.ctx.pairing.revoke(target))
                    revoked_count = 1 if ok else 0
                elif scope == "owner" and presented and self.ctx.pairing:
                    # Verrouillage Momentum : invalider toutes les sessions du même propriétaire.
                    owner = self.ctx.pairing.durable_owner_id(presented)
                    if owner:
                        revoked_count = self.ctx.pairing.revoke_owner(owner)
                        ok = revoked_count > 0
                    else:
                        ok = self.ctx.pairing.revoke(presented)
                        revoked_count = 1 if ok else 0
                else:
                    ok = bool(self.ctx.pairing and presented and self.ctx.pairing.revoke(presented))
                    revoked_count = 1 if ok else 0
                if self.ctx.events:
                    self.ctx.events.emit("pair.revoke", source="service", status="ok" if ok else "error")
                payload = protocol.envelope(
                    "pair.revoke",
                    ok=True,
                    request_id=request_id,
                    result={"revoked": ok, "revokedCount": revoked_count, "scope": scope or "self"},
                )
                self._send_json(200, payload, origin=origin)
                return
            if path == "/v1/privacy/lock":
                # Autorité serveur de verrouillage — indépendante du montage React MI.
                if not self._require_master(request_id, origin):
                    return
                try:
                    data = json.loads(body.decode("utf-8") or "{}")
                except json.JSONDecodeError:
                    data = {}
                owner = None
                if isinstance(data, dict):
                    raw = data.get("durableOwnerId") or data.get("durable_owner_id")
                    if isinstance(raw, str) and raw.strip():
                        owner = raw.strip()
                if not owner or self.ctx.pairing is None:
                    self._error(400, "protocol_error", "durableOwnerId requis", request_id=request_id, origin=origin)
                    return
                result = self.ctx.pairing.lock_owner(owner)
                if self.ctx.events:
                    self.ctx.events.emit("privacy.lock", source="service", status="ok")
                payload = protocol.envelope(
                    "privacy.lock",
                    ok=True,
                    request_id=request_id,
                    result=result,
                )
                self._send_json(200, payload, origin=origin)
                return
            if path == "/v1/privacy/unlock":
                if not self._require_master(request_id, origin):
                    return
                try:
                    data = json.loads(body.decode("utf-8") or "{}")
                except json.JSONDecodeError:
                    data = {}
                owner = None
                if isinstance(data, dict):
                    raw = data.get("durableOwnerId") or data.get("durable_owner_id")
                    if isinstance(raw, str) and raw.strip():
                        owner = raw.strip()
                if not owner or self.ctx.pairing is None:
                    self._error(400, "protocol_error", "durableOwnerId requis", request_id=request_id, origin=origin)
                    return
                result = self.ctx.pairing.unlock_owner(owner)
                if self.ctx.events:
                    self.ctx.events.emit("privacy.unlock", source="service", status="ok")
                payload = protocol.envelope(
                    "privacy.unlock",
                    ok=True,
                    request_id=request_id,
                    result=result,
                )
                self._send_json(200, payload, origin=origin)
                return
            if self.ctx.engine is None:
                self._error(404, "not_found", "route inconnue", request_id=request_id, origin=origin)
                return
            if path == "/v1/conversations":
                owner_key = (
                    "master"
                    if getattr(self, "_auth_principal", None) == "master"
                    else getattr(self, "_session_owner_key", None)
                )
                owner_id = getattr(self, "_durable_owner_id", None)
                conv = self.ctx.engine.create_conversation(owner_key=owner_key, owner_id=owner_id)
                payload = protocol.envelope(
                    "conversation.created",
                    ok=True,
                    request_id=request_id,
                    conversation_id=conv.id,
                    result=conv.public(),
                )
                self._send_json(201, payload, origin=origin)
                return
            if path == "/v1/works/search":
                owner_id = getattr(self, "_durable_owner_id", None)
                if not owner_id or getattr(self.ctx.engine, "works", None) is None:
                    self._error(503, "works_unavailable", "persistance travaux indisponible", request_id=request_id, origin=origin)
                    return
                try:
                    data = json.loads(body.decode("utf-8") or "{}")
                except json.JSONDecodeError:
                    data = {}
                query = data.get("q") if isinstance(data, dict) else ""
                hits = self.ctx.engine.works.search_works(owner_id=owner_id, query=str(query or ""))
                payload = protocol.envelope(
                    "works.search",
                    ok=True,
                    request_id=request_id,
                    result={"items": hits},
                )
                self._send_json(200, payload, origin=origin)
                return
            if path.startswith("/v1/works/") and path.count("/") == 3:
                work_id = path.split("/")[3]
                owner_id = getattr(self, "_durable_owner_id", None)
                if not owner_id or getattr(self.ctx.engine, "works", None) is None:
                    self._error(503, "works_unavailable", "persistance travaux indisponible", request_id=request_id, origin=origin)
                    return
                try:
                    data = json.loads(body.decode("utf-8") or "{}")
                except json.JSONDecodeError:
                    data = {}
                if not isinstance(data, dict):
                    data = {}
                action = data.get("action")
                if action == "delete":
                    ok = self.ctx.engine.works.delete_work(work_id, owner_id=owner_id)
                    self._send_json(
                        200,
                        protocol.envelope("works.deleted", ok=ok, request_id=request_id, result={"deleted": ok}),
                        origin=origin,
                    )
                    return
                updated = self.ctx.engine.works.update_work(
                    work_id,
                    owner_id=owner_id,
                    title=data.get("title"),
                    pinned=data.get("pinned"),
                    archived=data.get("archived"),
                )
                if not updated:
                    self._error(404, "not_found", "travail inconnu", request_id=request_id, origin=origin)
                    return
                self._send_json(
                    200,
                    protocol.envelope("works.updated", ok=True, request_id=request_id, result=updated),
                    origin=origin,
                )
                return
            if path.endswith("/reset") and path.startswith("/v1/conversations/"):
                conv_id = path.split("/")[3]
                if not self.ctx.engine.can_access(
                    conv_id,
                    principal=getattr(self, "_auth_principal", "none"),
                    owner_key=getattr(self, "_session_owner_key", None),
                    owner_id=getattr(self, "_durable_owner_id", None),
                ):
                    self._error(404, "not_found", "conversation inconnue", request_id=request_id, origin=origin)
                    return
                conv = self.ctx.engine.store.reset(conv_id)
                if conv is None:
                    self._error(404, "not_found", "conversation inconnue", request_id=request_id, origin=origin)
                    return
                payload = protocol.envelope(
                    "conversation.info",
                    ok=True,
                    request_id=request_id,
                    conversation_id=conv_id,
                    result=conv.public(),
                )
                self._send_json(200, payload, origin=origin)
                return
            if path.endswith("/cancel") and path.startswith("/v1/conversations/"):
                conv_id = path.split("/")[3]
                if not self.ctx.engine.can_access(
                    conv_id,
                    principal=getattr(self, "_auth_principal", "none"),
                    owner_key=getattr(self, "_session_owner_key", None),
                    owner_id=getattr(self, "_durable_owner_id", None),
                ):
                    self._error(404, "not_found", "conversation inconnue", request_id=request_id, origin=origin)
                    return
                try:
                    data = json.loads(body.decode("utf-8") or "{}")
                except json.JSONDecodeError:
                    data = {}
                rid = data.get("requestId") if isinstance(data, dict) else None
                result = self.ctx.engine.cancel(rid if isinstance(rid, str) else None)
                payload = protocol.envelope(
                    "cancel",
                    ok=True,
                    request_id=request_id,
                    conversation_id=conv_id,
                    result=result,
                )
                self._send_json(200, payload, origin=origin)
                return
            if path.endswith("/messages") and path.startswith("/v1/conversations/"):
                conv_id = path.split("/")[3]
                if not self.ctx.engine.can_access(
                    conv_id,
                    principal=getattr(self, "_auth_principal", "none"),
                    owner_key=getattr(self, "_session_owner_key", None),
                    owner_id=getattr(self, "_durable_owner_id", None),
                ):
                    self._error(404, "not_found", "conversation inconnue", request_id=request_id, origin=origin)
                    return
                self._handle_chat_stream(conv_id, body, request_id, origin)
                return
            self._error(404, "not_found", "route inconnue", request_id=request_id, origin=origin)
        finally:
            self._leave()

    def _handle_chat_stream(
        self,
        conversation_id: str,
        body: bytes,
        request_id: str,
        origin: str | None,
    ) -> None:
        assert self.ctx.engine is not None
        try:
            data = json.loads(body.decode("utf-8") or "{}")
        except json.JSONDecodeError:
            self._error(400, "protocol_error", "JSON invalide", request_id=request_id, origin=origin)
            return
        text = data.get("text") if isinstance(data, dict) else None
        if not isinstance(text, str) or not text.strip():
            self._error(400, "protocol_error", "text requis", request_id=request_id, origin=origin)
            return
        text = text.strip()
        # MA3-A : le client peut fournir un generation/requestId stable pour la garde d'affichage.
        client_rid = data.get("requestId") if isinstance(data, dict) else None
        if isinstance(client_rid, str) and 8 <= len(client_rid.strip()) <= 64:
            request_id = client_rid.strip()
        if len(text.encode("utf-8")) > self.ctx.config.max_request_bytes:
            self._error(413, "payload_too_large", "message trop long", request_id=request_id, origin=origin)
            return
        # Relâcher le timeout socket pour la génération.
        try:
            self.connection.settimeout(None)
        except OSError:
            pass
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "close")
        self.send_header("X-Accel-Buffering", "no")
        _cors(self, origin, self.ctx.config.browser_origins)
        self.end_headers()
        stream = self.ctx.engine.stream_chat(
            conversation_id,
            text,
            request_id=request_id,
            presentation_style=(
                data.get("presentationStyle")
                if isinstance(data, dict) and isinstance(data.get("presentationStyle"), str)
                else None
            ),
            personality_revision=(
                data.get("personalityRevision")
                if isinstance(data, dict) and isinstance(data.get("personalityRevision"), str)
                else None
            ),
        )
        try:
            for event in stream:
                etype = event.get("type") or "message"
                line = (
                    f"event: {etype}\n"
                    f"data: {json.dumps(event, ensure_ascii=False)}\n\n"
                ).encode("utf-8")
                self.wfile.write(line)
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            # Client parti — tenter d'annuler la génération active.
            self.ctx.engine.cancel(request_id)
            self.ctx.journal.info("client déconnecté pendant stream")
        except Exception as exc:  # noqa: BLE001
            self.ctx.error_count += 1
            self.ctx.journal.warning(f"stream error: {type(exc).__name__}")
            try:
                err = protocol.envelope(
                    "error",
                    ok=False,
                    request_id=request_id,
                    conversation_id=conversation_id,
                    error=protocol.error_body("internal", "flux interrompu"),
                )
                self.wfile.write(
                    f"event: error\ndata: {json.dumps(err, ensure_ascii=False)}\n\n".encode("utf-8")
                )
                self.wfile.flush()
            except Exception:  # noqa: BLE001
                pass
        finally:
            # Garantit la libération de _gen_lock même si le client a coupé le flux.
            try:
                stream.close()
            except Exception:  # noqa: BLE001
                pass


def create_server(context: RequestContext) -> LocalServer:
    return LocalServer(
        (context.config.host, context.config.port),
        AssistantHandler,
        context,
    )
