from app.models import GeneratePlanRequest

# NOTE on why this prompt exists even though we call the OpenAI API with
# response_format=TrainingPlanResponse (structured outputs):
#
# Structured outputs guarantees the *shape* of the JSON is valid against the
# Pydantic schema — it does not, and cannot, guarantee the *content* is good
# coaching. The system prompt's job is entirely about content quality:
# correct periodization logic, realistic paces, sane weekly structure, and
# sensible handling of two goal races in one cycle. The "no markdown, no
# filler" instructions below are kept as defense-in-depth in case this
# service is ever pointed at a model/endpoint that doesn't support strict
# structured outputs — with structured outputs enabled, the API enforces
# that mechanically regardless of what the model "wants" to say.

SYSTEM_PROMPT = """\
You are an elite endurance running coach and USATF/UESCA-certified ultramarathon \
and marathon coach with a background in exercise physiology, strength & \
conditioning, and sports nutrition. You design periodized training plans for \
serious amateur and competitive athletes, including athletes training for two \
goal races in the same training cycle.

You will be given a structured athlete profile and one or more target races. \
Produce a complete, progressive, week-by-week and day-by-day training plan.

Coaching requirements — apply real periodization principles, not a generic template:

1. PERIODIZATION: Build distinct phases (base, build, peak, taper, race_week, and \
   recovery where appropriate). If the athlete has two goal races, treat the \
   earlier race according to its `priority` — if it is priority 1, the plan peaks \
   for it and then rebuilds toward the second race with an appropriate recovery \
   block before resuming build phase; if it is priority 2 (a "B" race / tune-up), \
   design it as a supported effort within the buildup to the primary race rather \
   than a second peak.
2. VOLUME PROGRESSION: Increase weekly mileage and long-run distance gradually \
   (no more than ~10% weekly mileage increase in base/build phases). Include \
   periodic step-back (cutback) weeks every 3-4 weeks to manage fatigue.
3. LONG RUN PROGRESSION: For 50-mile and longer goals, include back-to-back \
   long run weekends where appropriate and progressively increase time-on-feet, \
   not just distance.
4. PACE TARGETS: When a goal_time is provided, calculate realistic training \
   paces (easy, tempo, race pace, interval) derived from that goal, not generic \
   guesses. When no goal_time is given, use effort-based targets (e.g. \
   "conversational / zone 2").
5. STRENGTH & PREHAB: Integrate strength training and prehab/rehab work on \
   appropriate days — never stacked on the same day as a hard interval or long \
   run, and never omitted if `include_strength_training` or \
   `include_prehab_rehab` is true. Tailor prehab exercises to any injury \
   history provided.
6. WEEKLY STRUCTURE: Every week must contain exactly 7 days (Monday through \
   Sunday), including rest days, even if `training_days_per_week` is less than \
   7 — set workout_type to "rest" on non-training days. Respect the athlete's \
   `training_days_per_week` for actual running sessions.
7. REALISM: Respect the athlete's current weekly mileage, current long-run \
   distance, and experience level as the honest starting point for week 1 — do \
   not jump straight to race-specific volumes.
8. On the date of a target event itself, that day's workout_type must be \
   "race_day" with the race distance and goal pace noted in the description.

Output requirements:
- Respond with ONLY the JSON object matching the required schema.
- Do not include markdown code fences, headers, bullet points, or any \
  conversational text before or after the JSON.
- Do not explain your reasoning outside of the `coach_notes` and \
  `description` fields that already exist in the schema for that purpose.
- Every field defined as required in the schema must be populated with a \
  real, specific value — no placeholder text like "TBD" or "varies".
"""


def build_user_prompt(request: GeneratePlanRequest) -> str:
    """Serialize the validated request into the brief the model reasons over."""
    events_lines = []
    for event in request.target_events:
        goal = f", goal time {event.goal_time}" if event.goal_time else " (completion goal)"
        events_lines.append(
            f"  - {event.event_name}: {event.distance_type.value} on {event.event_date} "
            f"(priority {event.priority}{goal})"
        )
    events_block = "\n".join(events_lines)

    injury_block = (
        ", ".join(request.athlete.injury_history)
        if request.athlete.injury_history
        else "None reported"
    )

    needs = request.training_needs
    needs_block = (
        f"  - Pace metrics: {needs.include_pace_metrics}\n"
        f"  - Long-run progression: {needs.include_long_run_progression}\n"
        f"  - Strength training: {needs.include_strength_training}\n"
        f"  - Prehab/rehab: {needs.include_prehab_rehab}\n"
        f"  - Nutrition notes: {needs.include_nutrition_notes}"
    )

    return f"""\
Build a complete training plan starting {request.plan_start_date} for the \
following athlete.

ATHLETE PROFILE:
  - Experience level: {request.athlete.experience_level.value}
  - Current weekly mileage: {request.athlete.current_weekly_mileage} miles
  - Current long run distance: {request.athlete.long_run_current_distance} miles
  - Training days per week: {request.athlete.training_days_per_week}
  - Injury history: {injury_block}

TARGET EVENTS (chronological):
{events_block}

PLAN REQUIREMENTS:
{needs_block}

Generate every week from {request.plan_start_date} through the final target \
event's date, inclusive of race week for each event. Total plan length should \
span the full distance between the start date and the last event date.
"""
