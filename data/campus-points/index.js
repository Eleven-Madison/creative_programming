import records from './campus-points.json';
import { campusPointEnglish } from './pointEnglish';
import { campusPointPhotos } from './pointPhotos';

const markerTypes = {
  outdoor_steps: 'steps',
  steep_slope: 'steep-slope',
  uneven_road: 'uneven-road',
  narrow_passage: 'narrow-path',
  accessible_ramp: 'accessibility',
  cycle_lane: 'bicycle-lane',
  tactile_path: 'tactile-paving',
};

const passabilityKeys = {
  cycling: 'cycling',
  wheelchair: 'wheelchair',
  'heavy-load': 'heavy_load',
  'low-vision': 'blind',
};

const facilityTypes = ['accessibility', 'bicycle-lane', 'tactile-paving'];

export const campusPoints = records.map(point => ({
  ...point,
  ...campusPointEnglish[point.id],
  photoSources: campusPointPhotos[point.id],
}));

export function getCampusPointMarker(point, mode, visibleTypes) {
  const { kind, types, passability } = point;
  const status = passability[passabilityKeys[mode]];
  const mappedTypes = types.map(type => markerTypes[type]).filter(Boolean);
  const matchingTypes = mappedTypes.filter(type => visibleTypes.includes(type));
  const hazard = matchingTypes.find(type => !facilityTypes.includes(type));
  const facility = matchingTypes.find(type => facilityTypes.includes(type));

  if (kind === 'closed_entrance') return 'warning';
  if (mode === 'low-vision' && types.includes('tactile_path_blocked')) return 'warning';
  if (status === 'passable') return facility ?? hazard ?? null;
  if (status === 'blocked' || status === 'difficult') {
    if (types.includes('tactile_path_blocked') && !hazard) return 'warning';
    return hazard ?? mappedTypes.find(type => !facilityTypes.includes(type)) ?? 'warning';
  }
  return hazard ?? (kind === 'accessible_entrance' ? facility : null) ?? null;
}
