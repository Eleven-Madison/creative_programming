import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadBarrierFeed, mergeBarrierFeed, normalizeBarrierServer } from './barrierFeed.mjs';

const flow = JSON.parse(await readFile(new URL('../node-red/ableway-barriers.flow.json', import.meta.url)));
const response = new Function('msg', flow.find(node => node.type === 'function').func)({});
const source = response.payload.barriers;
const bounds = JSON.parse(await readFile(new URL('../data/milan_building_area_v2.geojson', import.meta.url))).bbox;
const bundled = source.map(point => ({ ...point, photoSources: { all: [42] }, localNote: 'retain' }));
const payload = barriers => ({ schemaVersion: 1, count: barriers.length, barriers });

test('Node-RED export contains all surveyed IDs and matches the App contract', async () => {
  const records = JSON.parse(await readFile(new URL('../data/campus-points/campus-points.json', import.meta.url)));
  assert.deepEqual(source.map(point => point.id), records.map(point => point.id));
  assert.equal(response.headers['Access-Control-Allow-Origin'], '*');
  assert.equal(mergeBarrierFeed(response.payload, bundled, bounds).length, 25);
});

test('server edits update known points without dropping other points or bundled photos', () => {
  const changed = { ...source[3], description: 'Entrance checked today.', photoSources: { all: [999] } };
  const merged = mergeBarrierFeed(payload([changed]), bundled, bounds);
  assert.equal(merged.length, bundled.length);
  assert.equal(merged[3].description, changed.description);
  assert.strictEqual(merged[3].photoSources, bundled[3].photoSources);
  assert.strictEqual(merged[0], bundled[0]);
  assert.equal(merged[3].localNote, 'retain');
});

test('invalid coordinates, statuses, duplicate and unknown IDs reject the whole response', () => {
  const p = source[3];
  for (const barriers of [
    [{ ...p, mapCoordinate: [34, 200] }],
    [{ ...p, passability: { ...p.passability, cycling: 'safe' } }],
    [{ ...p, types: ['mystery'] }],
    [p, p], [{ ...p, id: 'not-surveyed' }],
  ]) assert.throws(() => mergeBarrierFeed(payload(barriers), bundled, bounds));
  assert.throws(() => mergeBarrierFeed(payload([]), bundled, bounds));
  assert.throws(() => mergeBarrierFeed({ ...payload([p]), schemaVersion: 2 }, bundled, bounds));
  const out = mergeBarrierFeed(payload([{ ...p, mapStatus: 'ready', mapCoordinate: [0, 0] }]), bundled, bounds);
  assert.equal(out[3].mapStatus, 'outside_map');
});

test('server address is an origin and the request appends its endpoint once', async () => {
  assert.equal(normalizeBarrierServer(' http://192.168.1.10:1880/ '), 'http://192.168.1.10:1880');
  for (const bad of ['192.168.1.10:1880', 'file:///tmp/a', 'http://host/ableway/barriers', 'http://user:secret@host']) {
    assert.throws(() => normalizeBarrierServer(bad));
  }
  let called;
  const points = await loadBarrierFeed('http://192.168.1.10:1880/', bundled, bounds, {
    fetcher: async url => { called = url; return { ok: true, json: async () => response.payload }; },
  });
  assert.equal(called, 'http://192.168.1.10:1880/ableway/barriers');
  assert.equal(points.length, 25);
  await assert.rejects(loadBarrierFeed('http://server:1880', bundled, bounds, {
    fetcher: async () => ({ ok: false, status: 500 }),
  }), /HTTP 500/);
});
