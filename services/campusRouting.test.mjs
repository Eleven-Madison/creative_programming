import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createCampusRouter } from './campusRouting.mjs';
import { fieldPathAssignments } from './fieldPathAssignments.mjs';

function map(properties = {}, coordinates = [[108, 34], [108.01, 34]]) {
  return { bbox: [107.99, 33.99, 108.02, 34.02], features: [{
    properties: { highway: 'footway', ...properties }, geometry: { type: 'LineString', coordinates },
  }] };
}
const asText = p => p.join(',');

test('pins on the middle of a long path use a partial path, not remote end vertices', () => {
  const calculate = createCampusRouter(map(), {});
  const result = calculate('108.003,34.00005', '108.007,34.00005');
  assert.equal(result.status, 200);
  assert.ok(result.data.distanceMeters > 360 && result.data.distanceMeters < 380);
  assert.ok(result.data.originSnapMeters < 10);
  assert.ok(Math.abs(result.data.geometry.coordinates[0][0] - 108.003) < 1e-8);
  assert.ok(Math.abs(result.data.geometry.coordinates.at(-1)[0] - 108.007) < 1e-8);
  // Calls are independent; earlier virtual endpoints don't change the permanent graph.
  const repeat = calculate('108.001,34', '108.002,34');
  assert.equal(repeat.status, 200);
  assert.ok(repeat.data.distanceMeters < 100);
});

test('partial paths respect walking direction and accessibility restrictions', () => {
  const oneWay = createCampusRouter(map({ 'oneway:foot': 'yes' }), {});
  assert.equal(oneWay('108.003,34', '108.007,34').status, 200);
  assert.equal(oneWay('108.007,34', '108.003,34').status, 404);
  const stairs = createCampusRouter(map({ highway: 'steps' }), {});
  assert.equal(stairs('108.003,34', '108.007,34', 'wheelchair').status, 422);
  assert.equal(stairs('108.003,34', '108.007,34', 'walking').status, 200);
  assert.equal(createCampusRouter(map({ access: 'private' }), {})('108.003,34','108.007,34').status, 422);
});

test('points outside the map or too far away are not connected across unrecorded ground', () => {
  const calculate = createCampusRouter(map(), {});
  assert.equal(calculate('108.005,34.001','108.007,34').status,422);
  assert.equal(calculate('108.005,35','108.007,34').status,422);
});

test('splitting an edge preserves the field report that blocks it', () => {
  const assignment = fieldPathAssignments[0];
  const { from, to, pointId } = assignment;
  const midpoint = from.map((v,i) => (v+to[i])/2);
  const bounds = [108, 34, 109, 35];
  const data = map({}, [from,to]);
  data.bbox = bounds;
  const calculate = createCampusRouter(data, {}, [{
    id: pointId, kind: 'barrier', mapCoordinate: midpoint, passability: { wheelchair: 'blocked' },
  }]);
  assert.equal(calculate(asText(midpoint),asText(to),'wheelchair').status,422);
});

test('expanded campus supports pins in several areas and keeps named entrance routes', async () => {
  const geojson = JSON.parse(await readFile(new URL('../data/milan_building_area_v2.geojson',import.meta.url)));
  const points = JSON.parse(await readFile(new URL('../data/campus-points/campus-points.json',import.meta.url)));
  const { campusMapLabels } = await import('../data/campusMapLabels.js');
  const calculate = createCampusRouter(geojson,campusMapLabels,points);
  const core = calculate('Reading Center','Museum','cycling');
  assert.equal(core.status,200);
  assert.equal(core.data.originEntranceId,'reading-center-door');
  assert.equal(core.data.destinationEntranceId,'museum-level-door');
  let checked = 0;
  const areas = new Set();
  for (const feature of geojson.features) {
    if (!['tertiary', 'footway'].includes(feature.properties?.highway) ||
        feature.properties?.foot === 'no' || feature.geometry?.type !== 'LineString') continue;
    const line = feature.geometry.coordinates;
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i];
      const start = a.map((v, j) => v + (b[j] - v) * 0.3);
      const end = a.map((v, j) => v + (b[j] - v) * 0.7);
      const inside = ([x, y]) => x >= geojson.bbox[0] && x <= geojson.bbox[2]
        && y >= geojson.bbox[1] && y <= geojson.bbox[3];
      if (!inside(start) || !inside(end)) continue;
      const result = calculate(asText(start), asText(end), 'walking');
      assert.equal(result.status, 200, feature.id);
      assert.ok(result.data.originSnapMeters <= 1);
      areas.add((start[0] < (geojson.bbox[0] + geojson.bbox[2]) / 2 ? 'west' : 'east')
        + (start[1] < (geojson.bbox[1] + geojson.bbox[3]) / 2 ? '-south' : '-north'));
      checked++;
    }
  }
  assert.ok(checked >= 12, checked);
  assert.ok(areas.size >= 3, [...areas].join(','));
});
