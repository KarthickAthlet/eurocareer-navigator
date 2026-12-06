import assert from 'node:assert/strict';
import test from 'node:test';
import { needsReview } from './pipeline-activity.ts';

test('only open applications with at least 14 days of recorded inactivity need review', () => {
  const now = Date.parse('2026-12-07T00:00:00Z');
  const application = { id: 'a', role: 'Engineer', employer: 'Sample', status: 'Saved' };
  assert.equal(needsReview(application, now), false);
  const old = { ...application, createdAt: '2026-11-23T00:00:00Z' };
  assert.equal(needsReview(old, now), true);
  assert.equal(needsReview({ ...old, status: 'Closed' }, now), false);
  assert.equal(needsReview({ ...old, activity: [{ kind: 'reply', at: '2026-12-01T00:00:00Z' }] }, now), false);
});
