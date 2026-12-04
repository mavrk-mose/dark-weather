import { useCallback, useEffect, useState } from 'react';
import { LocationPermissionState } from '../types';

export interface GeolocationResult {
  coords: { lat: number; lon: number } | null;
  status: LocationPermissionState;
  error: string | null;
  requestLocation: () => Promise<{ lat: number; lon: number } | null>;
}

export function useGeolocation(): GeolocationResult {
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [status, setStatus] = useState<LocationPermissionState>(() =>
    typeof navigator !== 'undefined' && 'geolocation' in navigator ? 'idle' : 'unavailable'
  );
  const [error, setError] = useState<string | null>(null);

  const requestLocation = useCallback((): Promise<{ lat: number; lon: number } | null> => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setStatus('unavailable');
      setError('Geolocation is not supported by your browser.');
      return Promise.resolve(null);
    }

    setStatus('requesting');
    setError(null);

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const next = {
            lat: position.coords.latitude,
            lon: position.coords.longitude,
          };
          setCoords(next);
          setStatus('granted');
          setError(null);
          resolve(next);
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            setStatus('denied');
            setError(
              'Location permission was denied. Allow location access in your browser to see your local weather.'
            );
          } else if (err.code === err.POSITION_UNAVAILABLE) {
            setStatus('unavailable');
            setError('Your current location could not be determined.');
          } else {
            setStatus('denied');
            setError('Location request timed out. You can try again or search any city.');
          }
          resolve(null);
        },
        {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 5 * 60 * 1000,
        }
      );
    });
  }, []);

  // Listen for permission changes if the Permissions API is available
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.permissions) return;
    let active = true;
    let permissionStatus: PermissionStatus | null = null;

    navigator.permissions
      .query({ name: 'geolocation' })
      .then((perm) => {
        if (!active) return;
        permissionStatus = perm;
        perm.onchange = () => {
          if (!active) return;
          if (perm.state === 'denied') {
            setStatus('denied');
          } else if (perm.state === 'granted') {
            requestLocation();
          }
        };
      })
      .catch(() => {
        // Permissions API not supported for geolocation in some browsers
      });

    return () => {
      active = false;
      if (permissionStatus) {
        permissionStatus.onchange = null;
      }
    };
  }, [requestLocation]);

  return { coords, status, error, requestLocation };
}
