import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exportWorkspace, inspectWorkspace, restoreWorkspace } from './workspace-backup.ts';

function browser(entries) {
  const data = new Map(entries);
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
}

test('restores only supported workspace keys and preserves existing browser data', () => {
  const draftKey = 'eurocareer.resume-drafts';
  const contactKey = 'eurocareer.recruiter-contacts';
  const snapshot = exportWorkspace(browser([[draftKey, '[{"id":"old"}]'], [contactKey, '[{"id":"contact"}]'], ['some-token', 'private']]));
  assert.equal(Object.hasOwn(snapshot.entries, 'some-token'), false);
  snapshot.entries['some-token'] = 'unexpected';
  snapshot.entries['eurocareer.relocation-date'] = '2026-02-31';
  const inspected = inspectWorkspace(JSON.stringify(snapshot));
  assert.equal(inspected.skipped, 2);
  const target = browser([[draftKey, '[{"id":"current"}]']]);
  assert.deepEqual(restoreWorkspace(target, inspected.items), { restored: 1, existing: 1, failed: 0 });
  assert.equal(target.getItem(draftKey), '[{"id":"current"}]');
  assert.equal(target.getItem(contactKey), '[{"id":"contact"}]');
  assert.equal(target.getItem('some-token'), null);
});
