import { useQuery } from '@tanstack/react-query';

import { getNearbyClubs } from '../../../services/api/clubsApi';

export function useNearbyClubs(coordinate, radiusMiles = 10) {
  return useQuery({
    queryKey: ['nearbyClubs', coordinate?.latitude, coordinate?.longitude, radiusMiles],
    queryFn: () => getNearbyClubs({ ...coordinate, radiusMiles }),
    enabled: Boolean(coordinate),
  });
}
