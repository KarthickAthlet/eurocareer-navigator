import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exportWorkspace, inspectWorkspace, restoreWorkspace } from './workspace-backup.ts';

function browser(entries) {
  const data = new Map(entries);
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), keys: () => [...data.keys()] };
}

const id = '11111111-1111-4111-8111-111111111111';
const app = (appId, role) => ({ id: appId, role, employer: 'Acme', status: 'Saved' });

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

test('one backup carries applications, Gmail links and descriptions', () => {
  const source = browser([
    ['eurocareer.applications', JSON.stringify([app(id, 'Engineer')])],
    [`eurocareer.gmail-thread.${id}`, '18c2f0a1b2c3d4e5'],
    ['eurocareer.gmail-thread.not-an-id', 'abcdef12'],
  ]);
  const snapshot = exportWorkspace(source, { [id]: 'Build design systems' });
  assert.equal(snapshot.version, 2);
  assert.equal(Object.hasOwn(snapshot.entries, 'eurocareer.gmail-thread.not-an-id'), false);
  const inspected = inspectWorkspace(JSON.stringify(snapshot));
  assert.deepEqual(inspected.descriptions, { [id]: 'Build design systems' });
  assert.deepEqual(inspected.items.map(({ format }) => format).sort(), ['applications', 'gmail']);
});

test('applications merge by ID and replace mode overwrites other tools', () => {
  const otherId = '22222222-2222-4222-8222-222222222222';
  const backup = inspectWorkspace(JSON.stringify(exportWorkspace(browser([
    ['eurocareer.applications', JSON.stringify([app(id, 'From backup'), app(otherId, 'Only in backup')])],
    ['eurocareer.resume-drafts', '[{"id":"backup"}]'],
  ]))));
  const target = browser([
    ['eurocareer.applications', JSON.stringify([app(id, 'Current')])],
    ['eurocareer.resume-drafts', '[{"id":"current"}]'],
  ]);
  assert.deepEqual(restoreWorkspace(target, backup.items, 'replace'), { restored: 2, existing: 0, failed: 0 });
  assert.deepEqual(JSON.parse(target.getItem('eurocareer.applications')).map(({ role }) => role), ['Current', 'Only in backup']);
  assert.equal(target.getItem('eurocareer.resume-drafts'), '[{"id":"backup"}]');
  assert.deepEqual(restoreWorkspace(target, backup.items, 'replace'), { restored: 0, existing: 2, failed: 0 });
});

test('version 1 backups still restore', () => {
  const inspected = inspectWorkspace(JSON.stringify({ kind: 'EuroCareer browser workspace', version: 1, entries: { 'eurocareer.city-shortlist': '["berlin"]' } }));
  assert.equal(inspected.items.length, 1);
  assert.deepEqual(inspected.descriptions, {});
});
