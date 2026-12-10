import assert from 'node:assert/strict';
import test from 'node:test';
import { filterCollection, formatCollectionDate } from './collectionFilter.mjs';

const now = new Date(2026, 11, 10, 13, 45);
const items = [
  { id: 'today', name: 'Milan Building', address: 'North campus', type: 'barrier', savedAt: '2026-12-10' },
  { id: 'week-start', name: 'Reading Center', address: 'South campus', type: 'accessible_entrance', savedAt: '2026-12-04' },
  { id: 'before-week', name: 'Museum', address: 'North campus', type: 'barrier', savedAt: '2026-12-03' },
  { id: 'month-start', name: 'Closed entrance', address: 'Reading Center', type: 'closed_entrance', savedAt: '2026-11-11' },
  { id: 'older', name: 'Library', address: 'West campus', type: 'barrier', savedAt: '2026-11-10' },
  { id: 'future', name: 'Future', address: '', type: 'barrier', savedAt: '2026-12-11' },
];
const ids = rows => rows.map(row => row.id);

test('All Time keeps the full collection in its original order', () => {
  assert.deepEqual(filterCollection(items), items);
});

test('Last 7 days includes today and six preceding calendar dates, not future dates', () => {
  assert.deepEqual(ids(filterCollection(items, { days: 7 }, now)), ['today', 'week-start']);
});

test('Last 30 days crosses month boundaries and includes the first day', () => {
  assert.deepEqual(ids(filterCollection(items, { days: 30 }, now)), ['today', 'week-start', 'before-week', 'month-start']);
});

test('Type, date, and case-insensitive name/address queries apply together', () => {
  assert.deepEqual(ids(filterCollection(items, { days: 30, type: 'barrier', query: ' NORTH ' }, now)), ['today', 'before-week']);
  assert.deepEqual(ids(filterCollection(items, { type: 'accessible_entrance', query: 'reading' }, now)), ['week-start']);
  assert.deepEqual(filterCollection(items, { query: 'not a saved place' }, now), []);
});

test('Date display uses the saved date without UTC conversion', () => {
  assert.equal(formatCollectionDate('2026-12-10'), '10/12/2026');
});
