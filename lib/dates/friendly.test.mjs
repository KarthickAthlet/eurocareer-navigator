import assert from 'node:assert/strict';
import test from 'node:test';
import { daysFrom, formatDay, relativeDay } from './friendly.ts';

test('formats stored days in the European order with the weekday', () => {
  assert.equal(formatDay('2026-12-16'), 'Wed 16 Dec 2026');
  assert.equal(formatDay('2027-01-01'), 'Fri 1 Jan 2027');
  assert.equal(formatDay('2026-12-16T09:30:00Z'), 'Wed 16 Dec 2026');
});

test('leaves values that are not real days unchanged', () => {
  assert.equal(formatDay('2026-02-30'), '2026-02-30');
  assert.equal(formatDay('soon'), 'soon');
});

test('describes days relative to today, across month and year ends', () => {
  assert.equal(relativeDay('2026-12-16', '2026-12-16'), 'today');
  assert.equal(relativeDay('2026-12-16', '2026-12-17'), 'tomorrow');
  assert.equal(relativeDay('2026-12-16', '2026-12-15'), 'yesterday');
  assert.equal(relativeDay('2026-12-30', '2027-01-03'), 'in 4 days');
  assert.equal(relativeDay('2026-12-16', '2026-12-14'), '2 days ago');
  assert.equal(daysFrom('2026-03-28', '2026-03-30'), 2);
  assert.equal(relativeDay('2026-12-16', 'never'), null);
});
