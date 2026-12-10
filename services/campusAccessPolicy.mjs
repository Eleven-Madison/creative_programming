export const campusTravelProfiles = {
  wheelchair: { field: 'wheelchair', avoidSteps: true, difficultyFactor: 3 },
  'heavy-load': { field: 'heavy_load', avoidSteps: true, difficultyFactor: 2 },
  cycling: { field: 'cycling', avoidSteps: true, difficultyFactor: 2 },
  'low-vision': { field: 'blind', avoidSteps: false, difficultyFactor: 3 },
};

function edgeKey(from, to) {
  return [from.join(','), to.join(',')].sort().join('|');
}

// Each assignment must come from a reviewed match to a pair of adjacent route nodes.
// The point's camera/GPS location alone does not establish which path it affects.
export function createCampusAccessPolicy(points, assignments) {
  const pointsById = new Map(points.map(point => [point.id, point]));
  const pointsByEdge = new Map();
  for (const { pointId, from, to } of assignments) {
    const point = pointsById.get(pointId);
    if (!point) throw new RangeError(`Unknown campus point: ${pointId}`);
    const key = edgeKey(from, to);
    if (!pointsByEdge.has(key)) pointsByEdge.set(key, new Set());
    pointsByEdge.get(key).add(point);
  }

  return function traversalFactor(mode, from, to, properties = {}) {
    const profile = Object.hasOwn(campusTravelProfiles, mode) ? campusTravelProfiles[mode] : null;
    if (!profile) return 1;
    if (profile.avoidSteps && properties.highway === 'steps') return Infinity;
    if (mode === 'cycling' && ['no', 'private', 'dismount'].includes(properties.bicycle)) return Infinity;
    if (mode === 'wheelchair' && properties.wheelchair === 'no') return Infinity;

    let factor = mode === 'low-vision' && properties.highway === 'steps' ? 2 : 1;
    const associatedPoints = pointsByEdge.get(edgeKey(from, to));
    for (const point of associatedPoints ?? []) {
      const state = point.passability?.[profile.field];
      if (state === 'blocked' || point.kind === 'closed_entrance') return Infinity;
      if (state === 'difficult') factor = Math.max(factor, profile.difficultyFactor);
    }
    return factor;
  };
}
