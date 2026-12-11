import { readFile, writeFile } from 'node:fs/promises';
import { campusPointEnglish } from '../data/campus-points/pointEnglish.js';

const records = JSON.parse(await readFile(new URL('../data/campus-points/campus-points.json', import.meta.url)));
const barriers = records.map(point => {
  const { id, kind, types, passability, mapCoordinate, mapStatus, observedDate } = point;
  const english = campusPointEnglish[id];
  return { id, ...english, kind, types, passability, mapCoordinate, mapStatus, observedDate };
});
const func = [
  '// Existing surveyed points. Edit descriptions here, then Deploy.',
  '// Coordinates are [longitude, latitude]. Keep IDs unchanged.',
  'const barriers = ' + JSON.stringify(barriers, null, 2) + ';',
  'msg.statusCode = 200;',
  'msg.headers = {',
  '  "Content-Type": "application/json; charset=utf-8",',
  '  "Cache-Control": "no-store",',
  '  "Access-Control-Allow-Origin": "*"',
  '};',
  'msg.payload = { schemaVersion: 1, count: barriers.length, barriers };',
  'return msg;',
].join('\n');
const flow = [
  { id: 'ableway_campus_tab', type: 'tab', label: 'Ableway · Campus data', disabled: false,
    info: 'GET /ableway/barriers returns the 25 surveyed points. App keeps its bundled photos and an offline fallback. This endpoint does not accept uploads.' },
  { id: 'ableway_campus_note', type: 'comment', z: 'ableway_campus_tab', name: 'GET /ableway/barriers → 25 surveyed points', x: 270, y: 80, wires: [] },
  { id: 'ableway_campus_get', type: 'http in', z: 'ableway_campus_tab', name: 'App requests obstacles',
    url: '/ableway/barriers', method: 'get', upload: false, swaggerDoc: '', x: 180, y: 160, wires: [['ableway_campus_data']] },
  { id: 'ableway_campus_data', type: 'function', z: 'ableway_campus_tab', name: 'Campus points (25)',
    func, outputs: 1, timeout: 0, noerr: 0, initialize: '', finalize: '', libs: [],
    x: 430, y: 160, wires: [['ableway_campus_response', 'ableway_campus_debug']] },
  { id: 'ableway_campus_response', type: 'http response', z: 'ableway_campus_tab', name: 'Return JSON to App',
    statusCode: '', headers: {}, x: 710, y: 140, wires: [] },
  { id: 'ableway_campus_debug', type: 'debug', z: 'ableway_campus_tab', name: 'Request received · point count',
    active: true, tosidebar: true, console: false, tostatus: false, complete: 'payload.count', targetType: 'msg',
    statusVal: '', statusType: 'auto', x: 750, y: 220, wires: [] },
];
await writeFile(new URL('./ableway-barriers.flow.json', import.meta.url), JSON.stringify(flow, null, 2) + '\n');
console.log('Generated flow with ' + barriers.length + ' surveyed points.');
