import { test } from 'node:test';
import assert from 'node:assert/strict';
import { medianReplyDays, searchStats } from './search-stats.ts';

test('counts each application once and measures first reply after first applied date', () => {
  const result = searchStats([
    { status: 'Closed', location: 'Berlin, Germany', listingUrl: 'https://www.example.com/1', activity: [
      { kind: 'reply', at: '2026-10-01T00:00:00Z' },
      { kind: 'status', status: 'Applied', at: '2026-10-02T00:00:00Z' },
      { kind: 'reply', at: '2026-10-04T00:00:00Z' },
      { kind: 'status', status: 'Interviewing', at: '2026-10-07T00:00:00Z' },
      { kind: 'status', status: 'Applied', at: '2026-10-08T00:00:00Z' },
    ] },
    { status: 'Offer' },
    { status: 'Saved', listingUrl: 'https://example.com/2' },
  ]);
  assert.deepEqual(result.totals.get('All applications'), { applied: 2, interviewing: 1, offers: 1, replyDays: [2] });
  assert.equal(result.bySource.get('example.com').applied, 1);
  assert.equal(result.byCountry.get('Germany').applied, 1);
  assert.equal(result.byCountry.get('Unknown country').applied, 1);
  assert.equal(medianReplyDays([4, 1]), 2.5);
  assert.equal(medianReplyDays([]), null);
});
