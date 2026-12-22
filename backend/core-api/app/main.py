from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.database import close_pool, connect_pool
from app.routers.activities import router as activities_router
from app.routers.clubs import router as clubs_router
from app.routers.strava import router as strava_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_pool()
    yield
    await close_pool()


app = FastAPI(title="We Gotta Run! — Core API", version="0.1.0", lifespan=lifespan)
app.include_router(strava_router)
app.include_router(activities_router)
app.include_router(clubs_router)


@app.get("/health")
async def health() -> dict:
    return {"status": "ok"}
