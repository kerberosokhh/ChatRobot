import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app


@pytest.fixture
async def client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.mark.asyncio
async def test_register_and_login(client: AsyncClient):
    email = "pytest_user@example.com"
    r = await client.post(
        "/api/auth/register",
        json={"email": email, "password": "test123456"},
    )
    assert r.status_code == 200
    assert "access_token" in r.json()

    r2 = await client.post(
        "/api/auth/login",
        json={"email": email, "password": "test123456"},
    )
    assert r2.status_code == 200


@pytest.mark.asyncio
async def test_conversation_isolation(client: AsyncClient):
    r1 = await client.post(
        "/api/auth/register",
        json={"email": "user_a@test.com", "password": "test123456"},
    )
    token_a = r1.json()["access_token"]

    r2 = await client.post(
        "/api/auth/register",
        json={"email": "user_b@test.com", "password": "test123456"},
    )
    token_b = r2.json()["access_token"]

    conv = await client.post(
        "/api/conversations",
        json={"model_mode": "chat"},
        headers={"Authorization": f"Bearer {token_a}"},
    )
    conv_id = conv.json()["id"]

    forbidden = await client.get(
        f"/api/conversations/{conv_id}",
        headers={"Authorization": f"Bearer {token_b}"},
    )
    assert forbidden.status_code == 404


@pytest.mark.asyncio
async def test_chat_stop(client: AsyncClient):
    reg = await client.post(
        "/api/auth/register",
        json={"email": "stop_user@test.com", "password": "test123456"},
    )
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    conv = await client.post(
        "/api/conversations",
        json={"model_mode": "chat"},
        headers=headers,
    )
    conv_id = conv.json()["id"]

    stop = await client.post(
        "/api/chat/stop",
        json={"conversation_id": conv_id},
        headers=headers,
    )
    assert stop.status_code == 200
    assert stop.json()["ok"] is True


@pytest.mark.asyncio
async def test_models_list(client: AsyncClient):
    r = await client.get("/api/models")
    assert r.status_code == 200
    models = r.json()["models"]
    assert len(models) == 2
    assert all(m["id"] == "deepseek-chat" for m in models)
