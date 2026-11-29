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
    ) -> None:
        self.config = config
        self.token = token
        self.journal = journal
        self.get_snapshot = get_snapshot
        self.request_shutdown = request_shutdown
        self.rotate_token = rotate_token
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
    timeout = 10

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

    def _gate(self) -> tuple[bool, str, str | None]:
        request_id = self._request_id()
        headers = _headers(self)
        origin_raw = headers.get("Origin")
        client = security.classify_client(headers)

        if self.client_address[0] not in {"127.0.0.1", "::1"}:
            self._error(403, "forbidden_peer", "pair non local", request_id=request_id)
            return False, request_id, None

        if security.has_proxy_headers(headers):
            self._error(403, "proxy_headers", "en-têtes de proxy refusés", request_id=request_id)
            return False, request_id, None

        if not security.host_allowed(headers.get("Host")):
            self._error(403, "bad_host", "Host non autorisé", request_id=request_id)
            return False, request_id, None

        if client == "browser":
            if not security.origin_allowed(origin_raw, self.ctx.config.browser_origins):
                self._error(403, "bad_origin", "Origin non autorisée", request_id=request_id)
                return False, request_id, None
        else:
            # CLI : Origin doit être absent. Une Origin trompeuse est refusée.
            if origin_raw not in (None, ""):
                self._error(403, "bad_origin", "Origin inattendue pour un client CLI", request_id=request_id)
                return False, request_id, None

        if self.command == "OPTIONS":
            return True, request_id, origin_raw

        if not security.authorize(headers.get("Authorization"), self.ctx.token):
            self._error(401, "unauthorized", "jeton absent ou invalide", request_id=request_id, origin=origin_raw)
            return False, request_id, origin_raw

        return True, request_id, origin_raw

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
        ok, request_id, origin = self._gate()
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
        ok, request_id, origin = self._gate()
        if ok:
            self._error(405, "method_not_allowed", "méthode refusée", request_id=request_id, origin=origin)

    def do_DELETE(self) -> None:  # noqa: N802
        ok, request_id, origin = self._gate()
        if ok:
            self._error(405, "method_not_allowed", "méthode refusée", request_id=request_id, origin=origin)

    def _dispatch_read(self) -> None:
        if not self._enter():
            request_id = self._request_id()
            self._error(503, "busy", "trop de connexions", request_id=request_id, retryable=True)
            return
        try:
            ok, request_id, origin = self._gate()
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
            self._error(404, "not_found", "route inconnue", request_id=request_id, origin=origin)
        finally:
            self._leave()

    def _dispatch_write(self) -> None:
        if not self._enter():
            request_id = self._request_id()
            self._error(503, "busy", "trop de connexions", request_id=request_id, retryable=True)
            return
        try:
            ok, request_id, origin = self._gate()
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
            self._error(404, "not_found", "route inconnue", request_id=request_id, origin=origin)
        finally:
            self._leave()


def create_server(context: RequestContext) -> LocalServer:
    return LocalServer(
        (context.config.host, context.config.port),
        AssistantHandler,
        context,
    )
