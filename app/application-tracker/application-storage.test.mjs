import assert from 'node:assert/strict';
import test from 'node:test';
import { readApplications, setAsideApplicationCount, writeApplications } from './application-storage.ts';

test('a save preserves malformed and partly readable tracker data', (context) => {
  const key = 'eurocareer.applications';
  const data = new Map();
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (name) => data.get(name) ?? null, setItem: (name, value) => data.set(name, value) },
  });
  context.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  });
  for (const raw of ['{broken', '{}']) {
    data.clear();
    data.set(key, raw);
    assert.throws(() => readApplications());
    assert.throws(() => writeApplications([]));
    assert.equal(data.get(key), raw);
    assert.equal(data.get(key + '.recovery'), raw);
  }
});

test('invalid rows are set aside without hiding valid applications', (context) => {
  const key = 'eurocareer.applications';
  const data = new Map();
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (name) => data.get(name) ?? null, setItem: (name, value) => data.set(name, value) },
  });
  context.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  });
  const valid = { id: 'a', role: 'Engineer', employer: 'Acme', status: 'Saved' };
  const invalid = { id: 'b', role: 'Engineer', employer: 'Beta', status: 'Rejected' };
  data.set(key, JSON.stringify([valid, invalid]));
  assert.deepEqual(readApplications(), [valid]);
  assert.equal(setAsideApplicationCount(), 1);

  const added = { id: 'c', role: 'Lead', employer: 'Gamma', status: 'Applied' };
  writeApplications([added, valid]);
  assert.deepEqual(JSON.parse(data.get(key)), [added, valid, invalid]);
  writeApplications([]);
  assert.deepEqual(JSON.parse(data.get(key)), [invalid]);
  assert.equal(data.get(key + '.recovery'), undefined);
});
