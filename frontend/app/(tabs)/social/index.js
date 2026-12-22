import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import MapView from 'react-native-maps';
import { FlashList } from '@shopify/flash-list';

import ClubCard from '../../../src/components/social/ClubCard';
import ClubMarker from '../../../src/components/social/ClubMarker';
import { useNearbyClubs } from '../../../src/features/social/hooks/useNearbyClubs';

// ~10 miles across at most latitudes — a reasonable default overview for a
// 10mi-radius nearby-clubs query. Real width varies slightly with screen
// aspect ratio, which MapView handles on its own.
const OVERVIEW_DELTA = 0.3;
const FOCUSED_DELTA = 0.01;

export default function SocialMapScreen() {
  const [userLocation, setUserLocation] = useState(null);
  const [locationError, setLocationError] = useState(null);
  const mapRef = useRef(null);

  const {
    data: clubs = [],
    isLoading: isLoadingClubs,
    isError: isClubsError,
    error: clubsError,
  } = useNearbyClubs(userLocation);

  const loadUserLocation = useCallback(async () => {
    setLocationError(null);
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      setLocationError('Location permission is required to find run clubs near you.');
      return;
    }

    try {
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setUserLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude });
    } catch {
      setLocationError('Could not get your current location. Try again.');
    }
  }, []);

  useEffect(() => {
    loadUserLocation();
  }, [loadUserLocation]);

  const handleCardPress = useCallback((club) => {
    mapRef.current?.animateToRegion(
      {
        latitude: club.latitude,
        longitude: club.longitude,
        latitudeDelta: FOCUSED_DELTA,
        longitudeDelta: FOCUSED_DELTA,
      },
      500
    );
  }, []);

  if (locationError) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Can't find nearby clubs</Text>
        <Text style={styles.errorSubtitle}>{locationError}</Text>
        <Pressable style={styles.retryButton} onPress={loadUserLocation}>
          <Text style={styles.retryButtonText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  if (!userLocation) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#0f172a" />
        <Text style={styles.loadingText}>Finding your location…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        showsUserLocation
        initialRegion={{
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          latitudeDelta: OVERVIEW_DELTA,
          longitudeDelta: OVERVIEW_DELTA,
        }}
      >
        {clubs.map((club) => (
          <ClubMarker key={club.id} club={club} onPress={handleCardPress} />
        ))}
      </MapView>

      <View style={styles.listContainer}>
        {isLoadingClubs ? (
          <ActivityIndicator style={styles.listLoading} color="#0f172a" />
        ) : isClubsError ? (
          <Text style={styles.listError}>{clubsError?.message ?? 'Could not load nearby clubs.'}</Text>
        ) : clubs.length === 0 ? (
          <Text style={styles.listEmpty}>No run clubs within 10 miles yet.</Text>
        ) : (
          <FlashList
            data={clubs}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.id}
            estimatedItemSize={212}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => <ClubCard club={item} onPress={handleCardPress} />}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  listContainer: {
    height: 140,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  listLoading: {
    alignSelf: 'center',
  },
  listError: {
    alignSelf: 'center',
    color: '#b91c1c',
    fontSize: 13,
  },
  listEmpty: {
    alignSelf: 'center',
    color: '#64748b',
    fontSize: 13,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 8,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  errorSubtitle: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 8,
  },
  loadingText: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#0f172a',
  },
  retryButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 15,
  },
});
