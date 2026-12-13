import assert from 'node:assert/strict';
import test from 'node:test';
import { countryForLocation, locationSearches } from './location-search.ts';

test('builds public job searches for a destination city', () => {
  assert.equal(countryForLocation('berlin'), 'Germany');
  assert.equal(countryForLocation('Ireland'), 'Ireland');
  const berlin = locationSearches('Berlin').map(({ href }) => new URL(href));
  assert.deepEqual(berlin.map(({ hostname }) => hostname), ['www.arbeitsagentur.de', 'de.indeed.com', 'www.linkedin.com']);
  assert.equal(berlin[0].searchParams.get('wo'), 'Berlin');
  assert.deepEqual(locationSearches('Cork').map(({ href }) => new URL(href).hostname), ['ie.indeed.com', 'www.linkedin.com']);
  assert.deepEqual(locationSearches('Lisbon & Porto').map(({ href }) => new URL(href).searchParams.get('location')), ['Lisbon & Porto']);
  assert.deepEqual(locationSearches('  '), []);
});
