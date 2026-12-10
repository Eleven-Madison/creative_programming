import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createToolsServer } from './server.mjs';
import { createToolsClient } from './client.mjs';

test('tool APIs work end to end, isolate visitors and persist across restart', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'campus-tools-test-'));
  const dataFile = join(directory, 'store.json');
  let server;
  let base;
  async function start() {
    server = createToolsServer({ dataFile });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    base = `http://127.0.0.1:${server.address().port}`;
  }
  async function stop() {
    const closed = once(server, 'close');
    server.close();
    server.closeAllConnections();
    await closed;
  }
  t.after(async () => { if (server?.listening) await stop(); rmSync(directory, { recursive: true, force: true }); });
  await start();
  const call = (path, method = 'GET', token, body) => fetch(`${base}${path}`, {
    method,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const anonymous = createToolsClient({ baseUrl: base });
  let alice, bob, bookmark, report;

  await t.test('health, nine types, CORS preflight and method errors', async () => {
    assert.equal((await anonymous.health()).ok, true);
    const { items } = await anonymous.pointTypes();
    assert.equal(items.length, 9);
    assert.equal(items.filter(item => item.category === 'assistance').length, 3);
    assert.equal((await call('/bookmarks', 'OPTIONS')).status, 204);
    assert.equal((await call('/unknown')).status, 404);
    assert.equal((await call('/health', 'POST')).status, 405);
  });
  await t.test('create independent visitors; reject missing/invalid credentials', async () => {
    alice = await anonymous.createVisitor();
    bob = await anonymous.createVisitor();
    assert.notEqual(alice.token, bob.token);
    assert.equal((await call('/bookmarks')).status, 401);
    assert.equal((await call('/bookmarks', 'GET', 'bad-token')).status, 401);
    assert.equal(readFileSync(dataFile, 'utf8').includes(alice.token), false);
  });
  await t.test('save/read/delete bookmarks; deduplicate stable placeId', async () => {
    const client = createToolsClient({ baseUrl: base, token: alice.token });
    const input = { name: '涵英楼', placeId: 'hanying', coordinate: [108.6505, 34.2575] };
    bookmark = await client.saveBookmark(input);
    assert.equal((await client.saveBookmark(input)).id, bookmark.id);
    assert.equal((await client.listBookmarks()).items.length, 1);
    const removable = await client.saveBookmark({ name: '临时收藏', coordinate: [108.65, 34.25] });
    await client.removeBookmark(removable.id);
    assert.equal((await call(`/bookmarks/${removable.id}`, 'GET', alice.token)).status, 404);
  });
  await t.test('one visitor cannot read or delete another visitor records', async () => {
    assert.deepEqual((await (await call('/bookmarks', 'GET', bob.token)).json()).items, []);
    for (const method of ['GET', 'DELETE']) {
      assert.equal((await call(`/bookmarks/${bookmark.id}`, method, bob.token)).status, 404);
    }
  });
  await t.test('preferences persist valid values and reject fake connection state', async () => {
    const client = createToolsClient({ baseUrl: base, token: alice.token });
    const prefs = await client.savePreferences({ markerSize: 'large', markerContrast: 'high', volume: 60 });
    assert.equal(prefs.markerSize, 'large');
    assert.equal((await (await call('/preferences', 'GET', bob.token)).json()).markerSize, 'standard');
    for (const input of [{ volume: 101 }, { volume: 1.5 }, { voiceEnabled: 'yes' }, { markerSize: 'tiny' }, { wristbandConnected: true }, {}]) {
      assert.equal((await call('/preferences', 'PATCH', alice.token, input)).status, 400);
    }
    assert.equal((await client.getPreferences()).volume, 60);
  });
  await t.test('report mixed types; default uncertain statuses; force pending review', async () => {
    const client = createToolsClient({ baseUrl: base, token: alice.token });
    report = await client.submitReport({ name: '测试入口', coordinate: [108.65, 34.25], types: ['outdoor_steps', 'accessible_ramp'], description: '正面台阶，侧面有坡道', passability: { wheelchair: 'passable' } });
    assert.equal(report.status, 'pending_review');
    assert.deepEqual(report.categories, ['barrier', 'assistance']);
    assert.equal(report.passability.blind, 'unknown');
    assert.equal((await client.listReports()).items.length, 1);
    assert.equal((await call(`/reports/${report.id}`, 'GET', bob.token)).status, 404);
    assert.equal((await call(`/reports/${report.id}`, 'DELETE', bob.token)).status, 404);
    const valid = { name: '上报', coordinate: [108.65, 34.25], types: ['outdoor_steps'], description: '台阶' };
    for (const extra of [{ types: ['construction'] }, { status: 'verified' }, { passability: { blind: 'medium' } }, { observedAt: 'tomorrow' }, { coordinate: [34.25, 108.65] }]) {
      assert.equal((await call('/reports', 'POST', alice.token, { ...valid, ...extra })).status, 400);
    }
  });
  await t.test('invalid JSON, payload limits, coordinates and content types', async () => {
    const headers = { Authorization: `Bearer ${alice.token}`, 'Content-Type': 'application/json' };
    assert.equal((await fetch(`${base}/bookmarks`, { method: 'POST', headers, body: '{broken' })).status, 400);
    assert.equal((await fetch(`${base}/bookmarks`, { method: 'POST', headers, body: 'x'.repeat(17000) })).status, 413);
    assert.equal((await fetch(`${base}/bookmarks`, { method: 'POST', headers: { Authorization: headers.Authorization }, body: '{}' })).status, 415);
    for (const input of [null, [], { name: '', coordinate: [108, 34] }, { name: 'bad', coordinate: [181, 34] }, { name: 'bad', coordinate: ['108', 34] }]) {
      assert.equal((await call('/bookmarks', 'POST', alice.token, input)).status, 400);
    }
  });
  await t.test('concurrent requests do not lose records in one server process', async () => {
    const client = createToolsClient({ baseUrl: base, token: bob.token });
    await Promise.all(Array.from({ length: 10 }, (_, n) => client.saveBookmark({ name: `place-${n}`, coordinate: [108.65, 34.25] })));
    assert.equal((await client.listBookmarks()).items.length, 10);
  });
  await t.test('restart recovers settings, bookmarks, reports and visitor identity', async () => {
    await stop();
    await start();
    const client = createToolsClient({ baseUrl: base, token: alice.token });
    assert.equal((await client.getPreferences()).volume, 60);
    assert.equal((await client.listBookmarks()).items[0].id, bookmark.id);
    assert.equal((await client.listReports()).items[0].id, report.id);
    await client.withdrawReport(report.id);
    assert.deepEqual((await client.listReports()).items, []);
  });
  await t.test('invalid existing store is rejected rather than overwritten', () => {
    const broken = join(directory, 'broken.json');
    writeFileSync(broken, '{broken');
    assert.throws(() => createToolsServer({ dataFile: broken }));
    assert.equal(readFileSync(broken, 'utf8'), '{broken');
  });
});
