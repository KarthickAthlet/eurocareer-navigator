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

test('a healthy feed is not marked stale while the page cache refreshes', async () => {
  let time = Date.parse('2026-12-11T10:00:00Z');
  let calls = 0;
  let checkedAt = time - 61 * 60 * 1000;
  const load = cacheJobicyFeed(async () => {
    calls++;
    return { checkedAt: new Date(checkedAt).toISOString(), listings: [] };
  }, () => time);

  assert.equal((await load()).stale, false);
  checkedAt = time;
  time += 5 * 60 * 1000;
  const refreshed = await load();
  assert.equal(refreshed.stale, false);
  assert.equal(refreshed.result.checkedAt, new Date(checkedAt).toISOString());
  assert.equal(calls, 2);

  time = checkedAt + 2 * 60 * 60 * 1000;
  assert.equal((await load()).stale, true);
});
