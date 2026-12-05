import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scorePriorities } from './priorities.ts';

test('weights ratings and ignores excluded priorities', () => {
  assert.equal(scorePriorities([3, 1, 0], [5, 1, null]), 4);
});

test('withholds the score when required ratings are missing or all criteria are excluded', () => {
  assert.equal(scorePriorities([3, 1, 0], [5, null, null]), null);
  assert.equal(scorePriorities([0, 0, 0], [5, 5, 5]), null);
});
