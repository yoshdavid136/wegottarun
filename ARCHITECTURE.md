# We Gotta Run! — Architectural Blueprint

## 1. Tech Stack Decision

**Frontend:** React Native + Expo (given), JavaScript, Expo Router for file-based navigation.

**Backend — recommendation: Node.js as the primary service, with a Python/FastAPI microservice added in Phase 4.**

Reasoning:
- Real-time chat (Phase 2) is the harder infra problem early on. Node.js + Socket.io (or NestJS's native WebSocket gateway) is the industry-default choice for this — non-blocking I/O handles thousands of concurrent open connections cheaply, and the ecosystem (Socket.io, Redis adapters for horizontal scaling, presence tracking) is more mature than Python's equivalents (Channels, etc.).
- GPS/location data is just structured JSON over REST/WebSocket — neither stack has an inherent edge here, so it doesn't override the chat decision.
- Where Python earns its place is **Phase 4, the Coaching Engine**. Generating progressive training plans, nutrition programming, and (eventually) any ML-driven personalization is Python's home turf (numpy/pandas, and a clean on-ramp to real ML later if you want adaptive plans). Bolting that onto a Node service is awkward; standing it up as a separate FastAPI microservice that the Node backend calls internally is not.
- Net result: one Node/NestJS backend owns Auth, Users, Geolocation, Run Clubs, Chat, and Activity/Strava sync. One FastAPI service owns Training Plan / Nutrition generation. They talk over an internal REST call or a message queue — not exposed directly to the client.

This is a deliberate hybrid, not "pick one." If you'd rather keep a single language for the whole backend through Phase 3 and only decide on the Coaching Engine language when you get there, that's a reasonable simplification — flag it if you want that instead.

**Database — recommendation: PostgreSQL + PostGIS as the system of record, Redis for real-time plumbing.**

- **PostgreSQL + PostGIS**: users, run clubs, memberships, activities, training plans — anywhere you need relational integrity (a message belongs to exactly one conversation, a club has exactly one owner) and geospatial queries (find clubs/runners within N miles). PostGIS's `GEOGRAPHY` type with a GiST index and `ST_DWithin` is the standard, well-understood way to do "who's near me" queries at any scale you'll hit for years.
- **Redis**: pub/sub backbone for Socket.io across multiple backend instances, presence ("who's online"), and typing indicators — ephemeral, high-churn data that doesn't belong in Postgres.
- **Chat messages**: store in Postgres to start. It's one less moving part, and Postgres comfortably handles millions of rows per conversation with proper indexing/partitioning. Don't reach for Mongo/Cassandra/Firebase until you have a concrete scaling reason to.
- **Why not Firebase**: Firestore is genuinely easy for chat, but it fragments your data layer (relational stuff in Postgres, chat in Firebase, geospatial queries split across two systems) and its geospatial querying is weak compared to PostGIS. Given that this app's core hook is "match runners by location," PostGIS is the load-bearing piece — I'd rather have one strong system of record than two mediocre ones.

---

## 2. Expo Frontend Folder Structure

Feature-first, not type-first — scales better once Chat/Tracking/Coaching each grow their own screens, hooks, and state.

```
WeGottaRun/
├── app.json
├── package.json
├── tsconfig.json (optional — consider TypeScript even if starting JS)
├── App.js
│
├── app/                          # Expo Router — file-based routing
│   ├── (auth)/
│   │   ├── login.js
│   │   ├── signup.js
│   │   └── onboarding.js         # location permission, profile setup
│   ├── (tabs)/
│   │   ├── _layout.js            # bottom tab navigator
│   │   ├── social/
│   │   │   ├── index.js          # club/runner discovery (map or list)
│   │   │   ├── [clubId]/
│   │   │   │   ├── chat.js
│   │   │   │   └── members.js
│   │   │   └── dm/[userId].js    # 1-on-1 chat
│   │   ├── tracking/
│   │   │   ├── index.js          # active run screen (map + stats)
│   │   │   ├── history.js
│   │   │   └── [activityId].js   # run detail / summary
│   │   └── coaching/
│   │       ├── index.js          # current training plan
│   │       ├── nutrition.js
│   │       └── prehab.js
│   └── _layout.js                # root layout, auth gate
│
├── src/
│   ├── components/                # shared, dumb UI components
│   │   ├── ui/                    # Button, Card, Avatar, etc.
│   │   └── map/                   # MapView wrappers, markers
│   │
│   ├── features/                  # feature-scoped logic (hooks, local state)
│   │   ├── auth/
│   │   ├── social/
│   │   │   ├── hooks/useNearbyClubs.js
│   │   │   └── hooks/useClubChat.js
│   │   ├── chat/
│   │   │   ├── hooks/useSocket.js
│   │   │   └── hooks/useConversation.js
│   │   ├── tracking/
│   │   │   ├── hooks/useGpsTracking.js
│   │   │   └── hooks/useStravaSync.js
│   │   └── coaching/
│   │       └── hooks/useTrainingPlan.js
│   │
│   ├── services/                  # API/IO boundary — nothing UI-related here
│   │   ├── api/
│   │   │   ├── client.js          # axios/fetch instance, interceptors, auth header
│   │   │   ├── authApi.js
│   │   │   ├── clubsApi.js
│   │   │   ├── activitiesApi.js
│   │   │   ├── coachingApi.js
│   │   │   └── stravaApi.js
│   │   ├── socket/
│   │   │   └── socketClient.js    # Socket.io connection singleton
│   │   └── location/
│   │       └── geolocation.js     # expo-location wrappers, background task
│   │
│   ├── store/                     # global state (Zustand recommended over Redux for this scope)
│   │   ├── authStore.js
│   │   ├── locationStore.js
│   │   └── chatStore.js
│   │
│   ├── navigation/
│   │   └── tabConfig.js
│   │
│   ├── constants/
│   │   ├── colors.js
│   │   └── config.js              # API_BASE_URL, SOCKET_URL, STRAVA_CLIENT_ID
│   │
│   └── utils/
│       ├── formatPace.js
│       ├── formatDistance.js
│       └── permissions.js
│
└── assets/
    ├── images/
    └── fonts/
```

Notes:
- **State management**: Zustand over Redux — this app doesn't need Redux's ceremony, and Zustand pairs cleanly with a Socket.io hook for live chat state.
- **`expo-location` + `expo-task-manager`** for background geolocation (needed for both "find nearby runners" and in-app run tracking) — this is a permissions-heavy area on both iOS and Android, worth isolating behind `services/location/`.
- Keep `services/` free of anything React-specific — it should be testable without rendering a component.

---

## 3. Database Schema

All tables in PostgreSQL with the `postgis` extension enabled (`CREATE EXTENSION postgis;`).

### Users & Geospatial

```sql
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           TEXT UNIQUE NOT NULL,
    password_hash   TEXT NOT NULL,
    display_name    TEXT NOT NULL,
    avatar_url      TEXT,
    bio             TEXT,
    home_location   GEOGRAPHY(POINT, 4326),   -- last known / declared location
    city            TEXT,
    strava_athlete_id   BIGINT UNIQUE,
    strava_access_token  TEXT,
    strava_refresh_token TEXT,
    strava_token_expires_at TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_users_home_location ON users USING GIST (home_location);

-- separate table for live location pings (run tracking / "runners near me now")
-- kept apart from `users` so high-frequency writes don't bloat/lock the profile row
CREATE TABLE user_locations (
    user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
    location    GEOGRAPHY(POINT, 4326) NOT NULL,
    recorded_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (user_id)   -- one "current location" row per user, upserted
);
CREATE INDEX idx_user_locations_geo ON user_locations USING GIST (location);
```

### Run Clubs & Social Graph

```sql
CREATE TABLE run_clubs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            TEXT NOT NULL,
    description     TEXT,
    location        GEOGRAPHY(POINT, 4326) NOT NULL,
    city            TEXT,
    created_by      UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_run_clubs_location ON run_clubs USING GIST (location);

CREATE TABLE club_members (
    club_id     UUID REFERENCES run_clubs(id) ON DELETE CASCADE,
    user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
    role        TEXT NOT NULL DEFAULT 'member',   -- 'owner' | 'admin' | 'member'
    joined_at   TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (club_id, user_id)
);

CREATE TABLE friendships (
    user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
    friend_id   UUID REFERENCES users(id) ON DELETE CASCADE,
    status      TEXT NOT NULL DEFAULT 'pending',   -- 'pending' | 'accepted' | 'blocked'
    created_at  TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (user_id, friend_id)
);
```

### Chat

```sql
CREATE TABLE conversations (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type        TEXT NOT NULL,              -- 'club' | 'direct'
    club_id     UUID REFERENCES run_clubs(id) ON DELETE CASCADE,  -- null if type='direct'
    created_at  TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT club_id_required_if_club CHECK (
        (type = 'club' AND club_id IS NOT NULL) OR (type = 'direct')
    )
);

CREATE TABLE conversation_participants (
    conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
    user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
    joined_at       TIMESTAMPTZ DEFAULT now(),
    last_read_at    TIMESTAMPTZ,
    PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE messages (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id       UUID REFERENCES users(id),
    content         TEXT NOT NULL,
    message_type    TEXT NOT NULL DEFAULT 'text',   -- 'text' | 'activity_share' | 'system'
    created_at      TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_messages_conversation ON messages (conversation_id, created_at DESC);
```
For `type='direct'` conversations, enforce exactly two participants at the application layer (a DB constraint here is more trouble than it's worth).

### Activities (GPS Tracking + Strava)

```sql
CREATE TABLE activities (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID REFERENCES users(id) ON DELETE CASCADE,
    source              TEXT NOT NULL DEFAULT 'app',   -- 'app' | 'strava'
    strava_activity_id  BIGINT UNIQUE,
    started_at          TIMESTAMPTZ NOT NULL,
    duration_seconds    INTEGER,
    distance_meters     NUMERIC,
    avg_pace_sec_per_km NUMERIC,
    route               GEOGRAPHY(LINESTRING, 4326),   -- GPS track
    raw_gpx             TEXT,                            -- optional, for re-processing
    created_at          TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_activities_user ON activities (user_id, started_at DESC);
CREATE INDEX idx_activities_route ON activities USING GIST (route);
```

### Coaching Engine (Phase 4)

```sql
CREATE TABLE training_plans (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
    goal        TEXT NOT NULL,          -- e.g. 'sub-2:50 marathon', '50-mile ultra'
    start_date  DATE NOT NULL,
    end_date    DATE NOT NULL,
    plan_json   JSONB NOT NULL,         -- full generated plan; structured tables below normalize the "today" view
    created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE training_plan_workouts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id         UUID REFERENCES training_plans(id) ON DELETE CASCADE,
    scheduled_date  DATE NOT NULL,
    workout_type    TEXT NOT NULL,      -- 'easy_run' | 'tempo' | 'long_run' | 'strength' | 'rest' | 'prehab'
    description     TEXT,
    target_distance_meters NUMERIC,
    target_pace_sec_per_km  NUMERIC,
    completed       BOOLEAN DEFAULT false,
    linked_activity_id UUID REFERENCES activities(id)
);

CREATE TABLE nutrition_plans (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
    daily_calories INTEGER,
    macros_json JSONB,
    notes       TEXT,
    created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE exercise_library (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        TEXT NOT NULL,
    category    TEXT NOT NULL,   -- 'strength' | 'prehab' | 'rehab' | 'mobility'
    description TEXT,
    video_url   TEXT
);
```

**Example proximity query** (the core of "runners/clubs near me"):
```sql
SELECT id, name, ST_Distance(location, ST_MakePoint(:lng, :lat)::geography) AS distance_m
FROM run_clubs
WHERE ST_DWithin(location, ST_MakePoint(:lng, :lat)::geography, 16093)  -- 10 miles
ORDER BY distance_m ASC;
```

---

## 4. Recommended First Coding Step

Build the **vertical slice: Auth + Onboarding + "Clubs Near Me"** — Expo auth screens wired to a real Node/Express (or NestJS) backend with a Postgres+PostGIS `users` table and one working geospatial endpoint (`GET /clubs/nearby`).

Why this over starting with chat or GPS tracking:
- Every later phase depends on **who the user is** and **where they are** — chat needs a user_id, tracking needs a user_id, the coaching engine needs a user_id. This is the one piece nothing else can be stubbed around.
- It forces you to solve the two gnarliest cross-cutting concerns early while the codebase is still small: **location permissions** (iOS/Android background location is the single biggest source of Expo pain in this app) and **auth token flow** (needed by every subsequent API call and by the Socket.io handshake in Phase 2).
- It's a genuinely demoable end-to-end slice in week one: open app → sign up → grant location → see real nearby clubs pulled from a real PostGIS query. That's a much better foundation to build Chat and Tracking on top of than starting with an isolated chat prototype that has to be rewired once auth exists.

Concretely, first tickets:
1. Backend: `users` table + PostGIS extension, `POST /auth/signup`, `POST /auth/login` (JWT), `GET /clubs/nearby?lat&lng`.
2. Frontend: Expo project skeleton with the folder structure above, `(auth)` screens, location permission prompt, and the Social tab rendering the nearby-clubs list from that one endpoint.

Once that's solid, Phase 2 (chat) and Phase 3 (tracking) each bolt onto an already-working user/session model instead of fighting it.
