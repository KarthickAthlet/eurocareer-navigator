import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runQueuedBoard } from './run-queued-board.mjs';

const board = { board_token: 'fixture', employer: 'Example', lease_token: 'fixture-lease' };
const job = { id: 1, title: 'Frontend engineer', absolute_url: 'https://example.com/jobs/1' };
const snapshot = { request: async () => Response.json({ jobs: [job], meta: { total: 1 } }) };

function queue(overrides = {}) {
  const calls = [];
  const outcomes = {
    claim_job_feed_board: { data: [board] },
    complete_job_feed_board: { data: true },
    retry_job_feed_board: { data: true },
    ...overrides,
  };
  return {
    calls,
    client: { async rpc(name, args) { calls.push({ name, args }); return outcomes[name]; } },
  };
}

test('leaves an empty queue idle', async () => {
  const { calls, client } = queue({ claim_job_feed_board: { data: [] } });
  assert.deepEqual(await runQueuedBoard(client, { request: async () => assert.fail('Unexpected fetch') }), { status: 'idle' });
  assert.equal(calls.length, 1);
});

test('writes a normalized snapshot once using the claimed lease', async () => {
  const { calls, client } = queue();
  assert.deepEqual(await runQueuedBoard(client, snapshot), { status: 'complete', attempts: 1, count: 1, complete: true });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].args.p_board_token, 'fixture');
  assert.equal(calls[1].args.p_lease_token, 'fixture-lease');
  assert.equal(calls[1].args.p_listings[0].sourceId, 'fixture:1');
});

test('requeues a failed provider read without completing a snapshot', async () => {
  const { calls, client } = queue();
  assert.deepEqual(await runQueuedBoard(client, {
    request: async () => new Response(null, { status: 404 }),
  }), { status: 'retry-scheduled' });
  assert.deepEqual(calls.map(({ name }) => name), ['claim_job_feed_board', 'retry_job_feed_board']);
});

test('does not report success once the lease has ended', async () => {
  const { client } = queue({ complete_job_feed_board: { data: false }, retry_job_feed_board: { data: false } });
  assert.deepEqual(await runQueuedBoard(client, snapshot), { status: 'lease-ended' });
});
