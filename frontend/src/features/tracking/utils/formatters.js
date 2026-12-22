const METERS_PER_MILE = 1609.34;

export function formatDuration(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}

export function metersToMiles(meters) {
  return meters / METERS_PER_MILE;
}

export function formatDistanceMiles(meters) {
  return metersToMiles(meters).toFixed(2);
}

// Hook tracks pace as sec/km internally (matches distance math done in
// meters/haversine); this app displays miles, so pace needs the same
// conversion applied before formatting.
export function formatPacePerMile(secPerKm) {
  if (secPerKm == null || !Number.isFinite(secPerKm)) {
    return '--:--';
  }
  const secPerMile = secPerKm * (METERS_PER_MILE / 1000);
  const minutes = Math.floor(secPerMile / 60);
  const seconds = Math.round(secPerMile % 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function generateDefaultRunName() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Morning Run';
  if (hour < 17) return 'Afternoon Run';
  return 'Evening Run';
}
