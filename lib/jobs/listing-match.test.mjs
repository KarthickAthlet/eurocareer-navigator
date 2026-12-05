import assert from 'node:assert/strict';
import { test } from 'node:test';
import { explainListingMatch } from './listing-match.ts';

test('recognizes a listed city or country without claiming broader fit', () => {
  const result = explainListingMatch({ countries: 'Ireland; Germany', cities: 'Amsterdam' }, { location: 'Berlin, GERMANY' });
  assert.equal(result.location, 'match');
  assert.equal(result.evidenceCoveragePercent, 7);
  assert.equal(result.eligibility, 'unknown');
});

test('does not infer a country or eligibility from ambiguous location text', () => {
  const result = explainListingMatch({ countries: 'Germany' }, { location: 'Berlin' });
  assert.equal(result.location, 'no-exact-match');
  assert.equal(result.eligibility, 'unknown');
});

test('reports unknown location evidence when either side is missing', () => {
  assert.equal(explainListingMatch({ countries: 'Ireland' }, { location: null }).location, 'unknown');
  assert.equal(explainListingMatch({}, { location: 'Dublin' }).hasPreferences, false);
  assert.equal(explainListingMatch({}, { location: 'Dublin' }).evidenceCoveragePercent, 0);
});
