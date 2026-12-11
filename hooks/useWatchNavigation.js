import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useIsFocused } from '@react-navigation/native';
import { startWatchRoute, subscribeToWatch, watchStatus } from '../services/campusWatch';
import { fieldPathAssignments } from '../services/fieldPathAssignments.mjs';

function mappedHazards(coordinates) {
  if (!coordinates) return [];
  const radians = Math.PI / 180;
  const scale = 6371008.8 * radians;
  const longitudeScale = scale * Math.cos(coordinates[0][1] * radians);
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const hazards = [];
  let distance = 0;
  for (let i = 1; i < coordinates.length; i += 1) {
    const a = coordinates[i - 1];
    const b = coordinates[i];
    const end = distance + Math.hypot((a[0] - b[0]) * longitudeScale, (a[1] - b[1]) * scale);
    for (const { pointId, from, to } of fieldPathAssignments) {
      if ((same(a, from) && same(b, to)) || (same(b, from) && same(a, to))) {
        hazards.push({ id: 'hazard-' + pointId, start: distance - 20, end });
      }
    }
    distance = end;
  }
  return hazards;
}

export default function useWatchNavigation(tracker, coordinates, guidance, ending) {
  const focused = useIsFocused();
  const status = useSyncExternalStore(subscribeToWatch, watchStatus);
  const enabled = focused && !ending && status === 'connected' && Boolean(tracker);
  const hazards = useMemo(() => mappedHazards(coordinates), [coordinates]);
  const session = useRef(null);
  const latest = useRef(null);

  useEffect(() => {
    latest.current = guidance;
    if (guidance) {
      const voiceCues = hazards.filter(({ start, end }) =>
        guidance.progressMeters >= start && guidance.progressMeters <= end);
      latest.current = { ...guidance, voiceCues };
    }
    if (enabled) session.current?.update(latest.current).catch(() => {});
  }, [enabled, guidance, hazards]);

  useEffect(() => {
    if (!enabled) return;
    const route = startWatchRoute();
    if (!route) return;
    session.current = route;
    const send = () => route.update(latest.current).catch(() => {});
    send();
    const timer = setInterval(send, 2000);
    return () => {
      clearInterval(timer);
      session.current = null;
      route.stop().catch(() => {});
    };
  }, [enabled, tracker]);
}
