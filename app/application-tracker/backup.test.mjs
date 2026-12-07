import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inspectApplicationBackup, parseApplicationBackup } from './backup.ts';

const role = {
  id: 'fixture',
  role: 'Frontend Engineer',
  employer: 'Fixture Employer',
  status: 'Applied',
  location: 'Berlin',
  listingUrl: 'https://example.org/jobs/1',
  followUpDate: '2026-12-10',
  interviewDate: '2026-12-11',
  interviewNotes: 'Ask about accessibility testing.',
  activity: [{ kind: 'status', status: 'Applied', at: '2026-12-06T12:00:00Z' }],
};

test('round-trips a tracked job and preserves older exports', () => {
  const old = { id: 'old', role: 'Older role', employer: 'Fixture', status: 'Saved' };
  const applications = [role, old];
  assert.deepEqual(parseApplicationBackup(JSON.stringify({ version: 1, applications })), applications);
});

test('rejects malformed records without returning a partial backup', () => {
  for (const invalid of [
    { ...role, listingUrl: 'javascript:alert(1)' },
    { ...role, followUpDate: '2026-02-30' },
    { ...role, interviewNotes: 'x'.repeat(4001) },
    { ...role, activity: [{ kind: 'reply', at: 'invalid-date' }] },
  ]) assert.equal(parseApplicationBackup(JSON.stringify({ version: 1, applications: [role, invalid] })), null);
});

test('identifies every invalid backup row and keeps valid records available for import', () => {
  const result = inspectApplicationBackup(JSON.stringify({
    version: 1,
    applications: [{ ...role, followUpDate: '2026-02-30' }, role, null],
  }));
  assert.deepEqual(result, { records: [role], invalidRows: [1, 3] });
});
