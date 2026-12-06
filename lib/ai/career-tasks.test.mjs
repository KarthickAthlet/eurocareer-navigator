import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exactExcerpt, isCareerTask } from './career-tasks.ts';

test('shows only excerpts that are present in the original source', () => {
  assert.equal(exactExcerpt('keyboard accessibility', 'Requires keyboard\naccessibility experience'), 'keyboard accessibility');
  assert.equal(exactExcerpt('five years of experience', 'Requires keyboard accessibility experience'), undefined);
  assert.equal(exactExcerpt('   ', 'fixture'), undefined);
});

test('accepts only configured tasks', () => {
  assert.equal(isCareerTask('fit'), true);
  assert.equal(isCareerTask('__proto__'), false);
  assert.equal(isCareerTask('unrecognized'), false);
});
