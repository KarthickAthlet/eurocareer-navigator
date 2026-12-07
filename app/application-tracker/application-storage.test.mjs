import assert from 'node:assert/strict';
import test from 'node:test';
import { readApplications, writeApplications } from './application-storage.ts';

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
  for (const raw of ['{broken', '{}', '[{"id":"partial"}]']) {
    data.clear();
    data.set(key, raw);
    assert.throws(() => readApplications());
    assert.throws(() => writeApplications([]));
    assert.equal(data.get(key), raw);
    assert.equal(data.get(key + '.recovery'), raw);
  }
});
