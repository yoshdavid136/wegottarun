import { API_BASE_URL } from '../../constants/config';
import { getSessionToken } from '../auth/secureStore';

// Shared fetch wrapper for endpoints that require the app's own session JWT
// (as opposed to coachingApi.js, which currently has no auth requirement).
export async function apiFetch(path, options = {}) {
  const token = await getSessionToken();

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    throw new Error(errorBody?.detail || `Request failed (${response.status})`);
  }

  return response.json();
}
