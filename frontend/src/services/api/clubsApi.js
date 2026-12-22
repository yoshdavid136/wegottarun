import { apiFetch } from './client';

export function getNearbyClubs({ latitude, longitude, radiusMiles = 10 }) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    radius_miles: String(radiusMiles),
  });

  return apiFetch(`/api/v1/clubs/nearby?${params.toString()}`);
}
