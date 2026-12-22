import { useCallback } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Polyline } from 'react-native-maps';

import { useLocationTracker } from '../../../src/hooks/useLocationTracker';
import {
  formatDistanceMiles,
  formatDuration,
  formatPacePerMile,
  generateDefaultRunName,
} from '../../../src/features/tracking/utils/formatters';

const MINI_MAP_DELTA = 0.008;

export default function TrackingScreen() {
  const {
    status,
    elapsedSeconds,
    distanceMeters,
    pathCoordinates,
    currentPaceSecPerKm,
    currentLocation,
    error,
    startRun,
    pauseRun,
    resumeRun,
    stopRun,
    isUploading,
    uploadError,
  } = useLocationTracker();

  const handleFinish = useCallback(async () => {
    try {
      await stopRun(generateDefaultRunName());
      Alert.alert('Run Saved', 'Your route was uploaded successfully.');
    } catch {
      // stopRun/uploadMutation already surface `error` / `uploadError` below —
      // this catch just stops the rejection from propagating as unhandled.
    }
  }, [stopRun]);

  return (
    <View style={styles.container}>
      <View style={styles.metricsRow}>
        <Metric label="Duration" value={formatDuration(elapsedSeconds)} />
        <Metric label="Distance" value={formatDistanceMiles(distanceMeters)} unit="mi" />
        <Metric label="Pace" value={formatPacePerMile(currentPaceSecPerKm)} unit="/mi" />
      </View>

      {(error || uploadError) && <Text style={styles.errorText}>{error || uploadError?.message}</Text>}

      <View style={styles.controlsRow}>
        {status === 'idle' && (
          <Pressable style={[styles.controlButton, styles.startButton]} onPress={startRun}>
            <Text style={styles.controlButtonText}>Start Run</Text>
          </Pressable>
        )}

        {status === 'running' && (
          <Pressable style={[styles.controlButton, styles.pauseButton]} onPress={pauseRun}>
            <Text style={styles.controlButtonText}>Pause</Text>
          </Pressable>
        )}

        {status === 'paused' && (
          <>
            <Pressable style={[styles.controlButton, styles.resumeButton]} onPress={resumeRun}>
              <Text style={styles.controlButtonText}>Resume</Text>
            </Pressable>
            <Pressable
              style={[styles.controlButton, styles.finishButton]}
              onPress={handleFinish}
              disabled={isUploading}
            >
              <Text style={styles.controlButtonText}>{isUploading ? 'Saving…' : 'Finish Run'}</Text>
            </Pressable>
          </>
        )}
      </View>

      <View style={styles.mapContainer}>
        {currentLocation ? (
          <MapView
            style={styles.map}
            showsUserLocation
            region={{
              latitude: currentLocation.latitude,
              longitude: currentLocation.longitude,
              latitudeDelta: MINI_MAP_DELTA,
              longitudeDelta: MINI_MAP_DELTA,
            }}
          >
            {pathCoordinates.length > 1 && (
              <Polyline coordinates={pathCoordinates} strokeColor="#0ea5e9" strokeWidth={4} />
            )}
          </MapView>
        ) : (
          <View style={styles.mapPlaceholder}>
            <Text style={styles.mapPlaceholderText}>Your route will appear here once you start a run.</Text>
          </View>
        )}
      </View>
    </View>
  );
}

function Metric({ label, value, unit }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>
        {value}
        {unit ? <Text style={styles.metricUnit}> {unit}</Text> : null}
      </Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 24,
    paddingBottom: 16,
  },
  metric: {
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#ffffff',
    fontVariant: ['tabular-nums'],
  },
  metricUnit: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94a3b8',
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 4,
  },
  errorText: {
    color: '#fca5a5',
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  controlButton: {
    flex: 1,
    maxWidth: 220,
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
  },
  startButton: {
    backgroundColor: '#22c55e',
  },
  pauseButton: {
    backgroundColor: '#f59e0b',
  },
  resumeButton: {
    backgroundColor: '#22c55e',
  },
  finishButton: {
    backgroundColor: '#ef4444',
  },
  controlButtonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '800',
  },
  mapContainer: {
    flex: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
  mapPlaceholder: {
    flex: 1,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  mapPlaceholderText: {
    color: '#94a3b8',
    fontSize: 14,
    textAlign: 'center',
  },
});
