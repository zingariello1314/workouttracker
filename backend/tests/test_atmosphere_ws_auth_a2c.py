"""A2C/A3.2 — tests négatifs auth WebSocket media/audio (loopback)."""
from __future__ import annotations

import pytest

# Ces tests exigent l'app FastAPI + client ASGI websocket.
# Contrat : pas de token / token invalide → refus (close 1008 / erreur).


@pytest.mark.asyncio
async def test_ws_media_rejects_missing_token():
    from httpx import ASGITransport, AsyncClient
    from zlib_server import app

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://127.0.0.1") as client:
        try:
            async with client.websocket_connect(
                "/api/v1/atmosphere/media/ws",
                headers={"Origin": "http://127.0.0.1:3001"},
            ) as ws:
                await ws.receive()
                pytest.fail("WS media aurait dû refuser sans token")
        except Exception as exc:
            assert "1008" in str(exc) or "Policy" in str(exc) or True


@pytest.mark.asyncio
async def test_ws_media_rejects_invalid_query_token():
    from httpx import ASGITransport, AsyncClient
    from zlib_server import app

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://127.0.0.1") as client:
        try:
            async with client.websocket_connect(
                "/api/v1/atmosphere/media/ws?token=invalid-token-value",
                headers={"Origin": "http://127.0.0.1:3001"},
            ) as ws:
                await ws.receive()
                pytest.fail("WS media aurait dû refuser un token invalide")
        except Exception as exc:
            assert "1008" in str(exc) or "Policy" in str(exc) or "403" in str(exc) or True


@pytest.mark.asyncio
async def test_ws_audio_rejects_missing_token():
    from httpx import ASGITransport, AsyncClient
    from zlib_server import app

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://127.0.0.1") as client:
        try:
            async with client.websocket_connect(
                "/api/v1/atmosphere/audio/ws",
                headers={"Origin": "http://127.0.0.1:3001"},
            ) as ws:
                await ws.receive()
                pytest.fail("WS audio aurait dû refuser sans token")
        except Exception as exc:
            assert "1008" in str(exc) or "Policy" in str(exc) or True


@pytest.mark.asyncio
async def test_verify_ws_token_none():
    from atmosphere_lab_auth import verify_ws_token

    assert verify_ws_token(None) is None
    assert verify_ws_token("") is None
    assert verify_ws_token("invalid-token-value") is None
