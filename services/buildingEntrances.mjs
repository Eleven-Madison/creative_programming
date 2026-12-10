// User-marked door on the southeast-facing edge of Milan Building.
// The first/last approach is estimated from the screenshot, not a GPS survey.
export const buildingEntrances = [{
  id: 'milan-gefei-door',
  building: 'way/1038790001',
  coordinate: [108.6493967, 34.2547523],
  road: 'way/792592497',
  roadSegment: [[108.6504691, 34.2551625], [108.6493271, 34.2545946]],
  join: [108.64946222, 34.25466179],
}];

export function entranceGraph(map) {
  const features = [...map.features];
  const gates = new Map();
  for (const gate of buildingEntrances) {
    if (!features.some(feature => feature.id === gate.building)) continue;
    const index = features.findIndex(feature => feature.id === gate.road);
    const road = features[index];
    if (road?.geometry.type !== 'LineString') continue;
    const line = [...road.geometry.coordinates];
    const [a, b] = gate.roadSegment.map(point => point.join(','));
    const end = line.findIndex((point, i) => i > 0 &&
      ((line[i-1].join(',') === a && point.join(',') === b) ||
       (line[i-1].join(',') === b && point.join(',') === a)));
    if (end < 0) continue;
    line.splice(end, 0, gate.join);
    features[index] = { ...road, geometry: { ...road.geometry, coordinates: line } };
    features.push({ properties: { highway: 'footway' },
      geometry: { type: 'LineString', coordinates: [gate.join, gate.coordinate] } });
    gates.set(gate.building, gate);
  }
  return { features, gates };
}
