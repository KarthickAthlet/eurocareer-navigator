import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groupFollowUps } from './groups.ts';

test('groups open applications by date and sorts each group earliest first', () => {
  const application = (id, followUpDate, status = 'Saved') => ({ id, role: id, employer: 'Fixture', status, followUpDate });
  const results = groupFollowUps([
    application('future', '2026-12-08'),
    application('recent', '2026-12-04'),
    application('old', '2026-12-01'),
    application('today', '2026-12-05'),
    application('closed', '2026-12-05', 'Closed'),
    application('invalid', '2026-02-30'),
    application('undated'),
  ], '20261205');
  assert.deepEqual(results.map(({label,entries}) => [label, entries.map(({application}) => application.id)]), [
    ['Overdue', ['old','recent']], ['Today',['today']], ['Upcoming',['future']],
  ]);
});
