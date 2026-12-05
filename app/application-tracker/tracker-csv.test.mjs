import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applicationsCsv } from './tracker-csv.ts';

test('quotes CSV data and neutralizes formula-like fields', () => {
  const csv = applicationsCsv([{
    id: 'sample',
    role: 'Engineer, Frontend',
    employer: '=1+1',
    location: 'Dublin',
    status: 'Saved',
    nextAction: 'Ask "when"',
  }]);
  const row = `"Engineer, Frontend","'=1+1","Dublin","Saved","","Ask ""when""",""`;
  assert.equal(csv.split('\r\n')[1], row);
});
