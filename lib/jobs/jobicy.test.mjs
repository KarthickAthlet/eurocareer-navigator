import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseJobicyFeed } from './jobicy.ts';

test('accepts attributed listings and discards malformed or off-site URLs', () => {
  const fixture = { id: 1, jobTitle: 'Engineer', companyName: 'Example', jobGeo: 'Europe', url: 'https://jobicy.com/jobs/1' };
  const list = parseJobicyFeed({ jobs: [fixture, fixture, { ...fixture, id: 2, url: 'https://example.org/jobs/2' }] });
  assert.deepEqual(list, [{ id: 1, title: 'Engineer', company: 'Example', region: 'Europe', url: 'https://jobicy.com/jobs/1' }]);
  assert.throws(() => parseJobicyFeed({ success: false }));
});
