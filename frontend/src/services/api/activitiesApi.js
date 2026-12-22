import { apiFetch } from './client';

export function createActivity({ name, duration_seconds, points }) {
  return apiFetch('/api/v1/activities', {
    method: 'POST',
    body: JSON.stringify({ name, duration_seconds, points }),
  });
}
