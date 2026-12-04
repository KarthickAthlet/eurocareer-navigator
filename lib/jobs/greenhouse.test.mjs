import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeGreenhouseBoard } from './greenhouse.ts';

const board = { token: 'example', employer: 'Example employer' };
const checkedAt = new Date('2026-12-04T10:00:00Z');
const job = { id: 42, title: ' Frontend Engineer ', absolute_url: 'https://example.com/jobs/42' };

test('normalizes a listing and keeps missing evidence explicit', () => {
  assert.deepEqual(normalizeGreenhouseBoard({ jobs: [job] }, board, checkedAt), [{
    source: 'greenhouse',
    sourceId: 'example:42',
    employer: 'Example employer',
    title: 'Frontend Engineer',
    location: null,
    originalUrl: 'https://example.com/jobs/42',
    sourceUpdatedAt: null,
    checkedAt: checkedAt.toISOString(),
    sponsorship: 'unknown',
  }]);
});

test('deduplicates postings and skips unsafe links or malformed records', () => {
  const jobs = [
    job, job, null,
    { ...job, id: 43, absolute_url: 'javascript:void(0)' },
    { ...job, id: 44, absolute_url: 'https://user:password@example.com/jobs/44' },
  ];
  assert.equal(normalizeGreenhouseBoard({ jobs }, board, checkedAt).length, 1);
});

test('distinguishes a malformed response from an empty board', () => {
  assert.throws(() => normalizeGreenhouseBoard({}, board, checkedAt), /Invalid Greenhouse board/);
  assert.deepEqual(normalizeGreenhouseBoard({ jobs: [] }, board, checkedAt), []);
});
