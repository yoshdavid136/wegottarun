import { useCallback, useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { useMutation } from '@tanstack/react-query';

import { createActivity } from '../services/api/activitiesApi';

const LOCATION_TASK_NAME = 'wgr-background-run-tracking';
const EARTH_RADIUS_METERS = 6371000;

// TaskManager.defineTask must run at module load time, not inside the hook —
// the OS can invoke this callback after a backgrounded app's JS context has
// been relaunched, so it can't close over component state. It writes into a
// plain module-level buffer instead; the hook drains that buffer on an
// interval while a run is active.
//
// KNOWN LIMITATION: this buffer is in-memory only. If iOS/Android fully
// kills the process under memory pressure mid-run, points captured after
// that (until the app relaunches) are lost. Hardening this — e.g. persisting
// each point to AsyncStorage as it arrives — is a reasonable next step
// before shipping, not implemented here since this is the foundational
// tracking screen.
let backgroundPointBuffer = [];

TaskManager.defineTask(LOCATION_TASK_NAME, ({ data, error }) => {
  if (error) {
    console.warn('Background location task error:', error.message);
    return;
  }
  const { locations } = data;
  backgroundPointBuffer.push(
    ...locations.map((loc) => ({
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
      recorded_at: new Date(loc.timestamp).toISOString(),
    }))
  );
});

function haversineDistanceMeters(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(h));
}

export function useLocationTracker() {
  const [status, setStatus] = useState('idle'); // 'idle' | 'running' | 'paused'
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [distanceMeters, setDistanceMeters] = useState(0);
  const [pathCoordinates, setPathCoordinates] = useState([]);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [hasBackgroundPermission, setHasBackgroundPermission] = useState(false);
  const [error, setError] = useState(null);

  // Full points (incl. recorded_at) accumulate in a ref — that array only
  // needs to exist for the final upload payload, so pushing to it doesn't
  // need to trigger a render. pathCoordinates (lat/lng only) is real state
  // because the Polyline has to actually redraw as points stream in.
  const pointsRef = useRef([]);
  const watchSubscriptionRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const drainIntervalRef = useRef(null);
  const segmentStartTimeRef = useRef(null);
  // Elapsed seconds accumulated across prior running segments, before the
  // current one — lets pause/resume freeze and continue the timer instead
  // of restarting it. Mirrored into a ref (elapsedSecondsRef) so pauseRun/
  // stopRun can read the latest value without depending on `elapsedSeconds`
  // state, which would otherwise change their identity every second.
  const pausedElapsedSecondsRef = useRef(0);
  const elapsedSecondsRef = useRef(0);

  const uploadMutation = useMutation({ mutationFn: createActivity });

  const addPoint = useCallback((point) => {
    const previous = pointsRef.current[pointsRef.current.length - 1];
    pointsRef.current.push(point);
    setCurrentLocation({ latitude: point.latitude, longitude: point.longitude });
    setPathCoordinates((path) => [...path, { latitude: point.latitude, longitude: point.longitude }]);

    if (previous) {
      const segmentMeters = haversineDistanceMeters(previous, point);
      // Ignore GPS noise — a stationary phone can drift a few meters between
      // fixes and would otherwise inflate distance over a long run.
      if (segmentMeters > 1) {
        setDistanceMeters((total) => total + segmentMeters);
      }
    }
  }, []);

  const requestPermissions = useCallback(async () => {
    const foreground = await Location.requestForegroundPermissionsAsync();
    if (foreground.status !== 'granted') {
      throw new Error('Foreground location permission is required to track a run.');
    }

    const background = await Location.requestBackgroundPermissionsAsync();
    setHasBackgroundPermission(background.status === 'granted');
    // Foreground-only is still usable — tracking just stops updating if the
    // app gets backgrounded mid-run. Don't hard-block on this one.
  }, []);

  const startWatchers = useCallback(async () => {
    watchSubscriptionRef.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 2000, distanceInterval: 5 },
      (location) => {
        addPoint({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          recorded_at: new Date(location.timestamp).toISOString(),
        });
      }
    );

    if (hasBackgroundPermission) {
      await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 5000,
        distanceInterval: 10,
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: 'We Gotta Run!',
          notificationBody: 'Tracking your run…',
        },
      });

      drainIntervalRef.current = setInterval(() => {
        if (backgroundPointBuffer.length > 0) {
          const drained = backgroundPointBuffer;
          backgroundPointBuffer = [];
          drained.forEach((point) => addPoint(point));
        }
      }, 3000);
    }

    segmentStartTimeRef.current = Date.now();
    timerIntervalRef.current = setInterval(() => {
      const next = pausedElapsedSecondsRef.current + Math.floor((Date.now() - segmentStartTimeRef.current) / 1000);
      elapsedSecondsRef.current = next;
      setElapsedSeconds(next);
    }, 1000);
  }, [addPoint, hasBackgroundPermission]);

  const stopWatchers = useCallback(async () => {
    watchSubscriptionRef.current?.remove();
    watchSubscriptionRef.current = null;

    if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME)) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
    }

    clearInterval(timerIntervalRef.current);
    clearInterval(drainIntervalRef.current);

    if (backgroundPointBuffer.length > 0) {
      const drained = backgroundPointBuffer;
      backgroundPointBuffer = [];
      drained.forEach((point) => addPoint(point));
    }
  }, [addPoint]);

  const startRun = useCallback(async () => {
    setError(null);

    try {
      await requestPermissions();
    } catch (err) {
      setError(err.message);
      return;
    }

    pointsRef.current = [];
    backgroundPointBuffer = [];
    pausedElapsedSecondsRef.current = 0;
    elapsedSecondsRef.current = 0;
    setDistanceMeters(0);
    setElapsedSeconds(0);
    setPathCoordinates([]);
    setStatus('running');

    await startWatchers();
  }, [requestPermissions, startWatchers]);

  const pauseRun = useCallback(async () => {
    pausedElapsedSecondsRef.current = elapsedSecondsRef.current;
    await stopWatchers();
    setStatus('paused');
  }, [stopWatchers]);

  const resumeRun = useCallback(async () => {
    setStatus('running');
    await startWatchers();
  }, [startWatchers]);

  const stopRun = useCallback(
    async (name) => {
      await stopWatchers();
      setStatus('idle');

      const points = pointsRef.current;
      if (points.length < 2) {
        const err = new Error('Not enough GPS points captured to save this run.');
        setError(err.message);
        throw err;
      }

      return uploadMutation.mutateAsync({
        name,
        duration_seconds: elapsedSecondsRef.current,
        points,
      });
    },
    [stopWatchers, uploadMutation]
  );

  // Safety net if the component unmounts mid-run (e.g. user navigates away)
  // so the GPS watch and background task don't keep running unbounded.
  useEffect(() => {
    return () => {
      stopWatchers();
    };
  }, [stopWatchers]);

  const currentPaceSecPerKm = distanceMeters > 0 ? elapsedSeconds / (distanceMeters / 1000) : null;

  return {
    status,
    isTracking: status === 'running',
    isPaused: status === 'paused',
    elapsedSeconds,
    distanceMeters,
    pathCoordinates,
    currentPaceSecPerKm,
    currentLocation,
    hasBackgroundPermission,
    error,
    startRun,
    pauseRun,
    resumeRun,
    stopRun,
    isUploading: uploadMutation.isPending,
    uploadError: uploadMutation.error,
  };
}
