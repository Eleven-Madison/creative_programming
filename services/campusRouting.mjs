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

  // Match the closest point along a path, including the middle of long OSM segments.
  const segments = [];
  const seenSegments = new Set();
  for (const a of nodes.values()) {
    for (const edge of a.edges) {
      const b = edge.to;
      const id = [key(a.point), key(b.point)].sort().join('|');
      if (seenSegments.has(id)) continue;
      seenSegments.add(id);
      const forward = a.edges.find(candidate => candidate.to === b);
      const reverse = b.edges.find(candidate => candidate.to === a);
      segments.push({ id, a, b, forward, reverse });
    }
  }

  function allowed(edge, from, mode) {
    return edge && !(mode === 'avoid-known-steps' && edge.steps)
      && Number.isFinite(factorFor(mode, from.point, edge.to.point, edge.properties));
  }

  function snap(point, mode) {
    if (!inMap(point)) return null;
    let nearest = null;
    const xScale = 111195 * Math.cos(point[1] * radians);
    const yScale = 111195;
    for (const segment of segments) {
      const { a, b, forward, reverse } = segment;
      if (!allowed(forward, a, mode) && !allowed(reverse, b, mode)) continue;
      const ax = (a.point[0] - point[0]) * xScale;
      const ay = (a.point[1] - point[1]) * yScale;
      const dx = (b.point[0] - a.point[0]) * xScale;
      const dy = (b.point[1] - a.point[1]) * yScale;
      const fraction = Math.min(1, Math.max(0, -(ax * dx + ay * dy) / (dx * dx + dy * dy)));
      const projected = [
        a.point[0] + fraction * (b.point[0] - a.point[0]),
        a.point[1] + fraction * (b.point[1] - a.point[1]),
      ];
      const distance = meters(point, projected);
      if (distance > 35 || (nearest && distance >= nearest.distance)) continue;
      const atEnd = fraction < 1e-8 ? a : fraction > 1 - 1e-8 ? b : null;
      nearest = { node: atEnd, point: projected, fraction, segment, distance };
    }
    return nearest;
  }

  function connectPins(matches) {
    const extra = new Map();
    const cuts = new Map();
    for (const match of matches) {
      if (match.node) continue;
      const { segment, fraction, point } = match;
      if (!cuts.has(segment)) cuts.set(segment, []);
      const onSegment = cuts.get(segment);
      let cut = onSegment.find(candidate => Math.abs(candidate.fraction - fraction) < 1e-9);
      if (!cut) {
        cut = { fraction, node: { point, edges: [] } };
        onSegment.push(cut);
      }
      match.node = cut.node;
    }
    function link(from, to, original, policyFrom, policyTo) {
      if (!original) return;
      if (!extra.has(from)) extra.set(from, []);
      extra.get(from).push({ ...original, to, distance: meters(from.point, to.point), policyFrom, policyTo });
    }
    for (const [segment, inside] of cuts) {
      const { a, b, forward, reverse } = segment;
      const chain = [{ fraction: 0, node: a }, ...inside, { fraction: 1, node: b }]
        .sort((one, two) => one.fraction - two.fraction);
      for (let index = 1; index < chain.length; index++) {
        const from = chain[index - 1].node, to = chain[index].node;
        link(from, to, forward, a.point, b.point);
        link(to, from, reverse, b.point, a.point);
      }
    }
    return extra;
  }

  function route(from, to, mode, extra) {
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
      for (const { to, distance, steps, properties, policyFrom, policyTo } of [...current.edges, ...(extra.get(current) ?? [])]) {
        const factor = factorFor(mode, policyFrom ?? current.point, policyTo ?? to.point, properties);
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

  function resolve(value, mode) {
    const point = coordinate(value);
    if (point) return { match: snap(point, mode) };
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
      const candidate = snap(boundary, mode);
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
      const resolved = resolve(value, mode).match;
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
        const match = snap(entrance.mapCoordinate, mode);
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
      const missing = !starts.length ? 'start' : 'destination';
      return { status: 422, data: { error: 'Could not connect the ' + missing + ' to a usable mapped path within 35 m. Move its pin closer to a path or choose another travel mode.' } };
    }
    const extra = connectPins([...starts, ...ends]);
    let result, from, to;
    let bestScore = Infinity;
    const penalty = match => match.status === 'difficult' ? 100 : match.status === 'unknown' ? 150 : 0;
    for (const start of starts) {
      for (const end of ends) {
        const candidate = route(start.node, end.node, mode, extra);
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
