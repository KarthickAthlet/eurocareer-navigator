import assert from 'node:assert/strict';
import test from 'node:test';
import { additionalBoard, normalizeAdditionalBoard } from './additional-boards.ts';
import { isApprovedListingId } from '../../app/application-tracker/listing-draft.ts';

test('maps supported boards to fixed provider endpoints and tracker IDs', () => {
  assert.equal(additionalBoard('lever--example').url, 'https://api.lever.co/v0/postings/example?mode=json');
  assert.equal(additionalBoard('ashby--example').url, 'https://api.ashbyhq.com/posting-api/job-board/example');
  const result = normalizeAdditionalBoard('lever--example', [{
    id: 'a-1', text: 'Engineer', hostedUrl: 'https://jobs.lever.co/example/a-1', categories: { location: 'Berlin' },
  }]);
  assert.equal(result.complete, true);
  assert.equal(result.listings[0].sourceId, 'lever--example:a-1');
  assert.ok(isApprovedListingId(result.listings[0].sourceId));
});

test('does not treat malformed or duplicate rows as a complete snapshot', () => {
  const job = { title: 'Engineer', jobUrl: 'https://jobs.ashbyhq.com/example/b-2' };
  assert.deepEqual(normalizeAdditionalBoard('ashby--example', { jobs: [{ ...job, isListed: false }] }), { listings: [], complete: true });
  const result = normalizeAdditionalBoard('ashby--example', { jobs: [job, job, { ...job, jobUrl: 'https://example.org/b-2' }] });
  assert.equal(result.complete, false);
  assert.equal(result.listings.length, 1);
});
