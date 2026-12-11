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

test('handles Personio XML and rejects document type declarations', async () => {
  const { personioJobs } = await import('./personio-feed.ts');
  const host = 'example.jobs.personio.de';
  const xml = '<workzag-jobs><position><id>32</id><name>Engineer &amp; Lead</name><office>Berlin</office></position></workzag-jobs>';
  const result = normalizeAdditionalBoard('personio--example', personioJobs(xml, host));
  assert.equal(result.listings[0].title, 'Engineer & Lead');
  assert.equal(result.listings[0].originalUrl, 'https://example.jobs.personio.de/job/32');
  assert.throws(() => personioJobs('<!DOCTYPE workzag-jobs><workzag-jobs/>', host));
});

test('maps Workable public postings and their trackable IDs', () => {
  const result = normalizeAdditionalBoard('workable--example', {
    jobs: [{ shortcode: 'AA12', title: 'Engineer', shortlink: 'https://apply.workable.com/j/AA12/', location: { location_str: 'Dublin' } }],
  });
  assert.equal(result.complete, true);
  assert.equal(result.listings[0].location, 'Dublin');
  assert.ok(isApprovedListingId(result.listings[0].sourceId));
});

test('retries temporary provider failures like Greenhouse boards', async () => {
  const { ingestAdditionalBoard } = await import('./additional-boards.ts');
  const sleeps = [];
  let requests = 0;
  const posting = [{ id: 'a-1', text: 'Engineer', hostedUrl: 'https://jobs.lever.co/example/a-1' }];
  const saved = [];
  const summary = await ingestAdditionalBoard({ token: 'lever--example', employer: 'Example' }, async (snapshot) => { saved.push(snapshot); }, {
    request: async () => ++requests === 1
      ? new Response('busy', { status: 503, headers: { 'Retry-After': '2' } })
      : new Response(JSON.stringify(posting), { headers: { 'Content-Type': 'application/json' } }),
    sleep: async (milliseconds) => { sleeps.push(milliseconds); },
  });
  assert.deepEqual(sleeps, [2000]);
  assert.equal(summary.attempts, 2);
  assert.equal(saved.length, 1);

  let notFound = 0;
  await assert.rejects(ingestAdditionalBoard({ token: 'ashby--example', employer: 'Example' }, async () => {}, {
    request: async () => { notFound++; return new Response('missing', { status: 404 }); },
    sleep: async () => {},
  }));
  assert.equal(notFound, 1);
});
