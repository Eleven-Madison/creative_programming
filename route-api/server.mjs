import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { campusMapLabels } from '../data/campusMapLabels.js';
import { createCampusRouter } from '../services/campusRouting.mjs';

const source = process.argv[2] ?? new URL('../data/milan_building_area_v2.geojson', import.meta.url);
const map = JSON.parse(readFileSync(source, 'utf8'));
const records = process.argv[2] ? [] : JSON.parse(readFileSync(new URL('../data/campus-points/campus-points.json', import.meta.url), 'utf8'));
const calculateRoute = createCampusRouter(map, campusMapLabels, records);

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
  const origin = url.searchParams.get('origin')?.trim();
  const destination = url.searchParams.get('destination')?.trim();
  const mode = url.searchParams.get('mode') ?? 'walking';
  const { status, data } = calculateRoute(origin, destination, mode);
  return send(res, status, data);
});
server.listen(Number(process.env.PORT ?? 3002), '127.0.0.1', () => {
  console.log(`Campus route API listening on http://127.0.0.1:${server.address().port}`);
});
