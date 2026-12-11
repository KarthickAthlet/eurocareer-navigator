import assert from 'node:assert/strict';
import test from 'node:test';
import { deleteDescription, legacyDescriptionKey, readDescription, saveDescription } from './description-store.ts';

function backends() {
  const indexed = new Map();
  const legacy = new Map();
  return {
    indexed,
    legacy,
    backend: {
      get: async (id) => indexed.get(id),
      set: async (id, text) => { indexed.set(id, text); },
      delete: async (id) => { indexed.delete(id); },
      entries: async () => [...indexed],
    },
    store: { getItem: (key) => legacy.get(key) ?? null, removeItem: (key) => legacy.delete(key) },
  };
}

test('older descriptions move out of localStorage when first read', async () => {
  const { indexed, legacy, backend, store } = backends();
  legacy.set(legacyDescriptionKey('a'), 'Build design systems');
  assert.equal(await readDescription('a', backend, store), 'Build design systems');
  assert.equal(indexed.get('a'), 'Build design systems');
  assert.equal(legacy.size, 0);
  assert.equal(await readDescription('missing', backend, store), '');
});

test('descriptions are trimmed, capped and removed from both stores', async () => {
  const { indexed, legacy, backend, store } = backends();
  await saveDescription('b', `  ${'x'.repeat(70000)}  `, backend);
  assert.equal(indexed.get('b').length, 60000);
  legacy.set(legacyDescriptionKey('b'), 'old copy');
  await deleteDescription('b', backend, store);
  assert.equal(indexed.has('b'), false);
  assert.equal(legacy.size, 0);
});
