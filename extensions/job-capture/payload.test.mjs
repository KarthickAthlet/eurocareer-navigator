import assert from 'node:assert/strict';
import test from 'node:test';
import { draftUrl } from './payload.mjs';
import { readCapture } from '../../app/application-tracker/capture.ts';

test('passes a multiline posting to a local or HTTPS tracker draft only', () => {
  const job = { url: 'https://example.com/jobs/one', title: 'Engineer', description: 'Work on A\nBuild B' };
  const draft = new URL(draftUrl('http://localhost:3001', job));
  assert.equal(draft.pathname, '/application-tracker');
  assert.equal(readCapture(draft.hash).description, job.description);
  assert.equal(new URL(draftUrl('https://eurocareer.example', job)).origin, 'https://eurocareer.example');
  assert.throws(() => draftUrl('http://eurocareer.example', job));
  assert.throws(() => draftUrl('https://eurocareer.example/jobs', job));
  assert.throws(() => draftUrl('http://localhost:3001', { ...job, url: 'file:///private' }));
});
