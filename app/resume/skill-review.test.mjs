import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reviewResumeSkills } from './skill-review.ts';

test('finds whole skills case-insensitively, including phrases and punctuation', () => {
  assert.deepEqual(reviewResumeSkills('JavaScript, C++, Node.js and Design\nsystems.', 'Java; C++; C; Node.js; design systems; c++'), [
    { skill: 'Java', mentioned: false },
    { skill: 'C++', mentioned: true },
    { skill: 'C', mentioned: false },
    { skill: 'Node.js', mentioned: true },
    { skill: 'design systems', mentioned: true },
  ]);
});

test('skips blank separators and treats regex syntax literally', () => {
  assert.deepEqual(reviewResumeSkills('Experience with A+B', ',\nA+B; .*'), [
    { skill: 'A+B', mentioned: true }, { skill: '.*', mentioned: false },
  ]);
});
