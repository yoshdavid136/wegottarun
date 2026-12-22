import * as SecureStore from 'expo-secure-store';

// This holds the app's own session JWT (issued at login), not Strava's
// tokens — Strava's access/refresh tokens are exchanged and stored
// server-side and never reach the device. Whatever the login flow ends up
// being, it should write to this same key on success.
const SESSION_TOKEN_KEY = 'wgr_session_token';

export function getSessionToken() {
  return SecureStore.getItemAsync(SESSION_TOKEN_KEY);
}

export function setSessionToken(token) {
  return SecureStore.setItemAsync(SESSION_TOKEN_KEY, token);
}

export function clearSessionToken() {
  return SecureStore.deleteItemAsync(SESSION_TOKEN_KEY);
}
