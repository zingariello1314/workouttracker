"""Connecteur Ollama HTTP local (stdlib uniquement)."""

from __future__ import annotations

import json
import socket
from typing import Any, Iterator
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen

from .base import (
    ChatMessage,
    GenerationParams,
    LLMProvider,
    ProviderCapabilities,
    StreamDelta,
)
from .errors import (
    GenerationCancelled,
    GenerationTimeout,
    IncompleteStream,
    InvalidProviderConfig,
    MalformedResponse,
    ModelMissing,
    OllamaAbsent,
    OllamaStopped,
    ProviderError,
    RemoteModelForbidden,
)


def assert_loopback_base(url: str) -> str:
    parsed = urlparse(url)
    if parsed.scheme != "http":
        raise InvalidProviderConfig("seul http://127.0.0.1 est autorisé pour Ollama")
    host = (parsed.hostname or "").lower()
    if host not in {"127.0.0.1", "localhost"}:
        raise RemoteModelForbidden(f"URL Ollama non locale refusée: {host}")
    if parsed.username or parsed.password:
        raise InvalidProviderConfig("identifiants dans l'URL refusés")
    if parsed.path not in {"", "/"}:
        raise InvalidProviderConfig("chemin d'URL Ollama non autorisé")
    port = parsed.port or 11434
    return f"http://127.0.0.1:{port}"


class OllamaProvider(LLMProvider):
    def __init__(
        self,
        base_url: str = "http://127.0.0.1:11434",
        *,
        connect_timeout_s: float = 2.0,
        read_timeout_s: float = 120.0,
    ) -> None:
        self.base_url = assert_loopback_base(base_url)
        self.connect_timeout_s = connect_timeout_s
        self.read_timeout_s = read_timeout_s
        # Fermeture du transport HTTP actif (annulation hors boucle readline).
        self._active_close = None

    def name(self) -> str:
        return "ollama"

    def abort_active(self) -> bool:
        """Ferme le flux HTTP client→Ollama en cours. N'est pas un abort runner GPU prouvé."""
        close = self._active_close
        if not close:
            return False
        try:
            close()
            return True
        except Exception:  # noqa: BLE001
            return False

    def _request(
        self,
        method: str,
        path: str,
        *,
        body: dict[str, Any] | None = None,
        stream: bool = False,
        timeout: float | None = None,
    ):
        url = f"{self.base_url}{path}"
        data = None
        headers = {"Host": "127.0.0.1", "Accept": "application/json"}
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
            headers["Content-Length"] = str(len(data))
        req = Request(url, data=data, headers=headers, method=method)
        to = timeout if timeout is not None else self.read_timeout_s
        try:
            return urlopen(req, timeout=to)
        except HTTPError as exc:
            raw = exc.read().decode("utf-8", errors="replace")
            if exc.code == 404 and "model" in raw.lower():
                raise ModelMissing(raw or "modèle absent") from exc
            raise OllamaStopped(f"HTTP {exc.code}: {raw[:200]}") from exc
        except URLError as exc:
            reason = str(exc.reason) if getattr(exc, "reason", None) else str(exc)
            if isinstance(exc.reason, socket.timeout) or "timed out" in reason.lower():
                raise GenerationTimeout("délai Ollama dépassé") from exc
            raise OllamaAbsent(f"Ollama injoignable: {reason}") from exc
        except TimeoutError as exc:
            raise GenerationTimeout("délai Ollama dépassé") from exc

    def available(self) -> bool:
        try:
            with self._request("GET", "/api/tags", timeout=self.connect_timeout_s) as resp:
                resp.read(64)
            return True
        except ProviderError:
            return False

    def capabilities(self) -> ProviderCapabilities:
        models = []
        details: dict[str, Any] = {"baseUrl": self.base_url, "localOnly": True}
        try:
            listed = self.list_models()
            models = [m.get("name") or m.get("id") or "" for m in listed]
            details["modelCount"] = len(models)
        except ProviderError as exc:
            details["probeError"] = type(exc).__name__
        return ProviderCapabilities(
            name="ollama",
            streaming=True,
            tools=True,
            local_only=True,
            models=tuple(m for m in models if m),
            details=details,
        )

    def list_models(self) -> list[dict[str, Any]]:
        with self._request("GET", "/api/tags", timeout=self.connect_timeout_s) as resp:
            raw = resp.read()
        try:
            data = json.loads(raw.decode("utf-8"))
        except json.JSONDecodeError as exc:
            raise MalformedResponse("tags Ollama illisibles") from exc
        out = []
        for item in data.get("models") or []:
            name = item.get("name") or ""
            # Heuristique : refuser les noms explicitement cloud / remote.
            lowered = name.lower()
            if "cloud" in lowered or lowered.startswith("http"):
                continue
            out.append(
                {
                    "id": name,
                    "name": name,
                    "digest": item.get("digest"),
                    "size": item.get("size"),
                    "details": item.get("details") or {},
                    "local": True,
                }
            )
        return out

    def ensure_local(self, model: str) -> None:
        if not model or "://" in model or model.lower().startswith("cloud"):
            raise RemoteModelForbidden(f"modèle distant interdit: {model}")
        names = {m["name"] for m in self.list_models()}
        if model not in names and f"{model}:latest" not in names:
            # Autoriser préfixe tag (qwen3.5:4b déjà tagué)
            if not any(n == model or n.startswith(model + ":") for n in names):
                raise ModelMissing(f"modèle absent localement: {model}")

    def version(self) -> str | None:
        try:
            with self._request("GET", "/api/version", timeout=self.connect_timeout_s) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            return str(data.get("version") or "")
        except Exception:  # noqa: BLE001
            return None

    def generate_stream(
        self,
        messages: list[ChatMessage],
        params: GenerationParams,
        *,
        cancel_event,
    ) -> Iterator[StreamDelta]:
        self.ensure_local(params.model)
        payload = {
            "model": params.model,
            "stream": True,
            "keep_alive": params.keep_alive,
            "options": {
                "temperature": params.temperature,
                "top_p": params.top_p,
                "num_ctx": params.num_ctx,
            },
            "messages": [{"role": m.role, "content": m.content} for m in messages],
        }
        if params.max_tokens is not None:
            payload["options"]["num_predict"] = params.max_tokens
        if params.think is not None:
            payload["think"] = bool(params.think)

        resp = self._request("POST", "/api/chat", body=payload, stream=True)

        finished = False
        closed_early = False

        def _close_transport() -> None:
            nonlocal closed_early
            if closed_early:
                return
            closed_early = True
            try:
                # Ferme la connexion HTTP client→Ollama. Ce n'est PAS une API d'abort
                # documentée ; effet sur le runner mesuré expérimentalement (MA2-C).
                resp.close()
            except Exception:  # noqa: BLE001
                pass

        self._active_close = _close_transport
        try:
            while True:
                if cancel_event.is_set():
                    _close_transport()
                    yield StreamDelta(text="", done=True, cancelled=True)
                    raise GenerationCancelled("annulé")
                line = resp.readline()
                if not line:
                    break
                line = line.strip()
                if not line:
                    continue
                try:
                    event = json.loads(line.decode("utf-8"))
                except json.JSONDecodeError as exc:
                    raise MalformedResponse("chunk Ollama non JSON") from exc
                if event.get("error"):
                    raise MalformedResponse(str(event["error"]))
                msg = event.get("message") or {}
                piece = msg.get("content") or ""
                thinking = msg.get("thinking") or ""
                tool_calls = msg.get("tool_calls") or []
                done = bool(event.get("done"))
                metrics = {}
                if done:
                    finished = True
                    for key in (
                        "total_duration",
                        "load_duration",
                        "prompt_eval_count",
                        "prompt_eval_duration",
                        "eval_count",
                        "eval_duration",
                        "done_reason",
                    ):
                        if key in event:
                            metrics[key] = event[key]
                if piece or thinking or tool_calls:
                    yield StreamDelta(
                        text=piece,
                        done=False,
                        raw=event,
                        tool_calls=list(tool_calls) if tool_calls else [],
                        thinking=thinking,
                    )
                if done:
                    yield StreamDelta(text="", done=True, metrics=metrics, raw=event)
                    break
                # Re-check cancel after chaque chunk (fermeture transport immédiate).
                if cancel_event.is_set():
                    _close_transport()
                    yield StreamDelta(text="", done=True, cancelled=True)
                    raise GenerationCancelled("annulé")
        finally:
            self._active_close = None
            _close_transport()
        if not finished and not cancel_event.is_set():
            raise IncompleteStream("flux Ollama interrompu avant done")

    def unload(self, model: str) -> None:
        # keep_alive=0 demande le déchargement sans arrêter le démon Ollama.
        body = {"model": model, "keep_alive": 0, "prompt": "", "stream": False}
        try:
            with self._request("POST", "/api/generate", body=body, timeout=30) as resp:
                resp.read()
        except ProviderError:
            return

    def preload(self, model: str, params: GenerationParams) -> None:
        self.ensure_local(model)
        body = {
            "model": model,
            "keep_alive": params.keep_alive,
            "prompt": "",
            "stream": False,
            "options": {"num_ctx": params.num_ctx},
        }
        with self._request("POST", "/api/generate", body=body, timeout=180) as resp:
            resp.read()
