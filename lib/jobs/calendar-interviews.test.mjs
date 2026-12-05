import assert from 'node:assert/strict';
import { test } from 'node:test';
import { followUpCalendar } from './follow-up-calendar.ts';

test('includes an interview and optional reminders with distinct identifiers', () => {
  const job = { id: 'job', role: 'Engineer', employer: 'Fixture', status: 'Applied', interviewDate: '2026-12-11', followUpDate: '2026-12-10' };
  const stamp = new Date('2026-12-06T12:00:00Z');
  assert.equal(followUpCalendar([job], stamp).includes('BEGIN:VALARM'), false);
  const result = followUpCalendar([job], stamp, true, true);
  assert.equal(result.match(/BEGIN:VALARM/g).length, 2);
  assert.ok(result.includes('UID:job-interview@eurocareer-navigator'));
  assert.ok(result.includes('DTSTART;VALUE=DATE:20261211'));
  assert.equal(followUpCalendar([{ ...job, status: 'Closed' }], stamp, true, true), null);
});
