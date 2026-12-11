import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Platform, TurboModuleRegistry } from 'react-native';

const CampusLocationContext = createContext(null);
const deniedMessage = 'Allow location access in your device or browser settings.';
const unavailableMessage = 'Could not get your location. Try again.';
const outsideMessage = 'You are outside this campus map.';
const locatingMessage = 'Finding your location…';

async function watchDeviceLocation(onPosition, onError) {
  if (Platform.OS === 'web') {
    const geolocation = globalThis.navigator?.geolocation;
    if (!geolocation) {
      onError('Use HTTPS or localhost to enable location in this browser.');
      return;
    }
    const id = geolocation.watchPosition(
      ({ coords }) => onPosition(coords),
      ({ code }) => onError(code === 1 ? deniedMessage : unavailableMessage),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
    );
    return () => geolocation.clearWatch(id);
  }

  const Location = await import('expo-location');
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) {
    onError(deniedMessage);
    return;
  }
  if (!(await Location.hasServicesEnabledAsync())) {
    onError('Turn on location services, then tap the location button to retry.');
    return;
  }
  if (Platform.OS === 'android' && TurboModuleRegistry.get('RNCGeolocation')) {
    // Android system GPS also works on phones without Google Play services.
    const { default: Geolocation } = await import('@react-native-community/geolocation');
    Geolocation.setRNConfiguration({ skipPermissionRequests: true, locationProvider: 'android' });
    const id = Geolocation.watchPosition(
      ({ coords }) => onPosition(coords),
      ({ code }) => onError(code === 1 ? deniedMessage : unavailableMessage),
      { enableHighAccuracy: permission.android?.accuracy !== 'coarse', distanceFilter: 1 },
    );
    return () => Geolocation.clearWatch(id);
  }
  const subscription = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.High, distanceInterval: 1, timeInterval: 1000 },
    ({ coords }) => onPosition(coords),
    () => onError(unavailableMessage),
  );
  return () => subscription.remove();
}

function campusCoordinate({ longitude, latitude }, [west, south, east, north]) {
  if (longitude >= west && longitude <= east && latitude >= south && latitude <= north) {
    return [longitude, latitude];
  }
  return null;
}

export function CampusLocationProvider({ bounds, children }) {
  const [position, setPosition] = useState({ coordinate: null, message: '', locating: false });
  const watch = useRef(null);
  const navigationUsers = useRef(0);

  const stop = useCallback(() => {
    const active = watch.current;
    watch.current = null;
    if (!active) return;
    clearTimeout(active.timer);
    active.remove?.();
  }, []);

  useEffect(() => stop, [stop]);

  const start = useCallback((onLocated, manual) => {
    if (watch.current) {
      const active = watch.current;
      active.manual ||= manual;
      if (active.coordinate) onLocated?.(active.coordinate);
      else if (!active.receivedPosition && onLocated) active.onLocated = onLocated;
      return;
    }

    const active = { onLocated, manual, coordinate: null, timer: null, remove: null, receivedPosition: false };
    watch.current = active;
    setPosition({ coordinate: null, message: locatingMessage, locating: true });

    function onError(message) {
      if (watch.current !== active) return;
      stop();
      setPosition({ coordinate: null, message, locating: false });
    }

    function onPosition(coords) {
      if (watch.current !== active) return;
      clearTimeout(active.timer);
      const coordinate = campusCoordinate(coords, bounds);
      active.coordinate = coordinate;
      setPosition({ coordinate, message: coordinate ? '' : outsideMessage, locating: false });
      if (!active.receivedPosition && coordinate) active.onLocated?.(coordinate);
      active.receivedPosition = true;
      active.onLocated = null;
    }

    watchDeviceLocation(onPosition, onError).then(remove => {
      if (watch.current !== active) {
        remove?.();
        return;
      }
      active.remove = remove;
      if (!active.receivedPosition) {
        active.timer = setTimeout(() => onError(unavailableMessage), 20000);
      }
    }).catch(() => onError(unavailableMessage));
  }, [bounds, stop]);

  const locate = onLocated => start(onLocated, navigationUsers.current === 0);
  const beginNavigation = useCallback(() => {
    navigationUsers.current += 1;
    start(undefined, false);
    return () => {
      navigationUsers.current -= 1;
      if (navigationUsers.current === 0 && !watch.current?.manual) {
        stop();
        setPosition({ coordinate: null, message: '', locating: false });
      }
    };
  }, [start, stop]);

  return (
    <CampusLocationContext.Provider value={{ ...position, locate, beginNavigation }}>
      {children}
    </CampusLocationContext.Provider>
  );
}

export function useNavigationLocation(enabled) {
  const { coordinate, locating, message, beginNavigation } = useContext(CampusLocationContext);
  useEffect(() => {
    if (enabled) return beginNavigation();
  }, [beginNavigation, enabled]);
  return { coordinate, locating, message };
}

export function useNavigationHeading(enabled) {
  const [heading, setHeading] = useState(null);
  useEffect(() => {
    setHeading(null);
    if (!enabled || (Platform.OS !== 'android' && Platform.OS !== 'ios')) return;

    let active = true;
    let subscription;
    function onError() {
      if (active) setHeading(null);
    }
    async function start() {
      const Location = await import('expo-location');
      if (!active) return;
      const watch = await Location.watchHeadingAsync(({ trueHeading, magHeading }) => {
        if (!active) return;
        const bearing = Number.isFinite(trueHeading) && trueHeading >= 0 ? trueHeading : magHeading;
        setHeading(Number.isFinite(bearing) && bearing >= 0 ? bearing % 360 : null);
      }, onError);
      if (active) subscription = watch;
      else watch.remove();
    }
    start().catch(onError);
    return () => {
      active = false;
      subscription?.remove();
    };
  }, [enabled]);
  return enabled ? heading : null;
}

export default function useCampusLocation() {
  const location = useContext(CampusLocationContext);
  const onLocated = useRef(null);
  useEffect(() => () => { onLocated.current = null; }, []);

  return {
    ...location,
    locate(callback) {
      onLocated.current = callback;
      location.locate(coordinate => {
        onLocated.current?.(coordinate);
        onLocated.current = null;
      });
    },
  };
}
