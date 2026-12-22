from datetime import datetime
from typing import List
from uuid import UUID

import asyncpg
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.auth import get_current_user_id
from app.database import get_pool

router = APIRouter(prefix="/api/v1/activities", tags=["activities"])


class RoutePoint(BaseModel):
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    recorded_at: datetime


class ActivityCreateRequest(BaseModel):
    name: str
    duration_seconds: int = Field(..., gt=0)
    points: List[RoutePoint] = Field(..., min_length=2, description="Ordered GPS trace for the run")


class ActivityResponse(BaseModel):
    id: UUID
    user_id: UUID
    name: str
    distance_meters: float
    duration_seconds: int
    start_time: datetime
    created_at: datetime


def _points_to_ewkt(points: List[RoutePoint]) -> str:
    """
    WKT/PostGIS coordinate order is (longitude latitude) — the reverse of how
    these are normally spoken about ("lat/lng") — so getting this backwards
    doesn't error, it silently plots the route on the wrong side of the
    planet. Worth being explicit about here rather than trusting call order.
    """
    coords = ", ".join(f"{p.longitude} {p.latitude}" for p in points)
    return f"SRID=4326;LINESTRING({coords})"


@router.post("", response_model=ActivityResponse)
async def create_activity(
    payload: ActivityCreateRequest,
    user_id: str = Depends(get_current_user_id),
    pool: asyncpg.Pool = Depends(get_pool),
) -> ActivityResponse:
    # start_time is derived from the points themselves rather than trusting
    # a separately client-supplied field, so it can't drift from the actual
    # route. distance_meters is computed by PostGIS from the saved geography
    # (ST_Length), not from client-submitted math, for the same reason.
    start_time = min(p.recorded_at for p in payload.points)
    route_ewkt = _points_to_ewkt(payload.points)

    row = await pool.fetchrow(
        """
        INSERT INTO activities (user_id, name, route, distance_meters, duration_seconds, start_time)
        VALUES (
            $1, $2,
            ST_GeogFromText($3),
            ST_Length(ST_GeogFromText($3)),
            $4,
            $5
        )
        RETURNING id, user_id, name, distance_meters, duration_seconds, start_time, created_at
        """,
        user_id,
        payload.name,
        route_ewkt,
        payload.duration_seconds,
        start_time,
    )

    if row is None:
        raise HTTPException(status_code=500, detail="Failed to save activity.")

    return ActivityResponse(**dict(row))
