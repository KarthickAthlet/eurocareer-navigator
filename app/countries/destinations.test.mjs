import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countries, readCityShortlist } from './destinations.ts';

test('uses unique city identities and rejects stale or duplicate shortlist entries', () => {
  const cities = countries.flatMap(({ cities }) => cities);
  assert.equal(new Set(cities.map(({ id }) => id)).size, cities.length);
  assert.ok(cities.every(({ official }) => new URL(official).protocol === 'https:'));
  assert.deepEqual(readCityShortlist('["berlin","berlin",null,"unknown","cork"]'), ['berlin', 'cork']);
});
