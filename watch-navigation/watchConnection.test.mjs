import test from 'node:test';
import assert from 'node:assert/strict';
import { createWatchConnection } from './watchConnection.mjs';
import { WATCH_SERVICE, WATCH_COMMAND } from './watchNavigation.mjs';
import { createRouteNavigation } from '../services/routeNavigation.mjs';

test('a connected watch receives buzzing left and right packets when GPS skips a corner', async () => {
  const sent = [];
  const watch = {
    id: 'test-watch',
    async discoverAllServicesAndCharacteristics() { return this; },
    async writeCharacteristicWithResponseForService(service, characteristic, value) {
      assert.equal(service, WATCH_SERVICE);
      assert.equal(characteristic, WATCH_COMMAND);
      sent.push(Array.from(Buffer.from(value, 'base64')));
    },
  };
  const manager = {
    async startDeviceScan(services, options, callback) {
      assert.deepEqual(services, [WATCH_SERVICE]);
      queueMicrotask(() => callback(null, watch));
    },
    async stopDeviceScan() {},
    async connectToDevice(id) { assert.equal(id, watch.id); return watch; },
    onDeviceDisconnected() { return { remove() {} }; },
  };
  const connection = createWatchConnection(manager);
  await connection.connect();
  await connection.test();
  assert.deepEqual(sent.shift(), [84, 0, 0]);
  for (const [sign, cue] of [[1, 2], [-1, 3]]) {
    const session = connection.startRoute();
    const tracker = createRouteNavigation([[108.65, 34.256], [108.651, 34.256], [108.651, 34.256 + sign * 0.001]]);
    const first = tracker.update([108.65075, 34.256]);
    await session.update(first);
    const next = tracker.update([108.651, 34.256 + sign * 0.00004], first);
    await session.update(next);
    await session.update(next);
    await session.stop();
    assert.deepEqual(sent.splice(0), [[78, cue, 0], [78, cue, 1], [78, cue, 0], [78, 0, 0]]);
  }
});
