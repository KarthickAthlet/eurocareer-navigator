import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ingestGreenhouseBoard, missingGreenhouseListings } from './ingest-greenhouse.ts';

const board = { token: 'example', employer: 'Example employer' };
const job = { id: 42, title: 'Frontend Engineer', absolute_url: 'https://example.com/jobs/42' };
const json = (jobs, total = jobs.length) => Response.json({ jobs, meta: { total } });

test('retries throttling and temporary failure and persists one complete snapshot', async () => {
  const responses = [new Response(null, { status: 429, headers: { 'retry-after': '3' } }),
    new Response(null, { status: 503 }), json([job])];
  const sleeps = [];
  const writes = [];
  const result = await ingestGreenhouseBoard(board, async (snapshot) => writes.push(snapshot), {
    request: async (url) => {
      assert.equal(url, 'https://boards-api.greenhouse.io/v1/boards/example/jobs');
      return responses.shift();
    },
    sleep: async (ms) => sleeps.push(ms),
  });
  assert.deepEqual(result, { attempts: 3, count: 1, complete: true });
  assert.deepEqual(sleeps, [3000, 2000]);
  assert.equal(writes.length, 1);
  assert.deepEqual(missingGreenhouseListings(writes[0], ['example:42', 'example:43', 'other:44']), ['example:43']);
});

test('keeps existing listings when the provider snapshot is incomplete', async () => {
  for (const response of [json([job], 2), json([job, null]), json([job, job])]) {
    const result = await ingestGreenhouseBoard(board, async (snapshot) => {
      assert.deepEqual(missingGreenhouseListings(snapshot, ['example:43']), []);
    }, { request: async () => response });
    assert.equal(result.complete, false);
    assert.equal(result.count, 1);
  }
});

test('never persists failed responses and does not retry permanent errors', async () => {
  let requests = 0;
  await assert.rejects(ingestGreenhouseBoard(board, async () => assert.fail('Unexpected write'), {
    request: async () => {
      requests++;
      return new Response(null, { status: 404 });
    },
  }), /HTTP 404/);
  assert.equal(requests, 1);
});

test('a complete empty board can expire its own listings', async () => {
  await ingestGreenhouseBoard(board, async (snapshot) => {
    assert.deepEqual(missingGreenhouseListings(snapshot, ['example:42', 'other:42']), ['example:42']);
  }, { request: async () => json([]) });
});
