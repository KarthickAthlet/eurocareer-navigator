import assert from 'node:assert/strict';
import test from 'node:test';
import { clearRecoveryCopies, readApplications, recoveryCopies, setAsideApplicationCount, writeApplications } from './application-storage.ts';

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
    assert.deepEqual(recoveryCopies().map((copy) => copy.raw), [raw]);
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

test('each different unreadable version keeps its own recovery copy', (context) => {
  const key = 'eurocareer.applications';
  const data = new Map();
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (name) => data.get(name) ?? null,
      setItem: (name, value) => data.set(name, value),
      removeItem: (name) => data.delete(name),
    },
  });
  context.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  });
  data.set(key + '.recovery', '{legacy');
  data.set(key, '{first');
  assert.throws(() => readApplications());
  assert.throws(() => readApplications());
  data.set(key, '{second');
  assert.throws(() => writeApplications([]));
  assert.deepEqual(recoveryCopies().map((copy) => copy.raw), ['{legacy', '{first', '{second']);
  for (let index = 0; index < 6; index++) {
    data.set(key, `{broken ${index}`);
    assert.throws(() => readApplications());
  }
  assert.equal(recoveryCopies().length, 5);
  assert.equal(recoveryCopies().at(-1).raw, '{broken 5');
  clearRecoveryCopies();
  assert.deepEqual(recoveryCopies(), []);
});
