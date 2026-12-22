from typing import List, Optional
from uuid import UUID

import asyncpg
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel

from app.auth import get_current_user_id
from app.database import get_pool

router = APIRouter(prefix="/api/v1/clubs", tags=["clubs"])

METERS_PER_MILE = 1609.34


class NearbyClub(BaseModel):
    id: UUID
    name: str
    description: Optional[str]
    admin_id: UUID
    latitude: float
    longitude: float
    distance_miles: float


@router.get("/nearby", response_model=List[NearbyClub])
async def get_nearby_clubs(
    latitude: float = Query(..., ge=-90, le=90),
    longitude: float = Query(..., ge=-180, le=180),
    radius_miles: float = Query(10, gt=0, le=100),
    _user_id: str = Depends(get_current_user_id),
    pool: asyncpg.Pool = Depends(get_pool),
) -> List[NearbyClub]:
    # ST_MakePoint takes (longitude, latitude) — X then Y — the reverse of
    # how these are normally spoken about. Same gotcha as the activities
    # route insert; getting it backwards here would silently search the
    # wrong hemisphere instead of erroring.
    rows = await pool.fetch(
        """
        SELECT
            id, name, description, admin_id,
            ST_Y(meeting_location::geometry) AS latitude,
            ST_X(meeting_location::geometry) AS longitude,
            ST_Distance(meeting_location, ST_MakePoint($2, $1)::geography) / $4 AS distance_miles
        FROM run_clubs
        WHERE ST_DWithin(meeting_location, ST_MakePoint($2, $1)::geography, $3)
        ORDER BY distance_miles ASC
        """,
        latitude,
        longitude,
        radius_miles * METERS_PER_MILE,
        METERS_PER_MILE,
    )

    return [NearbyClub(**dict(row)) for row in rows]
