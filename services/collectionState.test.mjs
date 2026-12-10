import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCollectionItems, collectionDate, collectionReducer, readCollectionEntries, serializeCollection,
} from './collectionState.mjs';

const examples = [{ pointId: 'seeded', savedAt: '2026-12-01', name: 'Demo entrance', address: 'South entrance' }];
const knownIds = new Set(['seeded', 'new']);
const existing = [{ pointId: 'seeded', savedAt: '2026-12-01' }];

test('only first use seeds examples; legacy and current empty collections stay empty', () => {
  assert.deepEqual(readCollectionEntries(null, null, examples, knownIds), existing);
  assert.deepEqual(readCollectionEntries(null, '[]', examples, knownIds), []);
  assert.deepEqual(readCollectionEntries(serializeCollection([]), '["seeded"]', examples, knownIds), []);
});

test('legacy migration preserves selected IDs, order and known example save dates', () => {
  const result = readCollectionEntries(null, '["new", "seeded", "new", "missing"]', examples, knownIds, '2026-12-10');
  assert.deepEqual(result, [{ pointId: 'new', savedAt: '2026-12-10' }, ...existing]);
  assert.deepEqual(readCollectionEntries(serializeCollection(result), null, examples, knownIds), result);
});

test('corrupt collections reject migration rather than silently restoring deleted examples', () => {
  for (const bad of ['{', '{"version":3,"entries":[]}', '{"version":2,"entries":[{"pointId":"new","savedAt":"2026-02-30"}]}']) {
    assert.throws(() => readCollectionEntries(bad, null, examples, knownIds));
  }
  assert.throws(() => readCollectionEntries(null, '[1]', examples, knownIds));
});

test('a point outside the examples can be saved, persisted, removed and saved with a fresh date', () => {
  let state = { entries: existing, undoEntries: null };
  state = collectionReducer(state, { type: 'toggle', pointId: 'new', savedAt: '2026-12-10' });
  const restored = readCollectionEntries(serializeCollection(state.entries), null, examples, knownIds);
  assert.deepEqual(restored[0], { pointId: 'new', savedAt: '2026-12-10' });
  state = collectionReducer(state, { type: 'toggle', pointId: 'new', savedAt: '2026-12-10' });
  assert.deepEqual(state.entries, existing);
  state = collectionReducer(state, { type: 'toggle', pointId: 'new', savedAt: '2026-12-11' });
  assert.deepEqual(state.entries[0], { pointId: 'new', savedAt: '2026-12-11' });
  assert.equal(state.entries.filter(entry => entry.pointId === 'new').length, 1);
});

test('remove and Undo preserve dates and order; later bookmark edits invalidate stale Undo', () => {
  const entries = [...existing, { pointId: 'new', savedAt: '2026-12-10' }];
  let state = collectionReducer({ entries, undoEntries: null }, { type: 'remove', ids: ['seeded'] });
  assert.deepEqual(collectionReducer(state, { type: 'undo' }).entries, entries);
  state = collectionReducer(state, { type: 'toggle', pointId: 'seeded', savedAt: '2026-12-12' });
  assert.equal(state.undoEntries, null);
  assert.deepEqual(collectionReducer(state, { type: 'undo' }), state);
  assert.equal(state.entries[0].savedAt, '2026-12-12');
});

test('new collection items use English point metadata and photo fallback', () => {
  const photo = { uri: 'local-photo' };
  const points = [
    { id: 'seeded', name: 'Long point name', kind: 'barrier', condition: 'Steps' },
    { id: 'new', name: 'North Ramp', kind: 'accessible_entrance', condition: 'Step-free entrance', photoSources: { all: [photo] } },
  ];
  const rows = buildCollectionItems([...existing, { pointId: 'new', savedAt: '2026-12-10' }], points, examples);
  assert.equal(rows[0].name, 'Demo entrance');
  assert.equal(rows[0].address, 'South entrance');
  assert.deepEqual(rows[1], {
    id: 'new', pointId: 'new', name: 'North Ramp', address: 'Step-free entrance',
    type: 'accessible_entrance', savedAt: '2026-12-10', imageSource: photo,
  });
});

test('save dates use the device calendar day', () => {
  assert.equal(collectionDate(new Date(2026, 11, 10, 0, 1)), '2026-12-10');
});
