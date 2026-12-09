import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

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
  const subscription = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.High, distanceInterval: 5, timeInterval: 3000 },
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

  function stop() {
    const active = watch.current;
    watch.current = null;
    if (!active) return;
    clearTimeout(active.timer);
    active.remove?.();
  }

  useEffect(() => () => stop(), []);

  function locate(onLocated) {
    if (watch.current) {
      if (position.coordinate) onLocated?.(position.coordinate);
      return;
    }

    const active = { onLocated, timer: null, remove: null, receivedPosition: false };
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
  }

  return <CampusLocationContext.Provider value={{ ...position, locate }}>{children}</CampusLocationContext.Provider>;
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
