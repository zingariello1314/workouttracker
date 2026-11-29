"""CLI de démonstration conversationnelle — passe par le service HTTP, pas Ollama direct."""

from __future__ import annotations

import json
import sys
import threading
import time
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from . import protocol
from .config import load_config
from .paths import config_path, token_path
from .tokenstore import read_token


def _auth_headers(home: Path) -> tuple[int, dict[str, str]]:
    config = load_config(config_path(home))
    token = read_token(token_path(home))
    headers = {
        "Host": "127.0.0.1",
        "Authorization": f"Bearer {token}",
        "Accept": "application/json",
        "X-Request-Id": protocol.new_request_id(),
    }
    return config.port, headers


def api_json(home: Path, method: str, path: str, body: dict | None = None) -> dict[str, Any]:
    port, headers = _auth_headers(home)
    data = None
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        headers = {
            **headers,
            "Content-Type": "application/json",
            "Content-Length": str(len(data)),
        }
    req = Request(f"http://127.0.0.1:{port}{path}", data=data, headers=headers, method=method)
    with urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def stream_message(home: Path, conversation_id: str, text: str, *, on_delta) -> dict[str, Any]:
    port, headers = _auth_headers(home)
    payload = json.dumps({"text": text}).encode("utf-8")
    headers = {
        **headers,
        "Content-Type": "application/json",
        "Content-Length": str(len(payload)),
        "Accept": "text/event-stream",
        "X-Request-Id": protocol.new_request_id(),
    }
    req = Request(
        f"http://127.0.0.1:{port}/v1/conversations/{conversation_id}/messages",
        data=payload,
        headers=headers,
        method="POST",
    )
    last: dict[str, Any] = {}
    with urlopen(req, timeout=300) as resp:
        buffer = b""
        while True:
            chunk = resp.read(1)
            if not chunk:
                break
            buffer += chunk
            while b"\n\n" in buffer:
                block, buffer = buffer.split(b"\n\n", 1)
                event_name = "message"
                data_line = ""
                for raw_line in block.split(b"\n"):
                    line = raw_line.decode("utf-8", errors="replace")
                    if line.startswith("event:"):
                        event_name = line[6:].strip()
                    elif line.startswith("data:"):
                        data_line = line[5:].strip()
                if not data_line:
                    continue
                event = json.loads(data_line)
                last = event
                if event_name == "text.delta" or event.get("type") == "text.delta":
                    piece = (event.get("result") or {}).get("text") or ""
                    if piece:
                        on_delta(piece)
                elif event.get("type") == "error":
                    err = event.get("error") or {}
                    on_delta(f"\n[erreur {err.get('code')}: {err.get('message')}]\n")
                elif event.get("type") == "cancel":
                    on_delta("\n[annulé]\n")
    return last


def run_chat(home: Path) -> int:
    print("MOMENTUM ASSISTANT")
    try:
        provider = api_json(home, "GET", "/v1/provider")
    except Exception as exc:  # noqa: BLE001
        print(f"Service injoignable ({exc}). Démarrez-le d'abord.", file=sys.stderr)
        return 6
    result = provider.get("result") or {}
    print(f"Provider : {result.get('provider')}")
    print(f"Modèle : {result.get('modelConfigured')}")
    print(f"Disponible : {result.get('available')}")
    print("Mode : local")
    print("Accès aux données Momentum : désactivé")
    print()
    print("Commandes : /new  /reset  /status  /cancel  /quit")
    print()

    conv = api_json(home, "POST", "/v1/conversations", {})
    conversation_id = (conv.get("result") or {}).get("id") or conv.get("conversationId")
    if not conversation_id:
        print("échec création conversation", file=sys.stderr)
        return 7

    cancel_flag = {"active": False, "requestId": None}

    def cancel_worker() -> None:
        # Annulation via entrée stdin concurrente non triviale sous Windows ;
        # exposer /cancel CLI : l'utilisateur peut taper /cancel entre messages.
        return None

    while True:
        try:
            line = input("Vous > ").strip()
        except (EOFError, KeyboardInterrupt):
            print()
            break
        if not line:
            continue
        if line in {"/quit", "/exit", ":q"}:
            break
        if line == "/new":
            conv = api_json(home, "POST", "/v1/conversations", {})
            conversation_id = (conv.get("result") or {}).get("id")
            print("(nouvelle conversation)")
            continue
        if line == "/reset":
            api_json(home, "POST", f"/v1/conversations/{conversation_id}/reset", {})
            print("(contexte réinitialisé)")
            continue
        if line == "/status":
            st = api_json(home, "GET", "/v1/provider")
            print(json.dumps(st.get("result"), ensure_ascii=False, indent=2))
            continue
        if line == "/cancel":
            api_json(home, "POST", f"/v1/conversations/{conversation_id}/cancel", {})
            print("(annulation demandée)")
            continue

        sys.stdout.write("Momentum > ")
        sys.stdout.flush()

        def on_delta(piece: str) -> None:
            sys.stdout.write(piece)
            sys.stdout.flush()

        try:
            stream_message(home, conversation_id, line, on_delta=on_delta)
        except HTTPError as exc:
            print(f"\n[HTTP {exc.code}]")
        except URLError as exc:
            print(f"\n[connexion: {exc}]")
        print()
        print()
    return 0
