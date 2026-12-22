from openai import AsyncOpenAI

from app.config import settings
from app.models import GeneratePlanRequest, TrainingPlanResponse
from app.prompts import SYSTEM_PROMPT, build_user_prompt

client = AsyncOpenAI(api_key=settings.openai_api_key, timeout=settings.openai_request_timeout_seconds)


class PlanGenerationRefused(Exception):
    """Raised when the model declines to produce a plan (safety refusal)."""


async def generate_training_plan(request: GeneratePlanRequest) -> TrainingPlanResponse:
    """
    Calls OpenAI with response_format=TrainingPlanResponse, which puts the API
    itself (not just prompt instructions) in charge of enforcing that the
    output matches our Pydantic schema exactly. `completion.choices[0].message.parsed`
    is already a validated TrainingPlanResponse instance — no manual json.loads
    or retry-on-malformed-JSON logic needed.
    """
    completion = await client.beta.chat.completions.parse(
        model=settings.openai_model,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": build_user_prompt(request)},
        ],
        response_format=TrainingPlanResponse,
        temperature=0.4,
        max_tokens=16000,
    )

    message = completion.choices[0].message

    if message.refusal:
        raise PlanGenerationRefused(message.refusal)

    return message.parsed
