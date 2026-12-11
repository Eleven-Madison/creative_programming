import test from 'node:test';
import assert from 'node:assert/strict';
import { createWatchNavigation, WATCH_TEST } from './watchNavigation.mjs';
import { createRouteNavigation } from '../services/routeNavigation.mjs';

const decode = message => Array.from(Buffer.from(message, 'base64'));
const state = nextTurn => ({ status: 'en_route', nextTurn });
test('previews without vibration, then vibrates once per turn', () => {
  let time = 0;
  const update = createWatchNavigation(() => time);
  const turn = { id: 1, direction: 'left', distanceMeters: 20 };
  assert.deepEqual(decode(update(state(turn))), [78, 2, 0]);
  assert.deepEqual(decode(update(state({ ...turn, distanceMeters: 5.1 }))), [78, 2, 0]);
  assert.deepEqual(decode(update(state({ ...turn, distanceMeters: 5 }))), [78, 2, 1]);
  assert.deepEqual(decode(update(state({ ...turn, distanceMeters: 1 }))), [78, 2, 0]);
  const right = state({ id: 2, direction: 'right', distanceMeters: 0 });
  assert.deepEqual(decode(update(right)), [78, 2, 0]);
  time += 901;
  assert.deepEqual(decode(update(right)), [78, 3, 1]);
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

test('route fixes that skip over a corner still write its turn pattern to the watch', () => {
  for (const [direction, sign, cue] of [['left', 1, 2], ['right', -1, 3]]) {
    const start = [108.65, 34.256];
    const corner = [108.651, start[1]];
    const approach = [108.65075, start[1]];
    const pastCorner = [corner[0], start[1] + sign * 0.00004];
    const tooFar = [corner[0], start[1] + sign * 0.00009];
    const finish = [corner[0], start[1] + sign * 0.001];
    const tracker = createRouteNavigation([start, corner, finish]);
    const update = createWatchNavigation();
    const before = tracker.update(approach);
    assert.deepEqual(decode(update(before)), [78, cue, 0]);
    const after = tracker.update(pastCorner, before);
    assert.equal(after.nextTurn, null);
    assert.equal(tracker.update(tooFar, before).crossedTurn, null);
    assert.equal(after.crossedTurn.direction, direction);
    assert.deepEqual(decode(update(after)), [78, cue, 1]);
    assert.deepEqual(decode(update(after)), [78, cue, 0]);
    // Joining a route beyond a turn shouldn't replay it.
    assert.deepEqual(decode(createWatchNavigation()(tracker.update(pastCorner))), [78, 1, 0]);
  }
});
