"""Routes Atmosphere Media Bridge + Audio Engine — lab isolé.

Sécurité :
- Client loopback obligatoire.
- Origin allowlist (si Origin présent).
- Session lab Bearer pour commandes, capture audio, préférences session.
- Snapshot / health lecture seule : Origin + loopback.
- Consentements control/audio côté serveur, révocables + kill-switch.
"""

from __future__ import annotations

import asyncio
import logging
from typing import Any, Optional

from fastapi import APIRouter, FastAPI, Header, HTTPException, Query, Request, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field

import atmosphere_audio_engine as audio_engine
import atmosphere_media_bridge as media_bridge
from atmosphere_lab_auth import (
    create_lab_session,
    get_session,
    invalidate_lab_session,
    rate_limit,
    require_audio,
    require_control,
    set_audio_flag,
    set_control_flag,
    verify_lab_token,
    verify_ws_token,
)

logger = logging.getLogger("zlib.atmosphere")

router = APIRouter(prefix="/api/v1/atmosphere", tags=["atmosphere"])

ALLOWED_ORIGINS = {
    "http://127.0.0.1:3001",
    "http://localhost:3001",
    "http://127.0.0.1:5173",
    "http://localhost:5173",
    # Vite preview / dist non-HMR (même classe de confiance loopback que :5173)
    "http://127.0.0.1:4173",
    "http://localhost:4173",
    "http://127.0.0.1:8000",
    "http://localhost:8000",
}


class ConsentBody(BaseModel):
    allowed: bool = False


class PreferBody(BaseModel):
    sourceAppId: Optional[str] = Field(default=None, max_length=512)
    preferredAppHint: Optional[str] = Field(default=None, max_length=64)


class CommandBody(BaseModel):
    command: str = Field(min_length=1, max_length=32)
    seekMs: Optional[float] = None
    positionMs: Optional[float] = None  # alias


def _client_is_loopback(request: Request) -> bool:
    host = (request.client.host if request.client else "") or ""
    return host in {"127.0.0.1", "::1", "localhost"}


def _require_loopback(request: Request) -> None:
    if not _client_is_loopback(request):
        raise HTTPException(status_code=403, detail="Atmosphere réservé au loopback")


def _origin_ok(origin: Optional[str]) -> bool:
    if not origin:
        return True  # outils locaux / same-origin sans Origin
    return origin in ALLOWED_ORIGINS


def _require_origin(request: Request) -> None:
    if not _origin_ok(request.headers.get("origin")):
        raise HTTPException(status_code=403, detail="Origin non autorisée")


def _ws_origin_ok(websocket: WebSocket) -> bool:
    return _origin_ok(websocket.headers.get("origin"))


def _ws_loopback(websocket: WebSocket) -> bool:
    host = (websocket.client.host if websocket.client else "") or ""
    return host in {"127.0.0.1", "::1", "localhost"}


def _auth_headers(
    authorization: Optional[str],
    x_lab: Optional[str],
):
    return verify_lab_token(authorization, x_lab)


# ── Lab session ────────────────────────────────────────────────────────────


@router.post("/lab/session")
async def lab_session_create(request: Request):
    _require_loopback(request)
    _require_origin(request)
    rate_limit(request, "lab-session", max_hits=10, window_s=60)
    return create_lab_session()


@router.delete("/lab/session")
async def lab_session_delete(
    request: Request,
    authorization: Optional[str] = Header(None),
    x_atmosphere_lab_token: Optional[str] = Header(None, alias="X-Atmosphere-Lab-Token"),
):
    _require_loopback(request)
    _auth_headers(authorization, x_atmosphere_lab_token)
    invalidate_lab_session()
    await media_bridge.set_control_allowed(False)
    await audio_engine.stop_capture()
    audio_engine.get_audio_state().consent = False
    closed_m = await media_bridge.force_close_subscribers("session_ended")
    closed_a = await audio_engine.force_close_audio_subscribers("session_ended")
    return {"ok": True, "invalidated": True, "wsSignaled": closed_m + closed_a}


@router.get("/lab/session")
async def lab_session_status(
    request: Request,
    authorization: Optional[str] = Header(None),
    x_atmosphere_lab_token: Optional[str] = Header(None, alias="X-Atmosphere-Lab-Token"),
):
    _require_loopback(request)
    sess = _auth_headers(authorization, x_atmosphere_lab_token)
    return {
        "ok": True,
        "expiresAt": sess.expires_at,
        "controlAllowed": sess.control_allowed,
        "audioAllowed": sess.audio_allowed,
    }


# ── Consentements ─────────────────────────────────────────────────────────


@router.get("/consent")
async def consent_get(request: Request):
    _require_loopback(request)
    _require_origin(request)
    sess = get_session()
    st = media_bridge.get_bridge_state()
    return {
        "controlAllowed": bool(sess.control_allowed) if sess else st.control_allowed,
        "audioCaptureAllowed": bool(sess.audio_allowed) if sess else audio_engine.get_audio_state().consent,
        "labSessionActive": sess is not None,
        "audioEngine": audio_engine.audio_status(),
    }


@router.post("/consent/control")
@router.post("/media/control-consent")  # alias client A1
async def consent_control(
    body: ConsentBody,
    request: Request,
    authorization: Optional[str] = Header(None),
    x_atmosphere_lab_token: Optional[str] = Header(None, alias="X-Atmosphere-Lab-Token"),
):
    _require_loopback(request)
    _require_origin(request)
    rate_limit(request, "consent-control", max_hits=20)
    sess = _auth_headers(authorization, x_atmosphere_lab_token)
    set_control_flag(body.allowed)
    out = await media_bridge.set_control_allowed(body.allowed and sess.control_allowed)
    return {
        **out,
        "controlAllowed": sess.control_allowed,
        "message": "Commandes autorisées." if body.allowed else "Commandes révoquées.",
    }


@router.post("/consent/audio")
async def consent_audio(
    body: ConsentBody,
    request: Request,
    authorization: Optional[str] = Header(None),
    x_atmosphere_lab_token: Optional[str] = Header(None, alias="X-Atmosphere-Lab-Token"),
):
    _require_loopback(request)
    _require_origin(request)
    rate_limit(request, "consent-audio", max_hits=20)
    sess = _auth_headers(authorization, x_atmosphere_lab_token)
    set_audio_flag(body.allowed)
    # Sync engine consent flag with lab session
    if body.allowed and sess.audio_allowed:
        out = await audio_engine.set_audio_consent(True, prefer_process=True)
    else:
        out = await audio_engine.set_audio_consent(False)
        set_audio_flag(False)
    return {
        **out,
        "audioCaptureAllowed": bool(get_session() and get_session().audio_allowed),
        "message": (
            "Capture audio processus/sortie autorisée (pas de micro, pas d'enregistrement PCM)."
            if body.allowed
            else "Capture audio révoquée — flux libéré."
        ),
    }


# ── Media ─────────────────────────────────────────────────────────────────


@router.get("/media/snapshot")
async def media_snapshot(request: Request):
    _require_loopback(request)
    _require_origin(request)
    rate_limit(request, "snapshot", max_hits=120, window_s=60)
    await media_bridge.ensure_poller()
    return await media_bridge.build_snapshot()


@router.post("/media/prefer-session")
async def media_prefer(
    body: PreferBody,
    request: Request,
    authorization: Optional[str] = Header(None),
    x_atmosphere_lab_token: Optional[str] = Header(None, alias="X-Atmosphere-Lab-Token"),
):
    _require_loopback(request)
    _require_origin(request)
    rate_limit(request, "prefer", max_hits=30)
    _auth_headers(authorization, x_atmosphere_lab_token)
    return await media_bridge.set_preferred_source(
        body.sourceAppId,
        preferred_app_hint=body.preferredAppHint,
    )


@router.post("/media/command")
async def media_command(
    body: CommandBody,
    request: Request,
    authorization: Optional[str] = Header(None),
    x_atmosphere_lab_token: Optional[str] = Header(None, alias="X-Atmosphere-Lab-Token"),
):
    _require_loopback(request)
    _require_origin(request)
    rate_limit(request, "command", max_hits=40, window_s=60)
    sess = _auth_headers(authorization, x_atmosphere_lab_token)
    require_control(sess)
    # Ensure bridge flag matches lab session
    if not media_bridge.get_bridge_state().control_allowed:
        await media_bridge.set_control_allowed(True)
    seek = body.seekMs if body.seekMs is not None else body.positionMs
    seek_i = int(seek) if seek is not None else None
    return await media_bridge.execute_command(body.command, seek_i)


@router.post("/kill")
@router.post("/kill-switch")
async def kill_switch(
    request: Request,
    authorization: Optional[str] = Header(None),
    x_atmosphere_lab_token: Optional[str] = Header(None, alias="X-Atmosphere-Lab-Token"),
):
    _require_loopback(request)
    _require_origin(request)
    # Kill autorisé avec token valide OU sans token si déjà pas de session
    # (fermeture lab) — mais jamais hors loopback.
    sess = get_session()
    if sess is not None:
        try:
            _auth_headers(authorization, x_atmosphere_lab_token)
        except HTTPException:
            raise HTTPException(status_code=401, detail="jeton Atmosphere requis pour kill")
    await media_bridge.set_control_allowed(False)
    await audio_engine.set_audio_consent(False)
    set_control_flag(False)
    set_audio_flag(False)
    invalidate_lab_session()
    closed_m = await media_bridge.force_close_subscribers("kill_switch")
    closed_a = await audio_engine.force_close_audio_subscribers("kill_switch")
    await media_bridge.stop_poller()
    return {"ok": True, "killed": True, "wsSignaled": closed_m + closed_a}


# ── Audio ─────────────────────────────────────────────────────────────────


@router.get("/audio/status")
async def audio_status(request: Request):
    _require_loopback(request)
    _require_origin(request)
    return audio_engine.audio_status()


@router.get("/audio/features")
async def audio_features_once(
    request: Request,
    authorization: Optional[str] = Header(None),
    x_atmosphere_lab_token: Optional[str] = Header(None, alias="X-Atmosphere-Lab-Token"),
):
    _require_loopback(request)
    _require_origin(request)
    sess = _auth_headers(authorization, x_atmosphere_lab_token)
    require_audio(sess)
    feat = audio_engine.get_audio_state().last_features
    return feat or {"source": "none", "energy": 0, "bands": [0] * 8, "silence": True}


@router.post("/audio/start")
async def audio_start(
    request: Request,
    preferProcess: bool = Query(True),
    authorization: Optional[str] = Header(None),
    x_atmosphere_lab_token: Optional[str] = Header(None, alias="X-Atmosphere-Lab-Token"),
):
    _require_loopback(request)
    _require_origin(request)
    rate_limit(request, "audio-start", max_hits=10)
    sess = _auth_headers(authorization, x_atmosphere_lab_token)
    require_audio(sess)
    audio_engine.get_audio_state().consent = True
    return await audio_engine.start_capture(prefer_process=preferProcess)


@router.post("/audio/stop")
async def audio_stop(
    request: Request,
    authorization: Optional[str] = Header(None),
    x_atmosphere_lab_token: Optional[str] = Header(None, alias="X-Atmosphere-Lab-Token"),
):
    _require_loopback(request)
    _require_origin(request)
    _auth_headers(authorization, x_atmosphere_lab_token)
    return await audio_engine.stop_capture()


# ── WebSockets ────────────────────────────────────────────────────────────


def _ws_extract_lab_token(websocket: WebSocket) -> Optional[str]:
    """Bearer header ou sous-protocole `atm.<token>` — jamais ?token= (§16)."""
    auth = websocket.headers.get("authorization")
    if auth and auth.lower().startswith("bearer "):
        return auth[7:].strip() or None
    # Navigateur : pas d’Authorization custom → Sec-WebSocket-Protocol
    for proto in websocket.headers.get("sec-websocket-protocol", "").split(","):
        p = proto.strip()
        if p.lower().startswith("atm."):
            return p[4:].strip() or None
    # §16 : refuser explicitement le jeton en query string (logs / Referer / historique)
    if websocket.query_params.get("token"):
        return None
    return None


@router.websocket("/media/ws")
@router.websocket("/ws/media")
async def ws_media(websocket: WebSocket):
    if not _ws_origin_ok(websocket) or not _ws_loopback(websocket):
        await websocket.close(code=1008)
        return
    token = _ws_extract_lab_token(websocket)
    sess = verify_ws_token(token)
    if sess is None:
        await websocket.close(code=1008)
        return
    # Renvoyer le sous-protocole choisi si le client l’a proposé
    chosen = None
    for proto in websocket.headers.get("sec-websocket-protocol", "").split(","):
        p = proto.strip()
        if p.lower().startswith("atm."):
            chosen = p
            break
    if chosen:
        await websocket.accept(subprotocol=chosen)
    else:
        await websocket.accept()
    q = await media_bridge.subscribe()
    try:
        while True:
            if get_session() is None:
                await websocket.close(code=1008)
                break
            try:
                snap = await asyncio.wait_for(q.get(), timeout=25.0)
                if isinstance(snap, dict) and snap.get("type") in {"session_ended", "kill_switch"}:
                    await websocket.close(code=1008)
                    break
                await websocket.send_json(snap)
            except asyncio.TimeoutError:
                if get_session() is None:
                    await websocket.close(code=1008)
                    break
                await websocket.send_json({"type": "ping"})
            try:
                raw = await asyncio.wait_for(websocket.receive_text(), timeout=0.01)
                if len(raw) > 4096:
                    continue
            except (asyncio.TimeoutError, WebSocketDisconnect):
                pass
    except WebSocketDisconnect:
        pass
    except Exception:  # noqa: BLE001
        logger.debug("media ws closed")
    finally:
        media_bridge.unsubscribe(q)


@router.websocket("/audio/ws")
@router.websocket("/ws/audio")
async def ws_audio(websocket: WebSocket):
    if not _ws_origin_ok(websocket) or not _ws_loopback(websocket):
        await websocket.close(code=1008)
        return
    token = _ws_extract_lab_token(websocket)
    sess = verify_ws_token(token)
    if sess is None or not sess.audio_allowed:
        await websocket.close(code=1008)
        return
    chosen = None
    for proto in websocket.headers.get("sec-websocket-protocol", "").split(","):
        p = proto.strip()
        if p.lower().startswith("atm."):
            chosen = p
            break
    if chosen:
        await websocket.accept(subprotocol=chosen)
    else:
        await websocket.accept()
    try:
        audio_engine.set_main_loop(asyncio.get_running_loop())
    except Exception:  # noqa: BLE001
        pass
    q = await audio_engine.subscribe_audio()
    try:
        while True:
            if get_session() is None:
                await websocket.close(code=1008)
                break
            try:
                feat = await asyncio.wait_for(q.get(), timeout=20.0)
                if isinstance(feat, dict) and feat.get("type") in {"session_ended", "kill_switch"}:
                    await websocket.close(code=1008)
                    break
                await websocket.send_json({"type": "audio", "payload": feat})
            except asyncio.TimeoutError:
                if get_session() is None:
                    await websocket.close(code=1008)
                    break
                await websocket.send_json({"type": "ping"})
    except WebSocketDisconnect:
        pass
    except Exception:  # noqa: BLE001
        logger.debug("audio ws closed")
    finally:
        audio_engine.unsubscribe_audio(q)


@router.get("/health")
async def atmosphere_health(request: Request):
    _require_loopback(request)
    st = media_bridge.get_bridge_state()
    return {
        "ok": True,
        "surface": "atmosphere-lab",
        "gsmtcAvailable": True,
        "controlAllowed": st.control_allowed,
        "audio": audio_engine.audio_status(),
        "labSessionActive": get_session() is not None,
        "mediaSubscribers": len(st.subscribers),
        "audioSubscribers": len(audio_engine.get_audio_state().subscribers),
    }


def register_atmosphere_routes(app: FastAPI) -> None:
    """Montage unique — appelé depuis zlib_server."""
    app.include_router(router)
    logger.info("Atmosphere routes enregistrées (%s)", router.prefix)
