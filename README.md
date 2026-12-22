# We Gotta Run!

A mobile app that helps runners find run clubs near them, track runs with GPS, and follow a training plan.

**Status: in progress.** The three screens and the API below are written. There is no sign-up or login yet, so the app cannot be used end to end.

## What is built

| Part | What it does |
|---|---|
| `frontend/` | React Native + Expo app with three tabs: Social (map and list of nearby clubs), Tracking (live distance, pace and route) and Coaching (training plan calendar) |
| `backend/core-api/` | FastAPI service on PostgreSQL + PostGIS: nearby clubs, saved runs, and the Strava token exchange |
| `backend/coaching-engine/` | FastAPI service that asks an OpenAI model for a training plan and validates it against a Pydantic schema |

## Design choices

- **The database measures distance.** `ST_Length` computes a run's distance from the saved route, so a client cannot submit a wrong number.
- **Nearby search uses a spatial index.** `ST_DWithin` finds clubs inside a radius of up to 100 miles.
- **Strava secrets stay on the server.** The app sends a one-time code. The API swaps it for tokens and stores them.
- **Background tracking.** A task registered at module load keeps collecting GPS points while the app is in the background.

## Not built yet

- Sign-up, login and onboarding (the API verifies session tokens but nothing issues them)
- Club chat and direct messages
- A real athlete profile for the Coaching tab, which sends a demo profile today
- Saving GPS points to disk, so a run survives the phone closing the app

The full plan is in [ARCHITECTURE.md](ARCHITECTURE.md).

## Run the API and its tests

```bash
cd backend/core-api
python3 -m venv venv && source venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env             # fill in your own values
createdb wegottarun && psql wegottarun -f schema.sql
pytest
uvicorn app.main:app --reload
```

## Run the app

```bash
cd frontend
npm install
npx expo run:ios                 # maps and background location need a dev build
```
