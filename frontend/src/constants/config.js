// EXPO_PUBLIC_ prefix makes this readable at runtime in Expo — set it in .env
// or app.config.js per environment (local FastAPI vs staging vs prod).
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:8000';

// Strava's Client ID is public by design (it's meant to appear in the
// authorize URL) — only the Client Secret is sensitive, and that never
// leaves the FastAPI backend.
export const STRAVA_CLIENT_ID = process.env.EXPO_PUBLIC_STRAVA_CLIENT_ID;

export const APP_SCHEME = 'wegottarun';
