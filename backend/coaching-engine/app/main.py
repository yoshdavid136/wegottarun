from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from openai import APIError, APITimeoutError, RateLimitError

from app.coaching_service import PlanGenerationRefused, generate_training_plan
from app.models import GeneratePlanRequest, TrainingPlanResponse

app = FastAPI(title="We Gotta Run! — Coaching Engine", version="0.1.0")

# Tighten allow_origins to the actual Expo/production origins before shipping.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["POST"],
    allow_headers=["*"],
)


@app.post("/api/v1/generate-plan", response_model=TrainingPlanResponse)
async def generate_plan(payload: GeneratePlanRequest) -> TrainingPlanResponse:
    try:
        return await generate_training_plan(payload)
    except PlanGenerationRefused as exc:
        raise HTTPException(status_code=422, detail=f"Model declined to generate a plan: {exc}") from exc
    except RateLimitError as exc:
        raise HTTPException(status_code=429, detail="Coaching engine is rate-limited, try again shortly.") from exc
    except APITimeoutError as exc:
        raise HTTPException(status_code=504, detail="Coaching engine timed out generating the plan.") from exc
    except APIError as exc:
        raise HTTPException(status_code=502, detail=f"Upstream OpenAI API error: {exc}") from exc


@app.get("/health")
async def health() -> dict:
    return {"status": "ok"}
