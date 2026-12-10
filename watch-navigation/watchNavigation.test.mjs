import test from 'node:test';
import assert from 'node:assert/strict';
import { createWatchNavigation, WATCH_TEST } from './watchNavigation.mjs';

const decode = message => Array.from(Buffer.from(message, 'base64'));
const state = nextTurn => ({ status: 'en_route', nextTurn });
test('previews without vibration, then vibrates once per turn', () => {
  const update = createWatchNavigation();
  const turn = { id: 1, direction: 'left', distanceMeters: 20 };
  assert.deepEqual(decode(update(state(turn))), [78, 2, 0]);
  assert.deepEqual(decode(update(state({ ...turn, distanceMeters: 3 }))), [78, 2, 1]);
  assert.deepEqual(decode(update(state({ ...turn, distanceMeters: 1 }))), [78, 2, 0]);
  assert.deepEqual(decode(update(state({ id: 2, direction: 'right', distanceMeters: 0 }))), [78, 3, 1]);
});
test('arrival, off-route, lost fix, hazard and reset use designated codes', () => {
  const update = createWatchNavigation();
  assert.deepEqual(decode(update({ status: 'off_route' })), [78, 7, 1]);
  assert.deepEqual(decode(update({ status: 'off_route' })), [78, 7, 0]);
  assert.deepEqual(decode(update({ ...state(), voiceCues: [{ id: 'hazard-R005' }] })), [78, 6, 1]);
  assert.deepEqual(decode(update(null)), [78, 8, 1]);
  assert.deepEqual(decode(update({ status: 'arrived' })), [78, 5, 1]);
  assert.deepEqual(decode(update(null, false)), [78, 0, 0]);
  assert.deepEqual(decode(WATCH_TEST), [84, 0, 0]);
});
