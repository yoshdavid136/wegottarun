-- Minimal schema for the core API: only the tables and columns its routes use.
-- The fuller planned schema (chat, training plans, friendships) is in ARCHITECTURE.md.
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE users (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    strava_athlete_id       BIGINT UNIQUE,
    strava_access_token     TEXT,
    strava_refresh_token    TEXT,
    strava_token_expires_at TIMESTAMPTZ,
    updated_at              TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE run_clubs (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name             TEXT NOT NULL,
    description      TEXT,
    admin_id         UUID NOT NULL REFERENCES users(id),
    meeting_location GEOGRAPHY(POINT, 4326) NOT NULL
);
CREATE INDEX idx_run_clubs_location ON run_clubs USING GIST (meeting_location);

CREATE TABLE activities (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name             TEXT NOT NULL,
    route            GEOGRAPHY(LINESTRING, 4326) NOT NULL,
    distance_meters  DOUBLE PRECISION NOT NULL,
    duration_seconds INTEGER NOT NULL,
    start_time       TIMESTAMPTZ NOT NULL,
    created_at       TIMESTAMPTZ DEFAULT now()
);

-- Seed user that tests/test_strava_exchange.py expects.
INSERT INTO users (id) VALUES ('11111111-1111-1111-1111-111111111111');
