from datetime import datetime, timezone
from unittest.mock import patch

import jwt
from asgi_lifespan import LifespanManager
from httpx import ASGITransport, AsyncClient

from app.config import settings
from app.main import app

# Must already exist in the local DB — see the seed INSERT in the local dev
# checklist. This test exercises the real Postgres write path; only the
# Strava HTTP call itself is mocked out.
TEST_USER_ID = "11111111-1111-1111-1111-111111111111"

FAKE_STRAVA_TOKEN_RESPONSE = {
    "access_token": "fake-access-token",
    "refresh_token": "fake-refresh-token",
    "expires_at": int(datetime.now(timezone.utc).timestamp()) + 21600,
    "athlete": {"id": 999999},
}


def _test_bearer_token() -> str:
    return jwt.encode({"sub": TEST_USER_ID}, settings.jwt_shared_secret, algorithm=settings.jwt_algorithm)


async def test_exchange_saves_tokens_and_returns_success():
    # patch() auto-detects _exchange_code_with_strava is a coroutine function
    # and swaps in an AsyncMock, so return_value resolves correctly on await.
    with patch("app.routers.strava._exchange_code_with_strava", return_value=FAKE_STRAVA_TOKEN_RESPONSE):
        async with LifespanManager(app):  # runs connect_pool()/close_pool()
            transport = ASGITransport(app=app)
            async with AsyncClient(transport=transport, base_url="http://test") as client:
                response = await client.post(
                    "/api/v1/strava/exchange",
                    json={"authorization_code": "irrelevant-because-mocked"},
                    headers={"Authorization": f"Bearer {_test_bearer_token()}"},
                )

    assert response.status_code == 200
    body = response.json()
    assert body["connected"] is True
    assert body["strava_athlete_id"] == 999999


async def test_exchange_rejects_missing_auth_header():
    async with LifespanManager(app):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.post(
                "/api/v1/strava/exchange",
                json={"authorization_code": "whatever"},
            )

    assert response.status_code == 422  # FastAPI's required-header validation
