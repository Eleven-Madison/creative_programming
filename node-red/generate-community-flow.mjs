import { readFile, writeFile } from 'node:fs/promises';

const read = file => readFile(new URL(file, import.meta.url), 'utf8');
const points = JSON.parse(await read('../data/campus-points/campus-points.json'));
const { bbox } = JSON.parse(await read('../data/milan_building_area_v2.geojson'));
const rules = (await read('../services/communityData.mjs')).replace(/^export /gm, '');
const logic = await read('./community-function.js');
const tabId = 'ableway_community_tab';
const functionId = 'ableway_community_handler';
const responseId = 'ableway_community_response';
const flow = [
  { id: tabId, type: 'tab', label: 'Ableway · Community', info: 'Shared campus markers and reviews. Requires the ablewayCommunity context store.' },
  ...['get', 'post'].map((method, index) => ({
    id: 'ableway_community_' + method, type: 'http in', z: tabId, name: method.toUpperCase() + ' community',
    url: '/ableway/community', method, upload: false, swaggerDoc: '', x: 180, y: 120 + index * 60, wires: [[functionId]],
  })),
  { id: functionId, type: 'function', z: tabId, name: 'Validate and store shared posts',
    func: [
      'const campusPointIds = ' + JSON.stringify(points.map(point => point.id)) + ';',
      'const campusBounds = ' + JSON.stringify(bbox) + ';',
      rules, logic,
    ].join('\n'), outputs: 1, timeout: 0, initialize: '', finalize: '', libs: [],
    x: 440, y: 180, wires: [[responseId]] },
  { id: responseId, type: 'http response', z: tabId, name: 'Return community data',
    statusCode: '', headers: {}, x: 730, y: 180, wires: [] },
];

await writeFile(new URL('./ableway-community.flow.json', import.meta.url), JSON.stringify(flow, null, 2) + '\n');
