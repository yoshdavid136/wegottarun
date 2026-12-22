from datetime import datetime, timezone

import asyncpg
import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.auth import get_current_user_id
from app.config import settings
from app.database import get_pool

router = APIRouter(prefix="/api/v1/strava", tags=["strava"])

STRAVA_TOKEN_URL = "https://www.strava.com/oauth/token"


class StravaExchangeRequest(BaseModel):
    authorization_code: str


class StravaExchangeResponse(BaseModel):
    connected: bool
    strava_athlete_id: int
    expires_at: datetime


async def _exchange_code_with_strava(authorization_code: str) -> dict:
    """
    Server-side only: attaches the Client Secret and swaps the short-lived
    authorization_code from the app for real Strava tokens. This call can
    never happen on-device — it's the entire reason this endpoint exists.
    """
    async with httpx.AsyncClient(timeout=10.0) as client:
        response = await client.post(
            STRAVA_TOKEN_URL,
            data={
                "client_id": settings.strava_client_id,
                "client_secret": settings.strava_client_secret,
                "code": authorization_code,
                "grant_type": "authorization_code",
            },
        )

    if response.status_code != 200:
        raise HTTPException(
            status_code=400,
            detail=f"Strava rejected the authorization code: {response.text}",
        )

    return response.json()


async def _save_strava_tokens(pool: asyncpg.Pool, user_id: str, token_data: dict) -> asyncpg.Record:
    athlete = token_data.get("athlete") or {}
    strava_athlete_id = athlete.get("id")
    if strava_athlete_id is None:
        raise HTTPException(status_code=502, detail="Strava response was missing athlete data.")

    row = await pool.fetchrow(
        """
        UPDATE users
        SET strava_athlete_id = $1,
            strava_access_token = $2,
            strava_refresh_token = $3,
            strava_token_expires_at = to_timestamp($4),
            updated_at = now()
        WHERE id = $5
        RETURNING strava_athlete_id, strava_token_expires_at
        """,
        strava_athlete_id,
        token_data["access_token"],
        token_data["refresh_token"],
        token_data["expires_at"],
        user_id,
    )

    if row is None:
        raise HTTPException(status_code=404, detail="User not found.")

    return row


@router.post("/exchange", response_model=StravaExchangeResponse)
async def exchange_strava_code(
    payload: StravaExchangeRequest,
    user_id: str = Depends(get_current_user_id),
    pool: asyncpg.Pool = Depends(get_pool),
) -> StravaExchangeResponse:
    token_data = await _exchange_code_with_strava(payload.authorization_code)
    row = await _save_strava_tokens(pool, user_id, token_data)

    return StravaExchangeResponse(
        connected=True,
        strava_athlete_id=row["strava_athlete_id"],
        expires_at=row["strava_token_expires_at"].astimezone(timezone.utc),
    )
