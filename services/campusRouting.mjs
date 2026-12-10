import { entranceGraph } from './buildingEntrances.mjs';
import { campusTravelProfiles, createCampusAccessPolicy } from './campusAccessPolicy.mjs';
import { fieldPathAssignments } from './fieldPathAssignments.mjs';

export function createCampusRouter(map, campusMapLabels, records = []) {
  const assignments = fieldPathAssignments.filter(entry => records.some(point => point.id === entry.pointId));
  const factorFor = createCampusAccessPolicy(records, assignments);
  const walkable = new Set([
    'footway', 'pedestrian', 'steps', 'path', 'residential', 'living_street',
    'service', 'unclassified', 'tertiary', 'secondary', 'track',
  ]);
  const nodes = new Map();
  const blocked = new Set(['no', 'private']);
  const radians = Math.PI / 180;
  const key = (point) => point.slice(0, 2).join(',');

  function meters([lon1, lat1], [lon2, lat2]) {
    const y = Math.sin((lat2 - lat1) * radians / 2);
    const x = Math.sin((lon2 - lon1) * radians / 2);
    const h = y * y + x * x * Math.cos(lat1 * radians) * Math.cos(lat2 * radians);
    return 12742000 * Math.asin(Math.sqrt(Math.min(1, h)));
  }

  function node(point) {
    const id = key(point);
    if (!nodes.has(id)) nodes.set(id, { point: point.slice(0, 2), edges: [] });
    return nodes.get(id);
  }

  const { features, gates } = entranceGraph(map);
  for (const { properties: p = {}, geometry } of features) {
    if (!walkable.has(p.highway) || p.area === 'yes' ||
        blocked.has(p.foot) || (p.foot == null && blocked.has(p.access))) continue;
    const lines = geometry?.type === 'LineString' ? [geometry.coordinates]
      : geometry?.type === 'MultiLineString' ? geometry.coordinates : [];
    for (const line of lines) {
      for (let i = 1; i < line.length; i++) {
        const a = node(line[i - 1]);
        const b = node(line[i]);
        const distance = meters(a.point, b.point);
        if (!distance) continue;
        const steps = p.highway === 'steps';
        if (p['oneway:foot'] !== '-1') a.edges.push({ to: b, distance, steps, properties: p });
        if (p['oneway:foot'] !== 'yes') b.edges.push({ to: a, distance, steps, properties: p });
      }
    }
  }

  function snap(point) {
    let closest, distance = Infinity;
    for (const node of nodes.values()) {
      const candidate = meters(point, node.point);
      if (candidate < distance) [closest, distance] = [node, candidate];
    }
    return distance <= 35 ? { node: closest, distance } : null;
  }

  function route(from, to, mode) {
    const costs = new Map([[from, 0]]);
    const previous = new Map();
    const pending = new Set([from]);
    while (pending.size) {
      let current;
      for (const node of pending) {
        if (!current || costs.get(node) < costs.get(current)) current = node;
      }
      if (current === to) {
        const points = [current.point];
        for (let p = previous.get(current); p; p = previous.get(p)) points.push(p.point);
        points.reverse();
        const distance = points.reduce((sum, point, i) => i ? sum + meters(points[i - 1], point) : sum, 0);
        return { points, distance, cost: costs.get(current) };
      }
      pending.delete(current);
      for (const { to, distance, steps, properties } of current.edges) {
        const factor = factorFor(mode, current.point, to.point, properties);
        const cost = costs.get(current) + distance * factor;
        if ((mode === 'avoid-known-steps' && steps) || cost >= (costs.get(to) ?? Infinity)) continue;
        costs.set(to, cost);
        previous.set(to, current);
        pending.add(to);
      }
    }
    return null;
  }

  function coordinate(value) {
    const fields = value?.split(',');
    if (fields?.length !== 2 || fields.some((part) => !part.trim())) return null;
    const [lon, lat] = fields.map(Number);
    return Number.isFinite(lon) && Number.isFinite(lat) &&
      Math.abs(lon) <= 180 && Math.abs(lat) <= 90 ? [lon, lat] : null;
  }

  const normalize = (value) => value?.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
  const searchIndex = new Map();
  for (const feature of map.features) {
    const label = campusMapLabels[feature.id ?? feature.properties?.['@id']];
    const names = [feature.properties?.name, feature.properties?.['name:en'], label?.text, label?.shortText];
    if (label?.text === 'Milan Building') names.push('Milano Building');
    for (const name of new Set(names.map(normalize).filter(Boolean))) {
      if (!searchIndex.has(name)) searchIndex.set(name, []);
      searchIndex.get(name).push(feature);
    }
  }

  function inMap([lon, lat]) {
    if (!map.bbox) return true;
    const [west, south, east, north] = map.bbox;
    return lon >= west && lon <= east && lat >= south && lat <= north;
  }

  function resolve(value) {
    const point = coordinate(value);
    if (point) return { match: snap(point) };
    const input = normalize(value);
    if (!input) return {};
    const candidates = searchIndex.get(input) ?? [];
    const streets = candidates.flatMap(({ geometry, properties }) => {
      if (!properties?.highway) return [];
      if (geometry?.type === 'LineString') return geometry.coordinates;
      if (geometry?.type === 'MultiLineString') return geometry.coordinates.flat();
      return [];
    }).filter(inMap).map(point => nodes.get(key(point))).filter(Boolean);
    if (streets.length) return { match: { node: streets[Math.floor(streets.length / 2)], distance: 0 } };
    const places = candidates.filter(({ geometry }) => geometry?.type === 'Point' ||
      geometry?.type === 'Polygon' || geometry?.type === 'MultiPolygon');
    if (places.length !== 1) return {};
    const { geometry } = places[0];
    const points = geometry.type === 'Point' ? [geometry.coordinates]
      : geometry.type === 'Polygon' ? geometry.coordinates[0]
        : geometry.coordinates.flatMap(polygon => polygon[0]);
    // Use the nearby mapped road at the building boundary until entrances are surveyed.
    let match;
    for (const boundary of points) {
      const candidate = snap(boundary);
      if (candidate && (!match || candidate.distance < match.distance)) match = candidate;
    }
    return { match };
  }

  return function calculateRoute(origin, destination, mode = 'walking') {
    if (!origin || !destination || (!['walking', 'avoid-known-steps'].includes(mode) && !Object.hasOwn(campusTravelProfiles, mode))) {
      return { status: 400, data: { error: 'Supply two campus place names or longitude,latitude coordinates.' } };
    }
    function endpointOptions(value) {
      const matches = searchIndex.get(normalize(value)) ?? [];
      const entrancesForBuilding = matches.length === 1 && gates.get(matches[0].id);
      if (entrancesForBuilding) {
        return entrancesForBuilding.map(gate => ({
          node: nodes.get(key(gate.coordinate)),
          distance: 0,
          entrance: gate.id,
          status: gate.access?.[mode] ?? 'passable',
        })).filter(option => option.status !== 'blocked');
      }
      const resolved = resolve(value).match;
      const profile = campusTravelProfiles[mode];
      if (!profile) return resolved ? [resolved] : [];
      const feature = (searchIndex.get(normalize(value)) ?? []).find(item => item.properties?.building);
      const building = feature?.properties?.name;
      const entranceIds = {
        '涵英楼': ['H003', 'H005', 'H006', 'H008'],
        '创新港图书资料中心': ['T001', 'T003', 'T004', 'T005'],
      }[building];
      if (!entranceIds) return resolved ? [resolved] : [];
      const entrances = records.filter(point => entranceIds.includes(point.id));
      if (!entrances.length) return resolved ? [resolved] : [];
      const options = [];
      for (const entrance of entrances) {
        const status = entrance.passability[profile.field];
        if (entrance.kind === 'closed_entrance' || status === 'blocked') continue;
        const match = snap(entrance.mapCoordinate);
        if (!match) continue;
        options.push({ ...match, entrance: entrance.id, status });
      }
      // A building may have no surveyed entrance connected to a mapped node.
      // Keep its ordinary approach available, explicitly unverified.
      return options.length ? options : resolved && entrances.some(point =>
        point.kind !== 'closed_entrance' && point.passability[profile.field] !== 'blocked')
        ? [{ ...resolved, status: 'unknown' }] : [];
    }
    const starts = endpointOptions(origin);
    const ends = endpointOptions(destination);
    if (!starts.length || !ends.length) {
      return { status: 422, data: { error: 'Could not match an available approach to both places.' } };
    }
    let result, from, to;
    let bestScore = Infinity;
    const penalty = match => match.status === 'difficult' ? 100 : match.status === 'unknown' ? 150 : 0;
    for (const start of starts) {
      for (const end of ends) {
        const candidate = route(start.node, end.node, mode);
        if (!candidate) continue;
        const score = candidate.cost + start.distance + end.distance + penalty(start) + penalty(end);
        if (score < bestScore) {
          bestScore = score;
          result = candidate;
          from = start;
          to = end;
        }
      }
    }
    if (!result) return { status: 404, data: { error: 'No connected route found' } };
    return {
      status: 200,
      data: {
        mode, distanceMeters: Math.round(result.distance), fieldVerified: false,
        originEntranceId: from.entrance ?? null, destinationEntranceId: to.entrance ?? null,
        originSnapMeters: Math.round(from.distance), destinationSnapMeters: Math.round(to.distance),
        geometry: {
          type: 'LineString',
          coordinates: result.points.length === 1 ? [result.points[0], result.points[0]] : result.points,
        },
        attribution: map.attribution ?? '© OpenStreetMap contributors',
      },
    };
  };
}
