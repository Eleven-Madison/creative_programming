// User-marked door on the southeast-facing edge of Milan Building.
// The first/last approach is estimated from the screenshot, not a GPS survey.
export const buildingEntrances = [{
  id: 'milan-gefei-door',
  building: 'way/1038790001',
  coordinate: [108.6493967, 34.2547523],
  road: 'way/792592497',
  roadSegment: [[108.6504691, 34.2551625], [108.6493271, 34.2545946]],
  join: [108.64946222, 34.25466179],
}, {
  id: 'museum-level-door',
  building: 'way/1017709116',
  // Midpoint of the recessed wall marked in the screenshot.
  coordinate: [108.65101785, 34.2561855],
  road: 'way/1017723389',
  roadSegment: [[108.6517896, 34.2558267], [108.6511712, 34.2566561]],
  // Estimated approach out of the recess toward the eastern mapped footway.
  join: [108.65138273, 34.25637239],
  tactilePaving: false,
  steps: false,
  description: 'Gentle approach without steps or tactile paving.',
}, {
  id: 'reading-center-door',
  building: 'way/870325661',
  // Screenshot mark on the southwest facade; the approach to the footway is estimated.
  coordinate: [108.6520571, 34.2566761],
  road: 'way/1017723388',
  roadSegment: [[108.6521849, 34.2560203], [108.651568, 34.256862]],
  join: [108.65179936, 34.25654633],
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
