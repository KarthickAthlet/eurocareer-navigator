import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeDrafts } from './storage.ts';

test('restores text and ignores malformed entries', () => {
  const draft = { id: 'test', title: 'Frontend', text: 'Experience\nExample' };
  assert.deepEqual(decodeDrafts(JSON.stringify([draft, null, { title: 4 }])), [draft]);
  assert.deepEqual(decodeDrafts(null), []);
  assert.throws(() => decodeDrafts('{}'), /Invalid résumé drafts/);
});
