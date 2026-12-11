import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cacheJobicyFeed, JobicyFetchError } from './jobicy-cache.ts';

test('coalesces requests and serves recent data during a Retry-After cooldown', async () => {
  let time = Date.parse('2026-12-01T10:00:00Z');
  let calls = 0;
  const lastGood = { checkedAt: new Date(time).toISOString(), listings: [1] };
  const load = cacheJobicyFeed(async () => {
    if (++calls === 1) return lastGood;
    throw new JobicyFetchError(new Response(null, { status: 429, headers: { 'Retry-After': '7200' } }));
  }, () => time);

  assert.equal(load(), load());
  assert.deepEqual(await load(), { result: lastGood, stale: false });
  time += 60 * 60 * 1000;
  assert.deepEqual(await load(), { result: lastGood, stale: true });
  time += 61 * 60 * 1000;
  assert.deepEqual(await load(), { result: lastGood, stale: true });
  assert.equal(calls, 2);
  time += 6 * 60 * 60 * 1000;
  assert.deepEqual(await load(), { result: null, stale: false });
  assert.equal(calls, 3);
});
