export function isMapCoordinate(value) {
  return Array.isArray(value) && value.length === 2 && value.every(Number.isFinite)
    && Math.abs(value[0]) <= 180 && Math.abs(value[1]) <= 90;
}

export function isMappedCollectionPoint(point, bounds) {
  if (point?.mapStatus !== 'ready' || !isMapCoordinate(point.mapCoordinate)) return false;
  if (!Array.isArray(bounds) || bounds.length !== 4 || !bounds.every(Number.isFinite)) return false;
  const [longitude, latitude] = point.mapCoordinate;
  return longitude >= bounds[0] && longitude <= bounds[2] && latitude >= bounds[1] && latitude <= bounds[3];
}

export function getCollectionTrip(point, bounds) {
  if (!isMappedCollectionPoint(point, bounds)) return null;
  return {
    origin: 'Current location',
    destination: point.name,
    destinationCoordinate: [...point.mapCoordinate],
  };
}

// Display the place name, but ask the router for the saved entrance coordinate.
export function routeDestinationValue(name, coordinate) {
  return isMapCoordinate(coordinate) ? coordinate.join(',') : name.trim();
}
