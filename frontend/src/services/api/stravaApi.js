import { apiFetch } from './client';

export function exchangeStravaCode(authorizationCode) {
  return apiFetch('/api/v1/strava/exchange', {
    method: 'POST',
    body: JSON.stringify({ authorization_code: authorizationCode }),
  });
}
