"""Pont hôte MA3-C — opérations prédéfinies Momentum Assistant + Ollama portable.

Sécurité (MA3-C P0) :
- Loopback obligatoire (client TCP).
- Authentification Momentum Bearer obligatoire sur toutes les routes.
- Origin / Host contrôlés (anti-CSRF navigateur).
- Rate-limit sur pair-challenge.
- Aucun chemin d'exécutable ni argument libre depuis le navigateur.
- Jeton maître jamais renvoyé.
"""

from __future__ import annotations

import json
import subprocess
import sys
import time
import urllib.error
import urllib.request
from collections import defaultdict, deque
from pathlib import Path
from typing import Any, Callable, Optional
from urllib.parse import urlsplit

from fastapi import FastAPI, Header, HTTPException, Request

REPO_ROOT = Path(__file__).resolve().parents[1]
ASSISTANT_DIR = REPO_ROOT / "assistant"
OLLAMA_SCRIPT = ASSISTANT_DIR / "scripts" / "ollama_portable.py"

ALLOWED_ORIGINS = frozenset(
    {
        "http://127.0.0.1:3001",
        "http://localhost:3001",
        "http://127.0.0.1:5173",
        "http://localhost:5173",
        "http://127.0.0.1:4173",
        "http://localhost:4173",
    }
)
LOCAL_BROWSER_ORIGINS = (
    "http://127.0.0.1:3001",
    "http://localhost:3001",
)

# Rate limit pair-challenge : 8 / 60s / client IP (aligné pairing assistant)
_PAIR_HITS: dict[str, deque[float]] = defaultdict(deque)
_PAIR_WINDOW_S = 60.0
_PAIR_MAX = 8


def _is_loopback(request: Request) -> bool:
    host = (request.client.host if request.client else "") or ""
    return host in {"127.0.0.1", "::1", "localhost", "testclient"}


def _assistant_python() -> Path:
    win = sys.platform.startswith("win")
    venv_py = ASSISTANT_DIR / ".venv" / ("Scripts" if win else "bin") / ("python.exe" if win else "python")
    if venv_py.exists():
        return venv_py
    root_py = REPO_ROOT / ".venv" / ("Scripts" if win else "bin") / ("python.exe" if win else "python")
    if root_py.exists():
        return root_py
    return Path(sys.executable)


def _normalize_origin(value: Optional[str]) -> Optional[str]:
    if not value:
        return None
    raw = value.strip()
    if not raw or raw == "null":
        return None
    parts = urlsplit(raw)
    if parts.scheme not in {"http", "https"} or not parts.hostname:
        return None
    if parts.port is None:
        port = 443 if parts.scheme == "https" else 80
    else:
        port = parts.port
    return f"{parts.scheme}://{parts.hostname}:{port}"


def _check_origin_host(request: Request) -> None:
    """Refuse les pages étrangères même en loopback (CSRF navigateur)."""
    origin = _normalize_origin(request.headers.get("origin"))
    referer = request.headers.get("referer")
    ref_origin = None
    if referer:
        parts = urlsplit(referer)
        if parts.scheme and parts.hostname:
            port = parts.port or (443 if parts.scheme == "https" else 80)
            ref_origin = f"{parts.scheme}://{parts.hostname}:{port}"

    # Requêtes navigateur : Origin ou Referer doit matcher l'allowlist locale.
    if origin:
        if origin not in ALLOWED_ORIGINS:
            raise HTTPException(status_code=403, detail="origine non autorisée")
        return
    if ref_origin:
        if ref_origin not in ALLOWED_ORIGINS:
            raise HTTPException(status_code=403, detail="referer non autorisé")
        return

    # Appels non-navigateur (scripts locaux) : Host loopback uniquement.
    host = (request.headers.get("host") or "").split("%")[0].lower()
    if host.startswith("127.0.0.1:") or host.startswith("localhost:"):
        return
    if host in {"127.0.0.1", "localhost"}:
        return
    raise HTTPException(status_code=403, detail="Host non autorisé pour assistant-host")


def _rate_limit_pair(request: Request) -> None:
    ip = (request.client.host if request.client else "unknown") or "unknown"
    now = time.time()
    q = _PAIR_HITS[ip]
    while q and now - q[0] > _PAIR_WINDOW_S:
        q.popleft()
    if len(q) >= _PAIR_MAX:
        raise HTTPException(status_code=429, detail="trop de pair-challenge")
    q.append(now)


def _ensure_local_browser_origins() -> dict[str, Any]:
    """Fusionne uniquement les origines Vite locales déjà dans ALLOWED_ORIGINS."""
    sys.path.insert(0, str(ASSISTANT_DIR))
    try:
        from momentum_assistant.paths import config_path, resolve_home  # type: ignore
        from momentum_assistant.config import ensure_config, parse_config, save_config  # type: ignore

        home = resolve_home(None)
        path = config_path(home)
        cfg = ensure_config(path)
        current = list(cfg.browser_origins)
        changed = False
        for origin in LOCAL_BROWSER_ORIGINS:
            if origin not in current and origin in ALLOWED_ORIGINS:
                current.append(origin)
                changed = True
        if changed:
            data = cfg.to_dict()
            data["browserOrigins"] = current
            new_cfg = parse_config(data)
            save_config(path, new_cfg)
            current = list(new_cfg.browser_origins)
        return {
            "ok": True,
            "changed": changed,
            "browserOrigins": current,
            "configPath": str(path),
            "widenedBeyondAllowlist": False,
        }
    except Exception as exc:  # noqa: BLE001
        return {"ok": False, "error": "origins_ensure_failed", "message": str(exc)}
    finally:
        if str(ASSISTANT_DIR) in sys.path:
            try:
                sys.path.remove(str(ASSISTANT_DIR))
            except ValueError:
                pass


def _run_ollama(action: str) -> dict[str, Any]:
    if not OLLAMA_SCRIPT.exists():
        return {"ok": False, "error": "ollama_script_missing", "path": str(OLLAMA_SCRIPT)}
    py = _assistant_python()
    try:
        completed = subprocess.run(
            [str(py), str(OLLAMA_SCRIPT), action],
            cwd=str(ASSISTANT_DIR),
            capture_output=True,
            text=True,
            timeout=90 if action == "start" else 45,
            check=False,
            env={**dict(__import__("os").environ), "PYTHONUNBUFFERED": "1"},
        )
    except subprocess.TimeoutExpired:
        return {"ok": False, "error": "ollama_timeout", "action": action}
    except Exception as exc:  # noqa: BLE001
        return {"ok": False, "error": "ollama_spawn_failed", "message": str(exc)}

    stdout = (completed.stdout or "").strip()
    parsed: Any = None
    if stdout:
        try:
            parsed = json.loads(stdout)
        except json.JSONDecodeError:
            parsed = {"raw": stdout[:2000]}
    ok = completed.returncode == 0
    if action == "status" and isinstance(parsed, dict):
        # Statut informatif : ok si le script a pu classifier (rc 0).
        ok = completed.returncode == 0
    if action == "stop" and isinstance(parsed, dict):
        # rc 3 = refus correct d'une instance non propriétaire (pas un échec propriétaire).
        if completed.returncode == 3:
            ok = True
            parsed = {**parsed, "refusedNonOwned": True}
        elif completed.returncode == 0:
            ok = not bool(parsed.get("ownedAliveAfter"))
        else:
            ok = False
    return {
        "ok": ok,
        "action": action,
        "returncode": completed.returncode,
        "result": parsed,
        "stderr": ((completed.stderr or "").strip()[:1500] or None),
        "ownedPortableOnly": True,
    }


def _run_supervisor(action: str) -> dict[str, Any]:
    origins = _ensure_local_browser_origins() if action == "start" else None
    py = _assistant_python()
    cmd = [str(py), "-m", "momentum_assistant.supervisor", action]
    try:
        completed = subprocess.run(
            cmd,
            cwd=str(ASSISTANT_DIR),
            capture_output=True,
            text=True,
            timeout=45,
            check=False,
            env={**dict(__import__("os").environ), "PYTHONUNBUFFERED": "1"},
        )
    except subprocess.TimeoutExpired:
        return {"ok": False, "error": "timeout", "action": action}
    except Exception as exc:  # noqa: BLE001
        return {"ok": False, "error": "spawn_failed", "message": str(exc), "action": action}

    stdout = (completed.stdout or "").strip()
    stderr = (completed.stderr or "").strip()
    parsed: Any = None
    if stdout:
        try:
            parsed = json.loads(stdout)
        except json.JSONDecodeError:
            parsed = {"raw": stdout[:2000]}
    ok = completed.returncode == 0
    if isinstance(parsed, dict) and "ok" in parsed:
        ok = bool(parsed.get("ok")) and ok
    out = {
        "ok": ok,
        "action": action,
        "returncode": completed.returncode,
        "result": parsed,
        "stderr": stderr[:1500] if stderr else None,
        "python": str(py),
        "loadsLlm": False,
        "masterTokenExposed": False,
    }
    if origins is not None:
        out["browserOriginsEnsure"] = origins
    return out


def _read_master_token() -> Optional[str]:
    sys.path.insert(0, str(ASSISTANT_DIR))
    try:
        from momentum_assistant.paths import resolve_home, token_path  # type: ignore

        home = resolve_home(None)
        tp = token_path(home)
        if not tp.exists():
            return None
        return tp.read_text(encoding="utf-8").strip() or None
    except Exception:  # noqa: BLE001
        return None
    finally:
        if str(ASSISTANT_DIR) in sys.path:
            try:
                sys.path.remove(str(ASSISTANT_DIR))
            except ValueError:
                pass


def _assistant_base_url() -> str:
    return "http://127.0.0.1:8791"


def _assistant_master_post(path: str, payload: dict[str, Any], *, timeout: float = 10) -> dict[str, Any]:
    token = _read_master_token()
    if not token:
        return {
            "ok": False,
            "error": "master_token_missing",
            "message": "Jeton maître introuvable sur le profil local",
            "masterTokenExposed": False,
        }
    raw = json.dumps(payload or {}).encode("utf-8")
    req = urllib.request.Request(
        f"{_assistant_base_url()}{path}",
        data=raw,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            # Port requis : certains parseurs Host / politiques locales attendent host:port.
            "Host": "127.0.0.1:8791",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            body = json.loads(resp.read().decode("utf-8"))
            result = body.get("result") if isinstance(body, dict) else {}
            return {
                "ok": True,
                "result": result if isinstance(result, dict) else {},
                "status": getattr(resp, "status", 200),
                "masterTokenExposed": False,
            }
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:500]
        return {
            "ok": False,
            "error": "assistant_http",
            "status": exc.code,
            "detail": detail,
            "masterTokenExposed": False,
        }
    except Exception as exc:  # noqa: BLE001
        return {
            "ok": False,
            "error": "assistant_unreachable",
            "message": str(exc),
            "masterTokenExposed": False,
        }


def _pair_challenge(*, durable_owner_id: str | None = None) -> dict[str, Any]:
    payload: dict[str, Any] = {}
    if durable_owner_id:
        payload["durableOwnerId"] = str(durable_owner_id)
    out = _assistant_master_post("/v1/pair/challenge", payload)
    if not out.get("ok"):
        return {
            "ok": False,
            "error": out.get("error") or "challenge_failed",
            "status": out.get("status"),
            "detail": out.get("detail"),
            "message": out.get("message"),
            "masterTokenExposed": False,
        }
    result = out.get("result") or {}
    return {
        "ok": True,
        "code": result.get("code"),
        "expiresInSeconds": result.get("expiresInSeconds"),
        "durableOwnerBound": bool(result.get("durableOwnerBound")),
        "masterTokenExposed": False,
    }


def _privacy_locks_path() -> Path:
    sys.path.insert(0, str(ASSISTANT_DIR))
    try:
        from momentum_assistant.paths import resolve_home  # type: ignore

        return resolve_home(None) / "privacy_locks.json"
    finally:
        if str(ASSISTANT_DIR) in sys.path:
            try:
                sys.path.remove(str(ASSISTANT_DIR))
            except ValueError:
                pass


def _write_durable_owner_lock(*, durable_owner_id: str, locked: bool) -> dict[str, Any]:
    """Filet disque : même si le processus assistant est down, le prochain démarrage refuse l'appairage."""
    owner = str(durable_owner_id or "").strip()
    if not owner:
        return {"ok": False, "error": "owner_missing"}
    path = _privacy_locks_path()
    try:
        data: dict[str, Any] = {"lockedOwners": {}, "lockEpoch": {}}
        if path.is_file():
            try:
                loaded = json.loads(path.read_text(encoding="utf-8"))
                if isinstance(loaded, dict):
                    data = loaded
            except json.JSONDecodeError:
                pass
        locked_owners = dict(data.get("lockedOwners") or {})
        epochs = dict(data.get("lockEpoch") or {})
        if locked:
            locked_owners[owner] = time.time()
            epochs[owner] = int(epochs.get(owner, 0) or 0) + 1
        else:
            locked_owners.pop(owner, None)
        payload = {
            "lockedOwners": locked_owners,
            "lockEpoch": epochs,
            "updatedAt": time.time(),
            "contract": "host durable lock file — applied by PairingStore on assistant start",
        }
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(path.suffix + ".tmp")
        tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        tmp.replace(path)
        return {"ok": True, "path": str(path), "epoch": int(epochs.get(owner, 0) or 0)}
    except Exception as exc:  # noqa: BLE001
        return {"ok": False, "error": "durable_lock_write_failed", "message": str(exc)}


def _assistant_port_listening() -> bool:
    import socket

    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.settimeout(0.4)
    try:
        return sock.connect_ex(("127.0.0.1", 8791)) == 0
    except OSError:
        return False
    finally:
        try:
            sock.close()
        except OSError:
            pass


def _privacy_lock(*, durable_owner_id: str) -> dict[str, Any]:
    out = _assistant_master_post(
        "/v1/privacy/lock",
        {"durableOwnerId": str(durable_owner_id)},
        timeout=8,
    )
    if not out.get("ok"):
        # Une seule reprise si le service répond encore (timeout / course).
        out = _assistant_master_post(
            "/v1/privacy/lock",
            {"durableOwnerId": str(durable_owner_id)},
            timeout=10,
        )
    if out.get("ok"):
        durable = _write_durable_owner_lock(durable_owner_id=durable_owner_id, locked=True)
        out = {
            **out,
            "durableLock": durable,
            "serverRevocationConfirmed": True,
            "closedOnFailure": False,
        }
        return out
    # Transmission échouée : poser le verrou durable immédiatement.
    # Si l'assistant écoute encore, PairingStore.get_session relit le fichier →
    # fenêtre résiduelle ≈ 1 requête en vol (échec fermé proportionné, pas restart).
    durable = _write_durable_owner_lock(durable_owner_id=durable_owner_id, locked=True)
    assistant_up = _assistant_port_listening()
    return {
        **out,
        "ok": False,
        "serverRevocationConfirmed": False,
        "durableLockQueued": bool(durable.get("ok")),
        "durableLock": durable,
        "closedOnFailure": bool(assistant_up and durable.get("ok")),
        "residualWindow": "next_authenticated_request_or_one_inflight" if assistant_up else "until_assistant_restart_loads_file",
        "note": (
            "Révocation live non confirmée. Verrou durable posé. "
            "Si l'assistant reste actif, les sessions du propriétaire sont refusées "
            "dès la prochaine validation (relecture privacy_locks.json) — "
            "ce n'est pas une purge sessionStorage ni un simple filet au redémarrage."
        ),
    }


def _privacy_unlock(*, durable_owner_id: str) -> dict[str, Any]:
    out = _assistant_master_post(
        "/v1/privacy/unlock",
        {"durableOwnerId": str(durable_owner_id)},
        timeout=8,
    )
    durable = _write_durable_owner_lock(durable_owner_id=durable_owner_id, locked=False)
    if out.get("ok"):
        return {**out, "durableLock": durable}
    return {
        **out,
        "durableUnlockQueued": bool(durable.get("ok")),
        "durableLock": durable,
    }


def _combined_status() -> dict[str, Any]:
    assistant = _run_supervisor("status")
    ollama = _run_ollama("status")
    ollama_result = ollama.get("result") if isinstance(ollama.get("result"), dict) else {}
    owned_alive = bool(ollama_result.get("ownedAlive") or ollama_result.get("alive"))
    http_ready = bool(ollama_result.get("httpReady"))
    ownership = ollama_result.get("ownershipClass")
    cause = None
    if not owned_alive:
        if ownership in {"path_only_untracked", "foreign"}:
            cause = f"non_owned_instance:{ownership}"
        elif http_ready:
            cause = "http_ready_without_owned_process"
        else:
            cause = "daemon_stopped_or_pid_stale"
    return {
        "ok": True,
        "assistant": assistant,
        "ollama": ollama,
        "masterTokenExposed": False,
        "diagnosis": {
            "assistantAlive": bool((assistant.get("result") or {}).get("alive")),
            "ollamaAlive": owned_alive,
            "ollamaHttpReady": http_ready,
            "ollamaOwnershipClass": ownership,
            "causeIfOllamaDown": cause,
        },
    }


def _combined_start() -> dict[str, Any]:
    ollama = _run_ollama("start")
    assistant = _run_supervisor("start")
    return {
        "ok": bool(ollama.get("ok")) and bool(assistant.get("ok")),
        "ollama": ollama,
        "assistant": assistant,
        "masterTokenExposed": False,
        "loadsLlm": False,
        "note": "Ollama portable démarré avant le service assistant ; aucun preload modèle.",
    }


def _combined_stop() -> dict[str, Any]:
    assistant = _run_supervisor("stop")
    ollama = _run_ollama("stop")
    # Relecture post-arrêt : ne jamais annoncer un arrêt complet si une instance propriétaire reste.
    post = _run_ollama("status")
    post_result = post.get("result") if isinstance(post.get("result"), dict) else {}
    owned_still = bool(post_result.get("ownedAlive"))
    ollama_ok = bool(ollama.get("ok")) and not owned_still
    return {
        "ok": bool(assistant.get("ok")) and ollama_ok,
        "assistant": assistant,
        "ollama": ollama,
        "ollamaPostStatus": post,
        "ownedOllamaStillAlive": owned_still,
        "nonOwnedOllamaRemaining": post_result.get("ownershipClass")
        in {"path_only_untracked", "foreign"},
        "masterTokenExposed": False,
    }


def register_assistant_host_routes(
    app: FastAPI,
    get_user_from_access_token: Optional[Callable[..., Any]] = None,
) -> None:
    def _require_user(authorization: Optional[str]) -> Any:
        if get_user_from_access_token is None:
            raise HTTPException(status_code=503, detail="auth Momentum indisponible")
        user = get_user_from_access_token(authorization)
        if not user:
            raise HTTPException(status_code=401, detail="authentification Momentum requise")
        return user

    def _guard(request: Request, authorization: Optional[str]) -> Any:
        if not _is_loopback(request):
            raise HTTPException(status_code=403, detail="assistant-host réservé au loopback")
        _check_origin_host(request)
        return _require_user(authorization)

    @app.get("/api/v1/assistant-host/status")
    async def assistant_host_status(
        request: Request, authorization: Optional[str] = Header(default=None)
    ):
        _guard(request, authorization)
        return _combined_status()

    @app.post("/api/v1/assistant-host/start")
    async def assistant_host_start(
        request: Request, authorization: Optional[str] = Header(default=None)
    ):
        _guard(request, authorization)
        return _combined_start()

    @app.post("/api/v1/assistant-host/stop")
    async def assistant_host_stop(
        request: Request, authorization: Optional[str] = Header(default=None)
    ):
        _guard(request, authorization)
        return _combined_stop()

    def _user_durable_id(user: Any) -> Optional[str]:
        try:
            if hasattr(user, "keys") and "id" in user.keys():
                return str(user["id"])
            if isinstance(user, dict) and user.get("id") is not None:
                return str(user["id"])
            if getattr(user, "id", None) is not None:
                return str(user.id)
        except Exception:  # noqa: BLE001
            return None
        return None

    @app.post("/api/v1/assistant-host/pair-challenge")
    async def assistant_host_pair_challenge(
        request: Request, authorization: Optional[str] = Header(default=None)
    ):
        user = _guard(request, authorization)
        _rate_limit_pair(request)
        durable_owner_id = _user_durable_id(user)
        return _pair_challenge(durable_owner_id=durable_owner_id)

    @app.post("/api/v1/assistant-host/privacy-lock")
    async def assistant_host_privacy_lock(
        request: Request, authorization: Optional[str] = Header(default=None)
    ):
        """Verrouillage Momentum → révocation serveur (même si MI non monté)."""
        user = _guard(request, authorization)
        durable_owner_id = _user_durable_id(user)
        if not durable_owner_id:
            return {"ok": False, "error": "owner_missing", "masterTokenExposed": False}
        out = _privacy_lock(durable_owner_id=durable_owner_id)
        out["durableOwnerBound"] = True
        # Ne pas inventer un « échec fermé » si la révocation live n'est pas confirmée.
        if "closedOnFailure" not in out:
            out["closedOnFailure"] = False
        out["serverRevocationConfirmed"] = bool(out.get("ok")) and out.get(
            "serverRevocationConfirmed", True
        ) is not False
        return out

    @app.post("/api/v1/assistant-host/privacy-unlock")
    async def assistant_host_privacy_unlock(
        request: Request, authorization: Optional[str] = Header(default=None)
    ):
        """Déverrouille le propriétaire sans réactiver les anciens jetons."""
        user = _guard(request, authorization)
        durable_owner_id = _user_durable_id(user)
        if not durable_owner_id:
            return {"ok": False, "error": "owner_missing", "masterTokenExposed": False}
        out = _privacy_unlock(durable_owner_id=durable_owner_id)
        out["durableOwnerBound"] = True
        return out
