import assert from 'node:assert/strict';
import test from 'node:test';
import { getCollectionTrip, isMappedCollectionPoint, routeDestinationValue } from './collectionDestination.mjs';

const bounds = [108.64, 34.25, 108.66, 34.27];
const point = { id: 'entrance', name: 'Library East Entrance', mapStatus: 'ready', mapCoordinate: [108.65, 34.26] };

test('Leave for keeps the visible place name and a separate exact entrance coordinate', () => {
  const trip = getCollectionTrip(point, bounds);
  assert.equal(trip.destination, point.name);
  assert.equal(trip.origin, 'Current location');
  assert.deepEqual(trip.destinationCoordinate, point.mapCoordinate);
  assert.notEqual(trip.destinationCoordinate, point.mapCoordinate);
  assert.equal(routeDestinationValue(trip.destination, trip.destinationCoordinate), '108.65,34.26');
});

test('different entrances with the same display name keep distinct route targets', () => {
  const second = { ...point, mapCoordinate: [108.651, 34.261] };
  const a = getCollectionTrip(point, bounds);
  const b = getCollectionTrip(second, bounds);
  assert.equal(a.destination, b.destination);
  assert.notEqual(routeDestinationValue(a.destination, a.destinationCoordinate), routeDestinationValue(b.destination, b.destinationCoordinate));
});

test('outside, pending and invalid coordinates cannot produce a mapped preview or trip', () => {
  for (const value of [
    { ...point, mapStatus: 'outside_map' }, { ...point, mapStatus: 'pending' },
    { ...point, mapCoordinate: [109, 34.26] }, { ...point, mapCoordinate: [NaN, 34.26] },
    { ...point, mapCoordinate: ['108.65', 34.26] }, { ...point, mapCoordinate: [108.65] },
  ]) {
    assert.equal(isMappedCollectionPoint(value, bounds), false);
    assert.equal(getCollectionTrip(value, bounds), null);
  }
});

test('clearing an entrance binding restores normal destination text routing', () => {
  assert.equal(routeDestinationValue('  Reading Center  ', null), 'Reading Center');
  assert.equal(routeDestinationValue('Reading Center', [Infinity, 34.26]), 'Reading Center');
});
