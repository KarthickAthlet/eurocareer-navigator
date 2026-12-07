import assert from 'node:assert/strict';
import test from 'node:test';
import { draftUrl } from './payload.mjs';
import { readCapture } from '../../app/application-tracker/capture.ts';

test('passes a multiline posting to a local tracker draft only', () => {
  const job = { url: 'https://example.com/jobs/one', title: 'Engineer', description: 'Work on A\nBuild B' };
  const draft = new URL(draftUrl('http://localhost:3001', job));
  assert.equal(draft.pathname, '/application-tracker');
  assert.equal(readCapture(draft.hash).description, job.description);
  assert.throws(() => draftUrl('https://example.com', job));
  assert.throws(() => draftUrl('http://localhost:3001', { ...job, url: 'file:///private' }));
});
