import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState } from 'react';
import { barrierTypeIcons } from '../components/travelModes';
import { isMappedCollectionPoint } from '../services/collectionDestination.mjs';

const map = require('../data/milan_building_area_v2.geojson');

const keyPrefix = '@ableway/personal-markers/v1/';

function readMarker(key, value) {
  try {
    const point = JSON.parse(value);
    if (point?.id === key.slice(keyPrefix.length) && Object.hasOwn(barrierTypeIcons, point.barrierType)
      && typeof point.name === 'string' && point.mapStatus === 'ready'
      && point.mapCoordinate?.length === 2 && point.mapCoordinate.every(Number.isFinite)) return point;
  } catch {
    // A damaged record should not hide the remaining markers.
  }
  return null;
}

export default function useLocalMarkers(community) {
  const [points, setPoints] = useState([]);
  const visiblePoints = useMemo(() => {
    const merged = new Map(points.map(point => [point.id, point]));
    for (const marker of community.markers) {
      merged.set(marker.id, {
        ...merged.get(marker.id), ...marker, condition: 'Community marker', mapStatus: 'ready',
      });
    }
    return [...merged.values()];
  }, [points, community.markers]);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith(keyPrefix));
        if (!keys.length) return;
        const records = await AsyncStorage.multiGet(keys);
        const restored = records.map(([key, value]) => readMarker(key, value)).filter(Boolean);
        if (active) setPoints(current => {
          const existing = new Set(current.map(({ id }) => id));
          return [...current, ...restored.filter(({ id }) => !existing.has(id))];
        });
      } catch {
        // Saving remains available if reading old markers fails.
      }
    }
    load();
    return () => { active = false; };
  }, []);

  async function saveMarker(draft, coordinate, id) {
    if (!draft.name.trim() || !Object.hasOwn(barrierTypeIcons, draft.type)
      || !isMappedCollectionPoint({ mapStatus: 'ready', mapCoordinate: coordinate }, map.bbox)) {
      throw new Error('Invalid marker');
    }
    const point = {
      id,
      name: draft.name.trim(),
      description: draft.description.trim(),
      condition: 'Personal marker',
      barrierType: draft.type,
      mapCoordinate: coordinate,
      mapStatus: 'ready',
      photoSources: { all: draft.photos },
    };
    await AsyncStorage.setItem(keyPrefix + point.id, JSON.stringify(point));
    setPoints(current => [point, ...current.filter(saved => saved.id !== point.id)]);
    if (community.enabled) {
      try {
        await community.publish('marker', point);
      } catch {
        throw new Error('Saved on this device. Could not share with the campus server. Try again.');
      }
    }
    return point;
  }

  return { points: visiblePoints, saveMarker };
}
