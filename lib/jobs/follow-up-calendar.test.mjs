import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calendarDate, followUpCalendar } from './follow-up-calendar.ts';

const date = new Date('2026-12-04T01:23:45.000Z');
const application = { id: '1', role: 'Developer, UI', employer: 'Example', status: 'Saved', followUpDate: '2026-12-07' };

test('exports an all-day follow-up with escaped text', () => {
  const calendar = followUpCalendar([{ ...application, nextAction: 'Email; then\ncall' }], date);
  assert.match(calendar, /DTSTART;VALUE=DATE:20261207\r\n/);
  assert.match(calendar, /DTSTAMP:20261204T012345Z/);
  assert.ok(calendar.includes('SUMMARY:Follow up: Developer\\, UI at Example'));
  assert.ok(calendar.includes('DESCRIPTION:Email\\; then\\ncall'));
});

test('excludes closed and invalid follow-ups', () => {
  assert.equal(calendarDate('2026-02-30'), null);
  assert.equal(followUpCalendar([{ ...application, status: 'Closed' }, { ...application, followUpDate: '2026-02-30' }], date), null);
});

test('folds long Unicode lines within the calendar byte limit', () => {
  const calendar = followUpCalendar([{ ...application, role: 'é'.repeat(120) }], date);
  assert.ok(calendar.split('\r\n').every((line) => Buffer.byteLength(line) <= 75));
  assert.ok(calendar.replaceAll('\r\n ', '').includes('é'.repeat(120)));
});
