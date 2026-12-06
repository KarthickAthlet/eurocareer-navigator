import assert from 'node:assert/strict';
import test from 'node:test';
import { interviewCalendarEvent } from './google-calendar-event.ts';

test('builds an idempotent all-day event across year boundaries', () => {
  const input = { id: 'one', role: 'Engineer', employer: 'Example', date: '2026-12-31' };
  const event = interviewCalendarEvent(input);
  assert.equal(event.end.date, '2027-01-01');
  assert.equal(interviewCalendarEvent(input).id, event.id);
  assert.equal(interviewCalendarEvent({ ...input, date: '2026-02-30' }), null);
});
