import assert from 'node:assert/strict';
import { test } from 'node:test';
import { configuredLocalModel, outputRows, privateLocalOrigin } from './local-provider.ts';

test('defaults off, rejects cloud model names, and accepts a local model', () => {
  assert.equal(configuredLocalModel({}), null);
  assert.equal(configuredLocalModel({ EUROCAREER_OLLAMA_MODEL: 'model:cloud' }), null);
  assert.equal(configuredLocalModel({ EUROCAREER_OLLAMA_MODEL: 'qwen2.5:14b' }), 'qwen2.5:14b');
});

test('only accepts same-origin loopback requests', () => {
  const local = new Request('http://localhost:3000/api/career-assistant', { headers: { host: 'localhost:3000', origin: 'http://localhost:3000' } });
  const remote = new Request('https://example.org/api/career-assistant', { headers: { host: 'example.org', origin: 'https://example.org' } });
  assert.equal(privateLocalOrigin(local), true);
  assert.equal(privateLocalOrigin(remote), false);
});

test('validates the generated result shape', () => {
  assert.deepEqual(outputRows({ rows: [{ heading: ' Example ', detail: ' Evidence ' }] }), [{ heading: 'Example', detail: 'Evidence' }]);
  assert.throws(() => outputRows({ rows: [{ heading: 'Invalid', detail: 3 }] }));
});
