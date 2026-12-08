import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

const source = process.argv[2] ?? 'data/milan_building_area_v2.geojson';
const map = JSON.parse(readFileSync(source, 'utf8'));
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

for (const { properties: p = {}, geometry } of map.features) {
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
      if (p['oneway:foot'] !== '-1') a.edges.push({ to: b, distance, steps });
      if (p['oneway:foot'] !== 'yes') b.edges.push({ to: a, distance, steps });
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

function route(from, to, avoidSteps) {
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
      return { points: points.reverse(), distance: costs.get(current) };
    }
    pending.delete(current);
    for (const { to, distance, steps } of current.edges) {
      const cost = costs.get(current) + distance;
      if ((avoidSteps && steps) || cost >= (costs.get(to) ?? Infinity)) continue;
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

function send(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(JSON.stringify(data));
}

const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname !== '/routes') return send(res, 404, { error: 'Endpoint not found' });
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return send(res, 405, { error: 'Method not allowed' });
  }
  const origin = coordinate(url.searchParams.get('origin'));
  const destination = coordinate(url.searchParams.get('destination'));
  const mode = url.searchParams.get('mode') ?? 'walking';
  if (!origin || !destination || !['walking', 'avoid-known-steps'].includes(mode)) {
    return send(res, 400, { error: 'Supply origin and destination as longitude,latitude and a supported mode' });
  }
  const from = snap(origin);
  const to = snap(destination);
  if (!from || !to) return send(res, 422, { error: 'Point is more than 35 metres from a mapped road vertex' });
  const result = route(from.node, to.node, mode === 'avoid-known-steps');
  if (!result) return send(res, 404, { error: 'No connected route found' });
  return send(res, 200, {
    mode, distanceMeters: Math.round(result.distance), fieldVerified: false,
    originSnapMeters: Math.round(from.distance), destinationSnapMeters: Math.round(to.distance),
    geometry: {
      type: 'LineString',
      coordinates: result.points.length === 1 ? [result.points[0], result.points[0]] : result.points,
    },
    attribution: map.attribution ?? '© OpenStreetMap contributors',
  });
});
server.listen(Number(process.env.PORT ?? 3002), '127.0.0.1', () => {
  console.log(`Campus route API listening on http://127.0.0.1:${server.address().port}`);
});
