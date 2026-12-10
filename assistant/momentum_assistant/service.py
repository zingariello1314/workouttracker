"""Cycle de vie du service MA1."""

from __future__ import annotations

import json
import os
import signal
import socket
import threading
import time
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from . import __version__, diagnostics, lock, protocol
from .config import Config, ConfigError, ensure_config
from .journal import Journal
from .paths import (
    config_path,
    lock_path,
    log_path,
    resolve_home,
    runtime_path,
    token_path,
)
from .ai_config import AIConfig, ensure_ai_config
from .capabilities import build_capability_catalog
from .conversation import ConversationEngine
from .events import OperationEventLog
from .lifecycle_config import ensure_lifecycle
from .pairing import PairingStore
from .providers.fake import FakeProvider
from .providers.ollama_http import OllamaProvider
from .server import LocalServer, RequestContext, create_server
from .state import IllegalTransition, Machine, State
from .tokenstore import TokenError, ensure_token, read_token, rotate_token


class ServiceError(Exception):
    def __init__(self, message: str, code: int):
        super().__init__(message)
        self.code = code


def build_provider(ai: AIConfig):
    """Instancie le provider sans charger de modèle."""
    forced = (os.environ.get("MA_PROVIDER") or "").strip().lower()
    name = forced or ai.provider
    if name == "fake":
        return FakeProvider()
    return OllamaProvider(ai.ollama_base_url)


class AssistantService:
    def __init__(self, home: Path) -> None:
        self.home = home
        self.machine = Machine(State.UNCONFIGURED)
        self.config: Config | None = None
        self.ai_config: AIConfig | None = None
        self.engine: ConversationEngine | None = None
        self.token: str | None = None
        self.journal: Journal | None = None
        self.lock_record: lock.HeldLock | None = None
        self.server: LocalServer | None = None
        self._server_thread: threading.Thread | None = None
        self._stop = threading.Event()
        self._started_mono = 0.0
        self._request_count = 0
        self._error_count = 0
        self._last_stop_reason: str | None = None
        self._last_errors: list[str] = []
        self._init_ok = False
        self._ctx: RequestContext | None = None
        self.pairing = PairingStore(state_path=self.home / "privacy_locks.json")
        self.events = OperationEventLog()
        self.lifecycle = None

    def _transition(self, target: State) -> None:
        previous = self.machine.transition(target)
        if self.journal:
            self.journal.info(f"state {previous.value} -> {target.value}")

    def _note_error(self, message: str) -> None:
        self._last_errors.append(message)
        self._last_errors = self._last_errors[-20:]
        if self.journal:
            self.journal.warning(message)

    def snapshot(self) -> dict[str, Any]:
        assert self.config is not None
        now = time.monotonic()
        status = diagnostics.build_status(
            state=self.machine.state,
            config=self.config,
            lock=self.lock_record.record if self.lock_record else None,
            started_monotonic=self._started_mono or now,
            now_monotonic=now,
            request_count=self._ctx.request_count if self._ctx else self._request_count,
            error_count=self._ctx.error_count if self._ctx else self._error_count,
            last_stop_reason=self._last_stop_reason,
            init_ok=self._init_ok,
            last_errors=list(self._last_errors),
        )
        diag = diagnostics.build_diagnostics(
            home=self.home,
            status=status,
            config=self.config,
        )
        provider = self.engine.provider_status() if self.engine else None
        if provider is not None:
            status = {**status, "provider": provider}
            diag = {
                **diag,
                "ma2": {
                    "conversation": True,
                    "modelConfigured": self.ai_config.model if self.ai_config else None,
                    "provider": provider.get("provider"),
                    "available": provider.get("available"),
                    "momentumDataAccess": False,
                    "modelLoadedAtStartup": False,
                },
            }
        lc = self.lifecycle.to_dict() if self.lifecycle else ensure_lifecycle(self.home).to_dict()
        prov_ok = bool(provider and provider.get("available"))
        model = self.ai_config.model if self.ai_config else "unknown"
        caps = build_capability_catalog(
            provider_available=prov_ok,
            model=model,
            enabled=bool(lc.get("enabled")),
        )
        status = {
            **status,
            "lifecycle": lc,
            "capabilities": caps,
            "ma3a": {
                "pairing": True,
                "browserSessions": len(self.pairing.list_public()) if self.pairing else 0,
            },
        }
        return {
            "version": __version__,
            "state": self.machine.state.value,
            "status": status,
            "diagnostics": diag,
        }

    def _rotate(self) -> str:
        assert self.token is not None and self.journal is not None
        path = token_path(self.home)
        new_token = rotate_token(path)
        self.journal.register_secret(self.token)
        self.journal.register_secret(new_token)
        self.token = new_token
        if self._ctx:
            self._ctx.token = new_token
        # Rotation maître invalide les sessions navigateur.
        revoked = self.pairing.revoke_all()
        if self.journal and revoked:
            self.journal.info(f"sessions navigateur révoquées: {revoked}")
        return new_token

    def _request_shutdown(self, reason: str) -> None:
        self._last_stop_reason = reason
        self._stop.set()

    def start(self) -> int:
        from . import EXIT_ALREADY_RUNNING, EXIT_CONFIG, EXIT_INTERNAL, EXIT_OK, EXIT_PORT_IN_USE

        self.home.mkdir(parents=True, exist_ok=True)
        try:
            self._transition(State.INITIALIZING)
        except IllegalTransition as exc:
            raise ServiceError(str(exc), EXIT_INTERNAL) from exc

        try:
            self.config = ensure_config(config_path(self.home))
        except ConfigError as exc:
            self._note_error(str(exc))
            try:
                self._transition(State.ERROR)
            except IllegalTransition:
                pass
            raise ServiceError(str(exc), EXIT_CONFIG) from exc

        # Journal sans secret tant que le jeton n'est pas prêt.
        self.journal = Journal(
            log_path(self.home),
            self.config.log_max_bytes,
            self.config.log_backups,
        )
        self.journal.info(f"init home={self.home} port={self.config.port}")

        started_at = protocol.now_iso()
        try:
            self.lock_record = lock.acquire(
                lock_path(self.home),
                home=self.home,
                port=self.config.port,
                started_at=started_at,
            )
        except lock.AlreadyRunning as exc:
            self._note_error(str(exc))
            try:
                self._transition(State.ERROR)
            except IllegalTransition:
                pass
            self.journal.close()
            raise ServiceError(str(exc), EXIT_ALREADY_RUNNING) from exc
        except lock.LockError as exc:
            self._note_error(str(exc))
            try:
                self._transition(State.ERROR)
            except IllegalTransition:
                pass
            self.journal.close()
            raise ServiceError(str(exc), EXIT_INTERNAL) from exc

        # Jeton après le verrou : évite une course entre deux démarrages simultanés.
        try:
            self.token = ensure_token(token_path(self.home))
        except TokenError as exc:
            if self.lock_record is not None:
                lock.release(self.lock_record)
                self.lock_record = None
            self._note_error(str(exc))
            try:
                self._transition(State.ERROR)
            except IllegalTransition:
                pass
            self.journal.close()
            raise ServiceError(str(exc), EXIT_CONFIG) from exc
        self.journal.register_secret(self.token)

        # MA2 : config IA + moteur (aucun chargement de modèle ici).
        try:
            self.ai_config = ensure_ai_config(self.home)
            provider = build_provider(self.ai_config)
            works_store = None
            try:
                from .persistence.works_store import WorksStore, default_db_path

                works_store = WorksStore(default_db_path(self.home))
                self.journal.info(f"ma3bis works db={works_store.db_path}")
            except Exception as works_exc:  # noqa: BLE001
                self.journal.info(f"ma3bis works store indisponible: {works_exc}")
                works_store = None
            self.engine = ConversationEngine(provider, self.ai_config, works_store=works_store)
            self.journal.info(
                f"ma2 provider={provider.name()} model={self.ai_config.model} "
                f"(pas de preload au démarrage)"
            )
        except Exception as exc:  # noqa: BLE001
            self._note_error(f"ma2 init: {exc}")
            self.engine = None

        # MA3-A : cycle de vie prudent + appairage (pas de preload, pas Windows auto).
        self.lifecycle = ensure_lifecycle(self.home)
        self.journal.info(
            f"ma3a lifecycle enabled={self.lifecycle.enabled} "
            f"startMode={self.lifecycle.start_mode} preload={self.lifecycle.preload_model}"
        )

        self._ctx = RequestContext(
            config=self.config,
            token=self.token,
            journal=self.journal,
            get_snapshot=self.snapshot,
            request_shutdown=self._request_shutdown,
            rotate_token=self._rotate,
            engine=self.engine,
            pairing=self.pairing,
            events=self.events,
        )
        try:
            self.server = create_server(self._ctx)
        except OSError as exc:
            if self.lock_record is not None:
                lock.release(self.lock_record)
                self.lock_record = None
            self._note_error(f"port indisponible: {exc}")
            try:
                self._transition(State.ERROR)
            except IllegalTransition:
                pass
            raise ServiceError(
                f"port {self.config.port} occupé ou impossible à lier",
                EXIT_PORT_IN_USE,
            ) from exc

        self._started_mono = time.monotonic()
        self._init_ok = True
        lock.write_runtime(
            runtime_path(self.home),
            {
                "pid": os.getpid(),
                "instanceId": self.lock_record.record.instance_id,
                "listen": f"{self.config.host}:{self.config.port}",
                "startedAt": started_at,
                "version": __version__,
                "home": str(self.home),
            },
        )
        self._transition(State.IDLE)
        self.journal.info("service en veille")

        self._server_thread = threading.Thread(
            target=self.server.serve_forever,
            name="ma-http",
            daemon=True,
        )
        self._server_thread.start()

        def _on_signal(signum, _frame) -> None:
            self._request_shutdown(f"signal:{signum}")

        for sig in (signal.SIGINT, signal.SIGTERM, getattr(signal, "SIGBREAK", None)):
            if sig is None:
                continue
            try:
                signal.signal(sig, _on_signal)
            except (ValueError, OSError):
                pass

        while not self._stop.wait(0.2):
            pass
        return self.stop(self._last_stop_reason or "stop")

    def stop(self, reason: str = "stop") -> int:
        from . import EXIT_OK, EXIT_SHUTDOWN_TIMEOUT

        self._last_stop_reason = reason
        if self.machine.state not in {State.IDLE, State.ERROR, State.INITIALIZING}:
            if self.machine.state == State.STOPPED:
                return EXIT_OK
        try:
            if self.machine.state != State.STOPPING:
                if self.machine.state in {State.IDLE, State.ERROR, State.INITIALIZING}:
                    self._transition(State.STOPPING)
        except IllegalTransition:
            pass

        deadline = time.monotonic() + (self.config.shutdown_timeout_seconds if self.config else 8.0)
        if self.engine:
            self.engine.cancel()
        if self._ctx:
            self._ctx.closed = True
        if self.server:
            self.server.shutdown()
            self.server.server_close()
        if self._server_thread:
            remaining = max(0.0, deadline - time.monotonic())
            self._server_thread.join(timeout=remaining)

        if self.lock_record is not None:
            lock.release(self.lock_record)
            self.lock_record = None
        try:
            runtime_path(self.home).unlink()
        except FileNotFoundError:
            pass
        except OSError:
            pass

        timed_out = time.monotonic() > deadline
        try:
            self._transition(State.STOPPED)
        except IllegalTransition:
            pass
        if self.journal:
            self.journal.info(f"stopped reason={reason}")
            self.journal.close()
        return EXIT_SHUTDOWN_TIMEOUT if timed_out else EXIT_OK


def client_call(
    home: Path,
    method: str,
    path: str,
    *,
    token: str | None = None,
    body: bytes | None = None,
    timeout: float = 5.0,
) -> tuple[int, dict[str, Any]]:
    from .config import load_config

    from . import EXIT_NOT_RUNNING

    try:
        config = load_config(config_path(home))
    except FileNotFoundError as exc:
        raise ServiceError("configuration absente", EXIT_NOT_RUNNING) from exc
    try:
        auth = token if token is not None else read_token(token_path(home))
    except FileNotFoundError as exc:
        raise ServiceError("jeton absent", EXIT_NOT_RUNNING) from exc
    url = f"http://127.0.0.1:{config.port}{path}"
    headers = {
        "Host": "127.0.0.1",
        "Authorization": f"Bearer {auth}",
        "Accept": "application/json",
        "X-Request-Id": protocol.new_request_id(),
    }
    if body is not None:
        headers["Content-Type"] = "application/json"
        headers["Content-Length"] = str(len(body))
    request = Request(url, data=body, headers=headers, method=method)
    try:
        with urlopen(request, timeout=timeout) as response:
            raw = response.read()
            status = int(response.status)
    except HTTPError as exc:
        raw = exc.read()
        status = int(exc.code)
    except URLError as exc:
        raise ServiceError(f"service injoignable: {exc}", EXIT_NOT_RUNNING) from exc
    try:
        payload = json.loads(raw.decode("utf-8")) if raw else {}
    except json.JSONDecodeError as exc:
        raise ServiceError("réponse non JSON", 7) from exc
    if not isinstance(payload, dict):
        raise ServiceError("réponse invalide", 7)
    return status, payload


def port_open(host: str, port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(0.3)
        return sock.connect_ex((host, port)) == 0
