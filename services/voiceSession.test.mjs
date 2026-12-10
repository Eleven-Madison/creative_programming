import test from 'node:test';
import assert from 'node:assert/strict';
import { createRouteNavigation } from './routeNavigation.mjs';
import { createVoiceSession } from './voiceSession.mjs';

test('walking and cycling announce each turn phase once, including noisy fixes', () => {
  for (const mode of ['wheelchair', 'heavy-load', 'low-vision', 'cycling']) {
    const tracker = createRouteNavigation([[0, 0], [.001, 0], [.001, .001]], { mode });
    const next = createVoiceSession();
    const say = x => next(tracker.update([x, 0]));
    assert.match(say(0), /marked path/);
    const early = say(.00075);
    assert.equal(Boolean(early), mode === 'cycling');
    const near = say(.00086);
    assert.equal(Boolean(near), mode !== 'cycling');
    assert.equal(say(.00088), '');
    assert.match(say(.00099), /Turn left/);
    assert.equal(say(.00086), '');
    assert.match(next(tracker.update([.001, .001])), /arrived/i);
    assert.equal(say(.00099), '');
  }
});

test('wrong-way warning can repeat after rejoining, never from one bad fix', () => {
  const tracker = createRouteNavigation([[0, 0], [.001, 0]]);
  const next = createVoiceSession();
  let prior;
  function fix(p) {
    prior = tracker.update(p, prior);
    return next(prior);
  }
  assert.equal(fix([0, .001]), '');
  assert.match(fix([0, .001]), /Off route/);
  assert.equal(fix([0, .001]), '');
  fix([.0005, 0]);
  fix([0, .001]);
  assert.match(fix([0, .001]), /Off route/);
  assert.equal(fix(null), '');
});
