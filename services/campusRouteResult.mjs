export function hasMappedLine(result) {
  const geometry = result?.geometry;
  return Number.isFinite(result?.distanceMeters) && result.distanceMeters >= 0
    && geometry?.type === 'LineString' && Array.isArray(geometry.coordinates)
    && geometry.coordinates.length >= 2
    && geometry.coordinates.every(point => Array.isArray(point)
      && Number.isFinite(point[0]) && Number.isFinite(point[1]));
}

export function routeModeLabel(mode) {
  return mode === 'avoid-known-steps' ? 'Avoid known steps' : 'Walking route';
}
