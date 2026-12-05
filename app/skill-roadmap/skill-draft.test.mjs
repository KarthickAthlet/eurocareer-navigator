import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeSkillDraft } from './skill-draft.ts';

test('prepares an editable skill label within the roadmap field limit', () => {
  assert.equal(normalizeSkillDraft('  Design systems  '), 'Design systems');
  assert.equal(normalizeSkillDraft(null), '');
  assert.equal(normalizeSkillDraft('A'.repeat(200)).length, 120);
});
