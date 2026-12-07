import assert from 'node:assert/strict';
import test from 'node:test';
import { configuredHostedModel, hostedCareerReply } from './hosted-provider.ts';

test('enables Gemini only during local development and validates provider results', async () => {
  const env = { EUROCAREER_GEMINI_MODEL: 'gemini-test', EUROCAREER_GEMINI_API_KEY: 'test-key-not-a-secret' };
  assert.equal(configuredHostedModel({ ...env, NODE_ENV: 'production' }), null);
  const config = configuredHostedModel({ ...env, NODE_ENV: 'development' });
  assert.ok(config);
  const rows = [{ heading: 'A', detail: 'B' }];
  const result = await hostedCareerReply(config, 'Compare', { posting: 'Example', context: 'Example' }, async (url, options) => {
    assert.equal(new URL(url).hostname, 'generativelanguage.googleapis.com');
    assert.equal(options.headers['x-goog-api-key'], config.key);
    assert.equal(options.redirect, 'error');
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ rows }) }] } }] });
  });
  assert.deepEqual(result, rows);
});
