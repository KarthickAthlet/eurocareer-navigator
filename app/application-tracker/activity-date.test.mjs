import assert from 'node:assert/strict';
import test from 'node:test';
import { localActivityDate } from './activity.ts';

test('formats activity in the local calendar day as YYYY-MM-DD', () => {
  const at = '2026-12-06T20:30:00.000Z';
  const local = new Date(at);
  const expected = `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, '0')}-${String(local.getDate()).padStart(2, '0')}`;
  assert.equal(localActivityDate(at), expected);
  assert.equal(localActivityDate('not a date'), '');
});
