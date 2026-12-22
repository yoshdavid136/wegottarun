from datetime import date
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, Field, field_validator

# ---------------------------------------------------------------------------
# Request models
# ---------------------------------------------------------------------------


class RaceDistanceType(str, Enum):
    FIVE_K = "5K"
    TEN_K = "10K"
    HALF_MARATHON = "half_marathon"
    MARATHON = "marathon"
    FIFTY_K = "50K"
    FIFTY_MILE = "50_mile"
    HUNDRED_K = "100K"
    HUNDRED_MILE = "100_mile"
    OTHER = "other"


class TargetEvent(BaseModel):
    event_name: str = Field(..., examples=["Western States Prep 50-Miler"])
    distance_type: RaceDistanceType
    event_date: date
    goal_time: Optional[str] = Field(
        None,
        description="Target finish time as HH:MM:SS. Omit for a completion-only goal.",
        examples=["2:50:00"],
    )
    priority: int = Field(
        ...,
        ge=1,
        description="1 = primary 'A' race for the training cycle, 2 = secondary 'B' race, etc.",
    )


class TrainingNeeds(BaseModel):
    include_pace_metrics: bool = True
    include_long_run_progression: bool = True
    include_strength_training: bool = True
    include_prehab_rehab: bool = True
    include_nutrition_notes: bool = False


class ExperienceLevel(str, Enum):
    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"
    ELITE = "elite"


class AthleteProfile(BaseModel):
    user_id: str
    experience_level: ExperienceLevel
    current_weekly_mileage: float = Field(..., ge=0)
    long_run_current_distance: float = Field(..., ge=0)
    training_days_per_week: int = Field(..., ge=1, le=7)
    injury_history: Optional[List[str]] = Field(
        default=None, description="e.g. ['IT band syndrome - 2024', 'left ankle sprain - 2023']"
    )


class GeneratePlanRequest(BaseModel):
    athlete: AthleteProfile
    target_events: List[TargetEvent] = Field(..., min_length=1)
    training_needs: TrainingNeeds = TrainingNeeds()
    plan_start_date: date

    @field_validator("target_events")
    @classmethod
    def sort_events_chronologically(cls, events: List[TargetEvent]) -> List[TargetEvent]:
        return sorted(events, key=lambda e: e.event_date)


# ---------------------------------------------------------------------------
# Response models — this is the contract the React Native calendar renders against.
# Every field OpenAI must populate is required (nullable where genuinely optional)
# so the structured-output schema stays strict end to end.
# ---------------------------------------------------------------------------


class WorkoutType(str, Enum):
    EASY_RUN = "easy_run"
    TEMPO_RUN = "tempo_run"
    INTERVAL = "interval"
    LONG_RUN = "long_run"
    RACE_PACE = "race_pace"
    RECOVERY_RUN = "recovery_run"
    BACK_TO_BACK_LONG_RUN = "back_to_back_long_run"
    STRENGTH = "strength_training"
    PREHAB = "prehab_rehab"
    CROSS_TRAIN = "cross_train"
    REST = "rest"
    RACE_DAY = "race_day"


class TrainingPhase(str, Enum):
    BASE = "base"
    BUILD = "build"
    PEAK = "peak"
    TAPER = "taper"
    RACE_WEEK = "race_week"
    RECOVERY = "recovery"


class DailyWorkout(BaseModel):
    day_of_week: str = Field(..., description="Monday, Tuesday, ... Sunday")
    date: date
    workout_type: WorkoutType
    distance_miles: Optional[float] = Field(None, description="Null for rest or strength-only days")
    duration_minutes: Optional[int] = Field(None, description="Estimated session duration")
    pace_target: Optional[str] = Field(
        None, description="e.g. '7:45-8:00/mi' or 'conversational / zone 2 effort'"
    )
    description: str = Field(..., description="What the athlete actually does in this session")
    strength_prehab_notes: Optional[str] = Field(
        None, description="Specific exercises/sets/reps if strength or prehab work is scheduled"
    )
    nutrition_notes: Optional[str] = Field(None, description="Fueling guidance tied to this specific session")


class WeeklyPlan(BaseModel):
    week_number: int = Field(..., ge=1)
    start_date: date
    phase: TrainingPhase
    target_weekly_mileage: float
    days: List[DailyWorkout] = Field(..., min_length=7, max_length=7)
    coach_notes: Optional[str] = Field(
        None, description="What this week is building toward and why"
    )


class TrainingPlanResponse(BaseModel):
    plan_summary: str = Field(..., description="2-4 sentence overview of the periodization strategy")
    total_weeks: int
    target_events: List[str] = Field(..., description="Event names in chronological order")
    weeks: List[WeeklyPlan]
